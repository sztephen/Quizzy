import { Suspense } from "react";
import { FlashcardsScreen } from "@/components/flashcards-screen";

export default function FlashcardsPage() {
  return (
    <Suspense>
      <FlashcardsScreen />
    </Suspense>
  );
}
