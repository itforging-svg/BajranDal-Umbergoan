import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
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
      const defaultHash = await sha256Hex("Bajrang@2026");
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
      throw new Error("Invalid username or password.");
    }

    const inputHash = await sha256Hex(password);
    if (inputHash !== user.passwordHash) {
      throw new Error("Invalid username or password.");
    }

    const token = randomToken();
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    await ctx.db.insert("adminSessions", {
      token,
      username: user.username,
      expiresAt,
    });

    return {
      token,
      username: user.username,
      displayName: user.displayName,
    };
  },
});

export const verifySession = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!token) return null;
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_token", (q) => q.eq("token", token))
      .first();

    if (!session || session.expiresAt < Date.now()) {
      return null;
    }

    const user = await ctx.db
      .query("adminUsers")
      .withIndex("by_username", (q) => q.eq("username", session.username))
      .first();

    if (!user) return null;
    return {
      username: user.username,
      displayName: user.displayName,
    };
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
      throw new Error("New password must be at least 6 characters.");
    }
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_token", (q) => q.eq("token", token))
      .first();

    if (!session || session.expiresAt < Date.now()) {
      throw new Error("Session expired. Please log in again.");
    }

    const user = await ctx.db
      .query("adminUsers")
      .withIndex("by_username", (q) => q.eq("username", session.username))
      .first();
    if (!user) {
      throw new Error("Admin user not found.");
    }

    const currHash = await sha256Hex(currentPassword);
    if (currHash !== user.passwordHash) {
      return { ok: false, error: "Current password is incorrect." };
    }

    const nextHash = await sha256Hex(newPassword);
    await ctx.db.patch(user._id, { passwordHash: nextHash });
    return { ok: true };
  },
});
