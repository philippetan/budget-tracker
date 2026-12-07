"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { updateName } from "@/app/(app)/settings/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  profileSchema,
  type FieldErrors,
  type ProfileInput,
} from "@/lib/validations/settings";

export function ProfileCard({ name, email }: { name: string; email: string }) {
  const [value, setValue] = useState(name);
  const [errors, setErrors] = useState<FieldErrors<ProfileInput>>({});
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const unchanged = value.trim() === name;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = profileSchema.safeParse({ name: value });
    if (!parsed.success) {
      setErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    startTransition(async () => {
      const result = await updateName({ name: value });
      if (result.ok) {
        setValue(parsed.data.name);
        toast.success("Name updated");
        // New request without the cached session: sidebar and greeting update.
        router.refresh();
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
          <CardTitle>Profile</CardTitle>
          <CardDescription>How you appear in the app.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                id="profile-name"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setErrors({});
                }}
                maxLength={100}
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
              />
              <FieldError errors={errors.name?.map((message) => ({ message }))} />
            </Field>
            <Field>
              <FieldLabel htmlFor="profile-email">Email</FieldLabel>
              <Input id="profile-email" value={email} readOnly disabled />
              <FieldDescription>
                You sign in with this email. It can&apos;t be changed.
              </FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={pending || unchanged}>
            {pending ? "Saving…" : "Save name"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
