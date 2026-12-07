import "server-only";

// Neon Auth doesn't let users delete themselves (Better Auth's /delete-user is
// off), and the app's database role can only read `neon_auth`. So the user's
// login is removed through the Neon API with a project-scoped API key.

const NEON_API = "https://console.neon.tech/api/v2";

function config() {
  const apiKey = process.env.NEON_API_KEY;
  const projectId = process.env.NEON_PROJECT_ID;
  // The branch whose Neon Auth this deployment uses (production on Vercel).
  const branchId = process.env.NEON_BRANCH_ID;
  return apiKey && projectId && branchId
    ? { apiKey, projectId, branchId }
    : null;
}

/** False when the env vars above are missing, so the UI can say so. */
export function canDeleteAuthUsers(): boolean {
  return config() !== null;
}

/**
 * Deletes a Neon Auth user (and with it their sessions).
 * Returns true when the user is gone, including when they already were.
 */
export async function deleteAuthUser(userId: string): Promise<boolean> {
  const c = config();
  if (!c) return false;

  const url = `${NEON_API}/projects/${encodeURIComponent(c.projectId)}/branches/${encodeURIComponent(c.branchId)}/auth/users/${encodeURIComponent(userId)}`;
  try {
    const response = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${c.apiKey}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok || response.status === 404) return true;
    console.error("[deleteAuthUser] Neon API error", response.status, await response.text().catch(() => ""));
    return false;
  } catch (error) {
    console.error("[deleteAuthUser] Neon API request failed", error);
    return false;
  }
}
