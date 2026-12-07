import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/app-shell/page-header";
import { DeleteAccountCard } from "@/components/settings/delete-account-card";
import { PasswordCard } from "@/components/settings/password-card";
import { ProfileCard } from "@/components/settings/profile-card";
import { Skeleton } from "@/components/ui/skeleton";
import { canDeleteAuthUsers } from "@/lib/auth/delete-auth-user";
import { requireUser } from "@/lib/auth/session";

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your profile, password and account."
      />
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  await connection();
  const user = await requireUser();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {/* key: start from the saved name again after it changes */}
      <ProfileCard key={user.name} name={user.name} email={user.email} />
      <PasswordCard />
      <DeleteAccountCard email={user.email} enabled={canDeleteAuthUsers()} />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );
}
