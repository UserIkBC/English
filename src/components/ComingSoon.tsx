import { LargeTitle } from "./ui/LargeTitle";

export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <main className="page">
      <LargeTitle title={title} subtitle={text} eyebrow="Próximamente" />
    </main>
  );
}
