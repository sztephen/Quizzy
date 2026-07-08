"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  RotateCcw,
  Shuffle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { shuffle, type Flashcard } from "@/lib/parser";
import { useStudySet } from "@/lib/use-study-set";
import { MissingSet } from "@/components/missing-set";

type Grade = "know" | "miss";

function FlashcardsContent() {
  const set = useStudySet();

  const [deck, setDeck] = useState<Flashcard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [direction, setDirection] = useState(1);
  const [results, setResults] = useState<Record<string, Grade>>({});
  const [round, setRound] = useState(1);
  const [shuffled, setShuffled] = useState(false);
  const [defFirst, setDefFirst] = useState(false);

  useEffect(() => {
    if (set) setDeck(set.cards);
  }, [set]);

  const finished = deck !== null && deck.length > 0 && index >= deck.length;
  const card = deck && index < deck.length ? deck[index] : null;

  const missed = useMemo(
    () => (deck ? deck.filter((c) => results[c.id] !== "know") : []),
    [deck, results]
  );
  const knownCount = deck ? deck.length - missed.length : 0;
  const missCount = Object.values(results).filter((r) => r === "miss").length;
  const knowSoFar = Object.values(results).filter((r) => r === "know").length;

  const startRound = useCallback((cards: Flashcard[], randomize: boolean) => {
    setDeck(randomize ? shuffle(cards) : cards);
    setResults({});
    setIndex(0);
    setFlipped(false);
    setDirection(1);
  }, []);

  const grade = useCallback(
    (kind: Grade) => {
      if (!card) return;
      setResults((r) => ({ ...r, [card.id]: kind }));
      setDirection(1);
      setFlipped(false);
      setIndex((i) => i + 1);
    },
    [card]
  );

  const go = useCallback(
    (delta: number) => {
      if (!deck) return;
      setDirection(delta);
      setFlipped(false);
      setIndex((i) => Math.min(Math.max(i + delta, 0), deck.length));
    },
    [deck]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (finished || !card) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "1" || e.key.toLowerCase() === "x") grade("miss");
      else if (e.key === "2" || e.key.toLowerCase() === "k") grade("know");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, finished, go, grade]);

  if (set === undefined || (set && deck === null)) return null;
  if (set === null) return <MissingSet />;

  const total = deck?.length ?? 0;

  return (
    <main className="mx-auto max-w-3xl px-4 pt-24 pb-16 sm:px-6">
      {/* Top bar */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" render={<Link href={`/set?id=${set!.id}`} />}>
          <ChevronLeft data-icon="inline-start" /> {set!.title}
        </Button>
        <div className="flex items-center gap-2">
          {round > 1 && <Badge variant="secondary">Round {round}</Badge>}
          <button
            onClick={() => setDefFirst((v) => !v)}
            className={cn(
              "cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent",
              defFirst && "border-primary bg-primary/10 text-primary"
            )}
          >
            {defFirst ? "Definition first" : "Term first"}
          </button>
          <button
            onClick={() => {
              const next = !shuffled;
              setShuffled(next);
              if (deck) startRound(next ? deck : (set?.cards.filter((c) => deck.some((d) => d.id === c.id)) ?? deck), next);
            }}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent",
              shuffled && "border-primary bg-primary/10 text-primary"
            )}
          >
            <Shuffle className="size-3.5" /> Shuffle
          </button>
        </div>
      </div>

      {!finished && card && (
        <>
          {/* Progress */}
          <div className="mb-6 flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-sm font-bold text-destructive">
              <X className="size-4" /> {missCount}
            </span>
            <div className="flex-1">
              <Progress value={(index / total) * 100} />
            </div>
            <span className="flex items-center gap-1.5 text-sm font-bold text-success">
              <Check className="size-4" /> {knowSoFar}
            </span>
          </div>

          <p className="mb-4 text-center text-sm font-semibold text-muted-foreground">
            {index + 1} / {total}
          </p>

          {/* Card */}
          <div className="perspective-1200 relative">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={`${card.id}-${round}`}
                custom={direction}
                initial={{ opacity: 0, x: direction * 120, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: direction * -120, scale: 0.95 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                <div
                  className="perspective-1200 cursor-pointer select-none"
                  onClick={() => setFlipped((f) => !f)}
                >
                  <motion.div
                    className="preserve-3d relative h-80 sm:h-96"
                    animate={{ rotateX: flipped ? 180 : 0 }}
                    transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
                  >
                    <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl border border-border bg-card p-10 shadow-2xl shadow-primary/10">
                      <Badge variant="secondary">{defFirst ? "definition" : "term"}</Badge>
                      <p className="text-center text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                        {defFirst ? card.definition : card.term}
                      </p>
                      <p className="absolute bottom-6 text-xs text-muted-foreground">
                        click or press space to flip
                      </p>
                    </div>
                    <div className="backface-hidden absolute inset-0 flex rotate-x-180 flex-col items-center justify-center gap-4 rounded-3xl border border-primary/30 bg-primary p-10 text-primary-foreground shadow-2xl shadow-primary/30">
                      <Badge className="bg-primary-foreground/15 text-primary-foreground">
                        {defFirst ? "term" : "definition"}
                      </Badge>
                      <p className="text-center text-2xl font-semibold text-balance sm:text-3xl">
                        {defFirst ? card.term : card.definition}
                      </p>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Controls */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => go(-1)}
              disabled={index === 0}
              className="flex size-12 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              aria-label="Previous card"
            >
              <ArrowLeft className="size-5" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => grade("miss")}
              className="flex size-16 cursor-pointer items-center justify-center rounded-full border-2 border-destructive/30 bg-destructive/10 text-destructive shadow-lg shadow-destructive/10 transition-colors hover:border-destructive/60"
              aria-label="Still learning"
            >
              <X className="size-7" strokeWidth={2.5} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => grade("know")}
              className="flex size-16 cursor-pointer items-center justify-center rounded-full border-2 border-success/30 bg-success/10 text-success shadow-lg shadow-success/10 transition-colors hover:border-success/60"
              aria-label="I know this"
            >
              <Check className="size-7" strokeWidth={2.5} />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => go(1)}
              className="flex size-12 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
              aria-label="Next card"
            >
              <ArrowRight className="size-5" />
            </motion.button>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            space = flip · ← → = navigate · 1 = ✗ · 2 = ✓
          </p>
        </>
      )}

      {/* End screen */}
      {finished && deck && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="rounded-3xl border border-border bg-card p-10 text-center shadow-xl shadow-primary/10"
        >
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
            className="mx-auto mb-4 text-5xl"
          >
            {missed.length === 0 ? "🎉" : "💪"}
          </motion.div>
          <h2 className="text-2xl font-bold">
            {missed.length === 0 ? "Perfect round!" : "Round complete"}
          </h2>

          <div className="mx-auto mt-6 flex max-w-xs items-center justify-center gap-8">
            <div className="relative size-28">
              <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" className="stroke-secondary" />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  className="stroke-primary"
                  style={{ pathLength: 0 }}
                  animate={{ pathLength: total ? knownCount / total : 0 }}
                  transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xl font-bold">
                {total ? Math.round((knownCount / total) * 100) : 0}%
              </span>
            </div>
            <div className="space-y-2 text-left text-sm">
              <p className="flex items-center gap-2 font-semibold text-success">
                <Check className="size-4" /> {knownCount} known
              </p>
              <p className="flex items-center gap-2 font-semibold text-destructive">
                <X className="size-4" /> {missed.length} to review
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {missed.length > 0 && (
              <Button
                size="lg"
                className="shadow-lg shadow-primary/25"
                onClick={() => {
                  setRound((r) => r + 1);
                  startRound(missed, true);
                }}
              >
                Review {missed.length} missed
                <ArrowRight data-icon="inline-end" />
              </Button>
            )}
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setRound(1);
                startRound(set!.cards, shuffled);
              }}
            >
              <RotateCcw data-icon="inline-start" /> Start over
            </Button>
            <Button size="lg" variant="ghost" render={<Link href={`/set?id=${set!.id}`} />}>
              Back to set
            </Button>
          </div>

          {missed.length > 0 && (
            <div className="mt-8 space-y-2 text-left">
              <p className="text-sm font-bold text-muted-foreground">Cards to review</p>
              {missed.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.05 }}
                  className="flex overflow-hidden rounded-xl border border-border"
                >
                  <div className="flex w-1/3 items-center border-r border-border bg-destructive/5 px-4 py-2.5">
                    <span className="text-sm font-bold break-words">{c.term}</span>
                  </div>
                  <div className="flex flex-1 items-center px-4 py-2.5">
                    <span className="text-sm break-words text-muted-foreground">{c.definition}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </main>
  );
}

export default function FlashcardsPage() {
  return (
    <Suspense>
      <FlashcardsContent />
    </Suspense>
  );
}
