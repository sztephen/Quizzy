"use client";

import { Suspense } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Brain, ChevronRight, Layers, LayoutGrid } from "lucide-react";
import { useStudySet } from "@/lib/use-study-set";
import { MissingSet } from "@/components/missing-set";
import { Badge } from "@/components/ui/badge";

const modes = [
  {
    href: "/flashcards",
    icon: <Layers className="size-6" />,
    title: "Flashcards",
    desc: "Flip, sort with ✓ / ✗, review your misses",
  },
  {
    href: "/quiz",
    icon: <Brain className="size-6" />,
    title: "Quiz",
    desc: "Multiple choice, written & true/false",
  },
  {
    href: "/match",
    icon: <LayoutGrid className="size-6" />,
    title: "Match",
    desc: "Pair terms and definitions against the clock",
  },
];

function SetContent() {
  const set = useStudySet();

  if (set === undefined) return null;
  if (set === null) return <MissingSet />;

  return (
    <main className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <Badge variant="secondary">{set.cards.length} cards</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight break-words sm:text-4xl">
          {set.title}
        </h1>
        <p className="mt-2 text-muted-foreground">Pick a study mode to get started.</p>
      </motion.div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {modes.map((mode, i) => (
          <motion.div
            key={mode.href}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.08, duration: 0.4 }}
            whileHover={{ y: -5, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              href={`${mode.href}?id=${set.id}`}
              className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10"
            >
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                {mode.icon}
              </div>
              <h2 className="flex items-center gap-1 text-lg font-bold">
                {mode.title}
                <ChevronRight className="size-4 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">{mode.desc}</p>
            </Link>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-14"
      >
        <h2 className="mb-4 text-lg font-bold">Terms in this set</h2>
        <div className="space-y-2.5">
          {set.cards.map((card, i) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.45 + Math.min(i * 0.04, 0.6), duration: 0.3 }}
              className="flex overflow-hidden rounded-xl border border-border bg-card shadow-sm"
            >
              <div className="flex w-1/3 items-center border-r border-border bg-primary/5 px-4 py-3 sm:w-1/4">
                <span className="text-sm font-bold break-words">{card.term}</span>
              </div>
              <div className="flex flex-1 items-center px-4 py-3">
                <span className="text-sm break-words text-muted-foreground">
                  {card.definition}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </main>
  );
}

export default function SetPage() {
  return (
    <Suspense>
      <SetContent />
    </Suspense>
  );
}
