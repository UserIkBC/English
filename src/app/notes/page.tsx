import { LargeTitle } from "@/components/ui/LargeTitle";
import { NotesApp } from "@/notes/NotesApp";

export default function NotesPage() {
  return (
    <main className="page">
      <LargeTitle title="Notes" subtitle="Your notebook: saved on this device and in your account." />
      <NotesApp />
    </main>
  );
}
