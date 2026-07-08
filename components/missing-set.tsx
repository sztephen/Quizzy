"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MissingSet() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 pt-44 pb-20 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"
      >
        <SearchX className="size-6" />
      </motion.div>
      <h1 className="text-2xl font-bold">Set not found</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        This set doesn&apos;t exist on this device. Sets are stored locally in your browser.
      </p>
      <Button render={<Link href="/create" />} className="mt-2">
        Create a new set
      </Button>
    </main>
  );
}
