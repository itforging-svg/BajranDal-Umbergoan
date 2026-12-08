import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { INACTIVITY_TIMEOUT_MS, requireAdmin } from "./lib/session";

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return `pbkdf2:${toHex(salt)}:${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (storedHash.startsWith("pbkdf2:")) {
    const [, saltHex, hashHex] = storedHash.split(":");
    if (!saltHex || !hashHex) return { valid: false, needsUpgrade: false };
    const saltBytes = fromHex(saltHex);
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: saltBytes.buffer as ArrayBuffer,
        iterations: 100_000,
        hash: "SHA-256",
      },
      keyMaterial,
      256,
    );
    return {
      valid: toHex(new Uint8Array(bits)) === hashHex,
      needsUpgrade: false,
    };
  }

  // Legacy SHA-256 check (auto-upgrades on successful login)
  const legacyHash = await sha256Hex(password);
  return { valid: legacyHash === storedHash, needsUpgrade: true };
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export const loginAdmin = mutation({
  args: {
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, { username, password }) => {
    const cleanUser = username.trim().toLowerCase();

    // Seed default admin on first login if no admin users exist
    const existingAny = await ctx.db.query("adminUsers").first();
    if (!existingAny) {
      const defaultHash = await hashPasswordPbkdf2("Bajrang@2026");
      await ctx.db.insert("adminUsers", {
        username: "admin",
        passwordHash: defaultHash,
        displayName: "Khand Admin",
        createdAt: Date.now(),
      });
    }

    const user = await ctx.db
      .query("adminUsers")
      .withIndex("by_username", (q) => q.eq("username", cleanUser))
      .first();

    if (!user) {
      return { ok: false as const, error: "Invalid username or password." };
    }

    const { valid, needsUpgrade } = await verifyPassword(
      password,
      user.passwordHash,
    );
    if (!valid) {
      return { ok: false as const, error: "Invalid username or password." };
    }

    if (needsUpgrade) {
      const upgraded = await hashPasswordPbkdf2(password);
      await ctx.db.patch(user._id, { passwordHash: upgraded });
    }

    // Prune expired/inactive sessions
    const now = Date.now();
    const oldSessions = await ctx.db.query("adminSessions").collect();
    for (const s of oldSessions) {
      const lastActive = s.lastActiveAt ?? s._creationTime;
      if (s.expiresAt < now || now - lastActive > INACTIVITY_TIMEOUT_MS) {
        await ctx.db.delete(s._id);
      }
    }

    const token = randomToken();
    const expiresAt = now + 7 * 24 * 60 * 60 * 1000;
    await ctx.db.insert("adminSessions", {
      token,
      username: user.username,
      expiresAt,
      lastActiveAt: now,
    });

    return {
      ok: true as const,
      token,
      username: user.username,
      displayName: user.displayName,
    };
  },
});

export const verifySession = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    try {
      return await requireAdmin(ctx, token);
    } catch {
      return null;
    }
  },
});

export const touchSession = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!token) return { ok: false };
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_token", (q) => q.eq("token", token))
      .first();

    if (!session) return { ok: false };
    const now = Date.now();
    const lastActive = session.lastActiveAt ?? session._creationTime;
    if (session.expiresAt < now || now - lastActive > INACTIVITY_TIMEOUT_MS) {
      await ctx.db.delete(session._id);
      return { ok: false };
    }

    await ctx.db.patch(session._id, { lastActiveAt: now });
    return { ok: true };
  },
});

export const logoutAdmin = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_token", (q) => q.eq("token", token))
      .first();
    if (session) {
      await ctx.db.delete(session._id);
    }
  },
});

export const changeAdminPassword = mutation({
  args: {
    token: v.string(),
    currentPassword: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, { token, currentPassword, newPassword }) => {
    if (newPassword.length < 6) {
      return {
        ok: false,
        error: "New password must be at least 6 characters.",
      };
    }

    let admin: { username: string; displayName: string };
    try {
      admin = await requireAdmin(ctx, token);
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Session expired. Please log in again.",
      };
    }

    const user = await ctx.db
      .query("adminUsers")
      .withIndex("by_username", (q) => q.eq("username", admin.username))
      .first();
    if (!user) {
      return { ok: false, error: "Admin user not found." };
    }

    const { valid } = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return { ok: false, error: "Current password is incorrect." };
    }

    const nextHash = await hashPasswordPbkdf2(newPassword);
    await ctx.db.patch(user._id, { passwordHash: nextHash });
    return { ok: true };
  },
});

export const upsertAdminUser = internalMutation({
  args: {
    username: v.string(),
    password: v.string(),
    displayName: v.string(),
  },
  handler: async (ctx, { username, password, displayName }) => {
    const cleanUser = username.trim().toLowerCase();
    const passwordHash = await hashPasswordPbkdf2(password);
    const existing = await ctx.db
      .query("adminUsers")
      .withIndex("by_username", (q) => q.eq("username", cleanUser))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { passwordHash, displayName });
      return { action: "updated", username: cleanUser };
    }

    await ctx.db.insert("adminUsers", {
      username: cleanUser,
      passwordHash,
      displayName,
      createdAt: Date.now(),
    });
    return { action: "created", username: cleanUser };
  },
});
