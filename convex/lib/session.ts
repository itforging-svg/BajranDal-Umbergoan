import { MutationCtx, QueryCtx } from "../_generated/server";

export const INACTIVITY_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
  token: string,
): Promise<{ username: string; displayName: string }> {
  if (!token) {
    throw new Error("Unauthorized: Please log in as admin.");
  }

  const session = await ctx.db
    .query("adminSessions")
    .withIndex("by_token", (q) => q.eq("token", token))
    .first();

  if (!session || session.expiresAt < Date.now()) {
    throw new Error("Session expired. Please log in again.");
  }

  const lastActive = session.lastActiveAt ?? session._creationTime;
  if (Date.now() - lastActive > INACTIVITY_TIMEOUT_MS) {
    throw new Error("Session expired due to inactivity. Please log in again.");
  }

  const user = await ctx.db
    .query("adminUsers")
    .withIndex("by_username", (q) => q.eq("username", session.username))
    .first();

  if (!user) {
    throw new Error("Admin user not found.");
  }

  return { username: user.username, displayName: user.displayName };
}
