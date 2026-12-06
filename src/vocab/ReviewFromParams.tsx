"use client";

import { useSearchParams } from "next/navigation";
import { LEGAL_AREAS, VOCAB_CATEGORIES, type LegalArea, type VocabCategory } from "@/content/schema/vocab";
import { ReviewSession } from "./ReviewSession";

/** Review session filtered by ?category=, ?area= and ?origin= in the URL. */
export function ReviewFromParams() {
  const sp = useSearchParams();
  const c = sp.get("category") ?? "";
  const a = sp.get("area") ?? "";
  const category = (VOCAB_CATEGORIES as readonly string[]).includes(c) ? (c as VocabCategory) : undefined;
  const legalArea = (LEGAL_AREAS as readonly string[]).includes(a) ? (a as LegalArea) : undefined;
  const origin = sp.get("origin") ?? undefined;
  return <ReviewSession key={sp.toString()} filter={{ category, legalArea, origin }} />;
}
