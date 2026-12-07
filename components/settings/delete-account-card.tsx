"use client";

import { useState, useTransition } from "react";
import { z } from "zod";

import { deleteAccount } from "@/app/(app)/settings/actions";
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
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  deleteAccountSchema,
  type DeleteAccountInput,
  type FieldErrors,
} from "@/lib/validations/settings";

export function DeleteAccountCard({
  email,
  enabled,
}: {
  email: string;
  /** False when the server isn't set up to remove logins. */
  enabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [errors, setErrors] = useState<FieldErrors<DeleteAccountInput>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  function onOpenChange(next: boolean) {
    if (pending) return;
    if (next) {
      setTyped("");
      setErrors({});
      setFormError(undefined);
    }
    setOpen(next);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = deleteAccountSchema.safeParse({ email: typed });
    if (!parsed.success) {
      setErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    startTransition(async () => {
      const result = await deleteAccount({ email: typed });
      if (result.ok) {
        // A full page load, not router.push: it drops the browser's cached
        // session, so the home page doesn't still think they're signed in.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
        return;
      }
      setErrors(result.fieldErrors ?? {});
      setFormError(result.message);
    });
  }

  return (
    <Card className="ring-destructive/30">
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>
          Permanently delete your account and everything in it: your accounts,
          transactions, transfers, categories and budgets. This can&apos;t be
          undone.
        </CardDescription>
      </CardHeader>
      {!enabled ? (
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Account deletion isn&apos;t available right now.
          </p>
        </CardContent>
      ) : null}
      <CardFooter className="justify-end">
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogTrigger
            render={<Button variant="destructive" disabled={!enabled} />}
          >
            Delete account
          </DialogTrigger>
          <DialogContent className="sm:max-w-md" showCloseButton={!pending}>
            <form onSubmit={onSubmit} noValidate>
              <DialogHeader>
                <DialogTitle>Delete your account?</DialogTitle>
                <DialogDescription>
                  All your accounts, transactions, transfers, categories and
                  budgets will be deleted, and you&apos;ll be signed out. This
                  can&apos;t be undone.
                </DialogDescription>
              </DialogHeader>
              <FieldGroup className="py-6">
                <Field data-invalid={Boolean(errors.email)}>
                  <FieldLabel htmlFor="delete-confirm-email" className="block leading-relaxed">
                    Type <span className="font-semibold break-all">{email}</span> to
                    confirm
                  </FieldLabel>
                  <Input
                    id="delete-confirm-email"
                    value={typed}
                    onChange={(e) => {
                      setTyped(e.target.value);
                      setErrors({});
                    }}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={pending}
                    aria-invalid={Boolean(errors.email)}
                  />
                  <FieldError errors={errors.email?.map((message) => ({ message }))} />
                </Field>
                {formError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                ) : null}
              </FieldGroup>
              <DialogFooter>
                <DialogClose
                  render={<Button type="button" variant="outline" disabled={pending} />}
                >
                  Cancel
                </DialogClose>
                <Button type="submit" variant="destructive" disabled={pending || !matches}>
                  {pending ? "Deleting…" : "Delete my account"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardFooter>
    </Card>
  );
}
