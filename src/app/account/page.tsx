import { LargeTitle } from "@/components/ui/LargeTitle";
import { AccountPanel } from "@/account/AccountPanel";
import { BackupPanel } from "@/account/BackupPanel";

export default function AccountPage() {
  return (
    <main className="page">
      <LargeTitle title="Account" subtitle="Your progress is saved on this computer and, when you are signed in, to your account as well." />
      <AccountPanel />
      <BackupPanel />
    </main>
  );
}
