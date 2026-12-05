import { LargeTitle } from "@/components/ui/LargeTitle";
import { AccountPanel } from "@/account/AccountPanel";

export default function CuentaPage() {
  return (
    <main className="page">
      <LargeTitle title="Cuenta" subtitle="Tu progreso se guarda en este ordenador y, con la sesión iniciada, también en tu cuenta." />
      <AccountPanel />
    </main>
  );
}
