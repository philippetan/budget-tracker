import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/landing/site-header";
import { Button } from "@/components/ui/button";

// Shared by every auth screen (sign in, sign up, forgot password, ...):
// a top bar that leads back to the landing page.
export default function AuthLayout({ children }: LayoutProps<"/auth">) {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />
        <Button variant="ghost" nativeButton={false} render={<Link href="/" />}>
          <ArrowLeftIcon />
          Back to home
        </Button>
      </header>
      {children}
    </>
  );
}
