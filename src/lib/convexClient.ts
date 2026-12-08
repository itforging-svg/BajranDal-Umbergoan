import { ConvexReactClient } from "convex/react";
import { anyApi } from "convex/server";

const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;

export const isConvexConfigured = Boolean(convexUrl && convexUrl.trim().length > 0);

export const convexClient = isConvexConfigured
  ? new ConvexReactClient(convexUrl!.trim())
  : null;

/**
 * Using anyApi avoids requiring generated `convex/_generated/api` at build time
 * before `npx convex dev` is run, while still calling the exact Convex functions.
 */
export const convexApi = anyApi;

/**
 * Uploads a data URL (from live camera or file input) to Convex File Storage
 * and returns the storageId. Returns undefined if Convex is not configured.
 */
export async function uploadDataUrlToConvex(
  dataUrl: string | null,
): Promise<string | undefined> {
  if (!dataUrl || !convexClient) return undefined;

  const uploadUrl = await convexClient.mutation(
    convexApi.files.generateUploadUrl,
    {},
  );
  const blob = await (await fetch(dataUrl)).blob();

  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: { "Content-Type": blob.type || "image/jpeg" },
    body: blob,
  });

  if (!res.ok) {
    throw new Error(`Upload failed with status ${res.status}`);
  }

  const { storageId } = (await res.json()) as { storageId: string };
  return storageId;
}
