"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import type { ActionResult } from "@/lib/actions";
import { canDeleteAuthUsers, deleteAuthUser } from "@/lib/auth/delete-auth-user";
import { auth } from "@/lib/auth/server";
import { requireUser, requireUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  deleteAccountSchema,
  passwordSchema,
  profileSchema,
  type DeleteAccountInput,
  type PasswordInput,
  type ProfileInput,
} from "@/lib/validations/settings";

/** Neon Auth's cookies all start with this. */
const AUTH_COOKIE_PREFIX = "__Secure-neon-auth";
/** Signed copy of the session that Neon Auth trusts for up to 5 minutes. */
const SESSION_CACHE_COOKIE = `${AUTH_COOKIE_PREFIX}.local.session_data`;

/** Expires a cookie. `__Secure-` cookies only go away with `secure` set. */
async function expireCookie(name: string) {
  (await cookies()).set(name, "", { maxAge: 0, path: "/", secure: true });
}

export async function updateName(
  input: ProfileInput,
): Promise<ActionResult<ProfileInput>> {
  await requireUserId();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { error } = await auth.updateUser({ name: parsed.data.name });
  if (error) {
    return { ok: false, message: "Couldn't save your name. Please try again." };
  }

  // Drop the cached session. The form then calls router.refresh(): a refresh()
  // here would re-render with this request's old cookie and the old name.
  await expireCookie(SESSION_CACHE_COOKIE);
  return { ok: true };
}

export async function changePassword(
  input: PasswordInput,
): Promise<ActionResult<PasswordInput>> {
  await requireUserId();
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const { currentPassword, newPassword, signOutOtherDevices } = parsed.data;
  const { error } = await auth.changePassword({
    currentPassword,
    newPassword,
    revokeOtherSessions: signOutOtherDevices,
  });
  if (error) {
    // Neon's server wrapper normalises Better Auth codes (INVALID_PASSWORD ->
    // invalid_credentials, PASSWORD_TOO_SHORT -> weak_password).
    if (error.code === "invalid_credentials") {
      return {
        ok: false,
        fieldErrors: { currentPassword: ["That isn't your current password"] },
      };
    }
    const message = error.message ?? "";
    if (error.code === "weak_password" || /compromised|breach/i.test(message)) {
      return {
        ok: false,
        fieldErrors: {
          newPassword: [message || "Choose a stronger password"],
        },
      };
    }
    return {
      ok: false,
      message: "Couldn't change your password. Please try again.",
    };
  }

  return { ok: true };
}

/**
 * Deletes everything the user recorded, then their login, then signs them out.
 * Data goes first: if removing the login fails, they can sign in and retry
 * instead of leaving data behind with no way to reach it.
 */
export async function deleteAccount(
  input: DeleteAccountInput,
): Promise<ActionResult<DeleteAccountInput>> {
  const user = await requireUser();
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  if (parsed.data.email.toLowerCase() !== user.email.toLowerCase()) {
    return {
      ok: false,
      fieldErrors: { email: ["That doesn't match the email you signed in with"] },
    };
  }
  if (!canDeleteAuthUsers()) {
    return {
      ok: false,
      message: "Deleting accounts isn't set up on this server yet.",
    };
  }

  const where = { userId: user.id };
  // Order matters: transactions and transfers point at accounts.
  await prisma.$transaction([
    prisma.transfer.deleteMany({ where }),
    prisma.transaction.deleteMany({ where }),
    prisma.budget.deleteMany({ where }),
    prisma.category.deleteMany({ where }),
    prisma.account.deleteMany({ where }),
  ]);

  if (!(await deleteAuthUser(user.id))) {
    refresh();
    return {
      ok: false,
      message:
        "Your data was deleted, but we couldn't close your account. Please try again.",
    };
  }

  // Their sessions are gone upstream; clear this browser's auth cookies too.
  const jar = await cookies();
  for (const cookie of jar.getAll()) {
    if (cookie.name.startsWith(AUTH_COOKIE_PREFIX)) await expireCookie(cookie.name);
  }
  return { ok: true };
}
