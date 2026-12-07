import { z } from "zod";

// Neon Auth's password rules (Better Auth defaults), same as sign-up.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Name must be 100 characters or less"),
});

export type ProfileInput = z.input<typeof profileSchema>;

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `Use at least ${PASSWORD_MIN_LENGTH} characters`,
      )
      .max(
        PASSWORD_MAX_LENGTH,
        `Use ${PASSWORD_MAX_LENGTH} characters or fewer`,
      ),
    confirmPassword: z.string(),
    /** Ends every other session (other browsers and phones). */
    signOutOtherDevices: z.boolean(),
  })
  .refine((v) => v.confirmPassword === v.newPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current one",
  });

export type PasswordInput = z.input<typeof passwordSchema>;

export const deleteAccountSchema = z.object({
  /** The user types their email to confirm; the server compares it. */
  email: z.string().trim().min(1, "Type your email to confirm"),
});

export type DeleteAccountInput = z.input<typeof deleteAccountSchema>;

/** Field errors keyed by a form's fields. */
export type FieldErrors<T> = Partial<Record<keyof T, string[]>>;
