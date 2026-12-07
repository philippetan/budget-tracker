"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { changePassword } from "@/app/(app)/settings/actions";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  PASSWORD_MAX_LENGTH,
  passwordSchema,
  type FieldErrors,
  type PasswordInput,
} from "@/lib/validations/settings";

const EMPTY: PasswordInput = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  signOutOtherDevices: true,
};

const PASSWORD_FIELDS = [
  { key: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { key: "newPassword", label: "New password", autoComplete: "new-password" },
  { key: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
] as const;

export function PasswordCard() {
  const [values, setValues] = useState<PasswordInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<PasswordInput>>({});
  const [pending, startTransition] = useTransition();

  function update<K extends keyof PasswordInput>(key: K, value: PasswordInput[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    startTransition(async () => {
      const result = await changePassword(values);
      if (result.ok) {
        setValues(EMPTY);
        toast.success(
          values.signOutOtherDevices
            ? "Password changed. Your other devices were signed out."
            : "Password changed",
        );
      } else {
        setErrors(result.fieldErrors ?? {});
        if (result.message) toast.error(result.message);
      }
    });
  }

  return (
    <Card>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>
            Change the password you sign in with.{" "}
            <Link
              href="/auth/forgot-password"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot it?
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {PASSWORD_FIELDS.map((field) => (
              <Field key={field.key} data-invalid={Boolean(errors[field.key])}>
                <FieldLabel htmlFor={`password-${field.key}`}>{field.label}</FieldLabel>
                <Input
                  id={`password-${field.key}`}
                  type="password"
                  value={values[field.key]}
                  onChange={(e) => update(field.key, e.target.value)}
                  autoComplete={field.autoComplete}
                  maxLength={PASSWORD_MAX_LENGTH}
                  aria-invalid={Boolean(errors[field.key])}
                />
                {field.key === "newPassword" ? (
                  <PasswordStrengthMeter password={values.newPassword} />
                ) : null}
                <FieldError
                  errors={errors[field.key]?.map((message) => ({ message }))}
                />
              </Field>
            ))}
            <Field orientation="horizontal">
              <Checkbox
                id="password-sign-out-others"
                checked={values.signOutOtherDevices}
                onCheckedChange={(checked) => update("signOutOtherDevices", checked)}
              />
              <FieldLabel htmlFor="password-sign-out-others" className="font-normal">
                Sign out of my other devices
              </FieldLabel>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={pending}>
            {pending ? "Changing…" : "Change password"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
