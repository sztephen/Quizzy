"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Layers, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteSet, getSets } from "@/lib/storage";
import type { StudySet } from "@/lib/parser";

export default function SetsPage() {
  const [sets, setSets] = useState<StudySet[] | null>(null);

  useEffect(() => {
    setSets(getSets());
  }, []);

  function remove(id: string) {
    deleteSet(id);
    setSets(getSets());
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My sets</h1>
          <p className="mt-2 text-muted-foreground">
            Stored right in your browser — nothing leaves your device.
          </p>
        </div>
        <Button render={<Link href="/create" />} className="shadow-lg shadow-primary/25">
          <Plus data-icon="inline-start" /> New set
        </Button>
      </motion.div>

      {sets !== null && sets.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-16 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-24 text-center"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Layers className="size-6" />
          </div>
          <div>
            <p className="font-bold">No sets yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Paste your first vocab list and it will show up here.
            </p>
          </div>
          <Button render={<Link href="/create" />} className="mt-2">
            Create your first set <ArrowRight data-icon="inline-end" />
          </Button>
        </motion.div>
      )}

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence>
          {sets?.map((set, i) => (
            <motion.div
              key={set.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, delay: i * 0.06 }}
              whileHover={{ y: -4 }}
              className="group relative rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-xl hover:shadow-primary/10"
            >
              <Link href={`/set?id=${set.id}`} className="absolute inset-0 rounded-2xl" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold break-words">{set.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {set.cards.length} cards ·{" "}
                    {new Date(set.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    remove(set.id);
                  }}
                  className="relative z-10 cursor-pointer rounded-lg p-2 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Delete ${set.title}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {set.cards.slice(0, 4).map((c) => (
                  <span
                    key={c.id}
                    className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground"
                  >
                    {c.term}
                  </span>
                ))}
                {set.cards.length > 4 && (
                  <span className="rounded-md px-2 py-0.5 text-xs text-muted-foreground">
                    +{set.cards.length - 4} more
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </main>
  );
}
