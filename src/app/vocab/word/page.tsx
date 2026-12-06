import { Suspense } from "react";
import { BackLink } from "@/vocab/BackLink";
import { CustomEntry } from "@/vocab/CustomEntry";

export default function WordPage() {
  return (
    <main className="page">
      <BackLink href="/vocab" label="Vocabulary" />
      <Suspense>
        <CustomEntry />
      </Suspense>
    </main>
  );
}
