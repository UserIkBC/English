import { Suspense } from "react";
import { LargeTitle } from "@/components/ui/LargeTitle";
import { BackLink } from "@/vocab/BackLink";
import { ReviewFromParams } from "@/vocab/ReviewFromParams";

export default function ReviewPage() {
  return (
    <main className="page">
      <BackLink href="/vocab" label="Vocabulary" />
      <LargeTitle title="Review" />
      <Suspense>
        <ReviewFromParams />
      </Suspense>
    </main>
  );
}
