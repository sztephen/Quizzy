"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  LayoutGrid,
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
type View = "study" | "config" | "overview";

const SECTION_SIZES = [2, 3, 4, 5, 7, 10];

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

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

  // Sectioning
  const [view, setView] = useState<View>("study");
  const [sections, setSections] = useState<Flashcard[][] | null>(null);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [configMode, setConfigMode] = useState<"auto" | "pick">("auto");
  const [sizeChoice, setSizeChoice] = useState(5);
  const [shuffleFirst, setShuffleFirst] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());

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

  // The cards the current study session draws from (a section, or the whole set)
  const currentPool = sections ? sections[sectionIdx] : (set?.cards ?? []);

  const startRound = useCallback((cards: Flashcard[], randomize: boolean) => {
    setDeck(randomize ? shuffle(cards) : cards);
    setResults({});
    setIndex(0);
    setFlipped(false);
    setDirection(1);
  }, []);

  const startSection = useCallback(
    (secs: Flashcard[][], i: number) => {
      setSectionIdx(i);
      setRound(1);
      startRound(secs[i], shuffled);
      setView("study");
    },
    [startRound, shuffled]
  );

  // A perfect pass (no misses) marks the section as mastered
  useEffect(() => {
    if (finished && sections && missed.length === 0) {
      setCompleted((prev) => {
        if (prev.has(sectionIdx)) return prev;
        const next = new Set(prev);
        next.add(sectionIdx);
        return next;
      });
    }
  }, [finished, sections, missed.length, sectionIdx]);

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
      if (view !== "study" || finished || !card) return;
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
  }, [card, finished, go, grade, view]);

  if (set === undefined || (set && deck === null)) return null;
  if (set === null) return <MissingSet />;

  const total = deck?.length ?? 0;
  const sizeOptions = SECTION_SIZES.filter((s) => s < set.cards.length);
  const sectionCountFor = (size: number) => Math.ceil(set.cards.length / size);
  const allSectionsDone = sections !== null && completed.size === sections.length;

  function createSections() {
    const base = shuffleFirst ? shuffle(set!.cards) : set!.cards;
    const secs = chunk(base, sizeChoice);
    setSections(secs);
    setCompleted(new Set());
    setView("overview");
  }

  function studyPicked() {
    const cards = set!.cards.filter((c) => picked.has(c.id));
    if (cards.length === 0) return;
    setSections(null);
    setCompleted(new Set());
    setRound(1);
    startRound(cards, shuffled);
    setView("study");
  }

  function removeSections() {
    setSections(null);
    setCompleted(new Set());
    setRound(1);
    startRound(set!.cards, shuffled);
    setView("study");
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pt-24 pb-16 sm:px-6">
      {/* Top bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" render={<Link href={`/set?id=${set.id}`} />}>
          <ChevronLeft data-icon="inline-start" /> {set.title}
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {round > 1 && <Badge variant="secondary">Round {round}</Badge>}
          <button
            onClick={() => setView(sections ? "overview" : "config")}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-accent",
              (sections !== null || view === "config") && "border-primary bg-primary/10 text-primary"
            )}
          >
            <LayoutGrid className="size-3.5" />
            {sections ? `Section ${sectionIdx + 1}/${sections.length}` : "Sections"}
          </button>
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
              if (deck) {
                const restored = currentPool.filter((c) => deck.some((d) => d.id === c.id));
                startRound(next ? deck : restored, next);
              }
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

      {/* ---------- Section config ---------- */}
      {view === "config" && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-border bg-card p-8 shadow-xl shadow-primary/10"
        >
          <h2 className="text-2xl font-bold">Split into sections</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Learn a few cards at a time. Master a section, then move to the next.
          </p>

          <div className="mt-6 flex gap-2">
            {(
              [
                { key: "auto", label: "Auto split" },
                { key: "pick", label: "Pick cards myself" },
              ] as const
            ).map((m) => (
              <button
                key={m.key}
                onClick={() => setConfigMode(m.key)}
                className={cn(
                  "flex-1 cursor-pointer rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition-all hover:border-primary/40",
                  configMode === m.key &&
                    "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {configMode === "auto" && (
            <div className="mt-7 space-y-7">
              <div>
                <label className="mb-3 block text-sm font-semibold">Cards per section</label>
                <div className="flex flex-wrap gap-2">
                  {sizeOptions.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSizeChoice(size)}
                      className={cn(
                        "cursor-pointer rounded-xl border border-border px-4 py-2.5 text-sm font-bold transition-all hover:border-primary/40",
                        sizeChoice === size &&
                          "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                      )}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                {sizeOptions.length === 0 && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    This set is too small to split — it has only {set.cards.length} cards.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-3 block text-sm font-semibold">Order</label>
                <div className="flex gap-2">
                  {(
                    [
                      { value: false, label: "Keep order", hint: "first five, second five…" },
                      { value: true, label: "Shuffle first", hint: "random cards in each section" },
                    ] as const
                  ).map((o) => (
                    <button
                      key={o.label}
                      onClick={() => setShuffleFirst(o.value)}
                      className={cn(
                        "flex-1 cursor-pointer rounded-xl border border-border px-4 py-3 text-left transition-all hover:border-primary/40",
                        shuffleFirst === o.value &&
                          "border-primary bg-primary/10 shadow-md shadow-primary/10"
                      )}
                    >
                      <span
                        className={cn(
                          "flex items-center gap-1.5 text-sm font-semibold",
                          shuffleFirst === o.value && "text-primary"
                        )}
                      >
                        {o.value && <Shuffle className="size-3.5" />}
                        {o.label}
                        {shuffleFirst === o.value && <Check className="ml-auto size-4" />}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{o.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              {sizeOptions.length > 0 && (
                <div className="rounded-xl bg-secondary/60 px-4 py-3 text-center text-sm font-medium text-secondary-foreground">
                  {set.cards.length} cards → {sectionCountFor(sizeChoice)} sections of up to{" "}
                  {sizeChoice}
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  size="lg"
                  className="flex-1 shadow-lg shadow-primary/25"
                  disabled={sizeOptions.length === 0}
                  onClick={createSections}
                >
                  Create sections <ArrowRight data-icon="inline-end" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => setView(sections ? "overview" : "study")}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {configMode === "pick" && (
            <div className="mt-7 space-y-5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold">
                  Choose the cards to study ({picked.size} selected)
                </label>
                <button
                  onClick={() =>
                    setPicked(
                      picked.size === set.cards.length
                        ? new Set()
                        : new Set(set.cards.map((c) => c.id))
                    )
                  }
                  className="cursor-pointer text-xs font-semibold text-primary hover:underline"
                >
                  {picked.size === set.cards.length ? "Clear all" : "Select all"}
                </button>
              </div>
              <div className="no-scrollbar grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {set.cards.map((c) => {
                  const active = picked.has(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() =>
                        setPicked((prev) => {
                          const next = new Set(prev);
                          if (next.has(c.id)) next.delete(c.id);
                          else next.add(c.id);
                          return next;
                        })
                      }
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-border px-3 py-2.5 text-left text-sm font-semibold break-words transition-all hover:border-primary/40",
                        active && "border-primary bg-primary/10 text-primary"
                      )}
                    >
                      {c.term}
                      {active && <Check className="size-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-3">
                <Button
                  size="lg"
                  className="flex-1 shadow-lg shadow-primary/25"
                  disabled={picked.size === 0}
                  onClick={studyPicked}
                >
                  Study {picked.size} {picked.size === 1 ? "card" : "cards"}
                  <ArrowRight data-icon="inline-end" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => setView(sections ? "overview" : "study")}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* ---------- Sections overview ---------- */}
      {view === "overview" && sections && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-bold">
              {allSectionsDone ? "All sections mastered! 🎉" : "Your sections"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {allSectionsDone
                ? "Every card got a perfect pass. Restudy any section, or remove sections to review the whole set."
                : "Get every card in a section right to mark it mastered."}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {sections.map((sec, i) => {
              const done = completed.has(i);
              return (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => startSection(sections, i)}
                  className={cn(
                    "cursor-pointer rounded-2xl border-2 bg-card p-5 text-left shadow-sm transition-colors hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10",
                    done ? "border-success/40" : "border-border"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Section {i + 1}</span>
                    {done ? (
                      <span className="flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">
                        <Check className="size-3.5" /> Mastered
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-muted-foreground">
                        {sec.length} cards
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {sec.slice(0, 4).map((c) => (
                      <span
                        key={c.id}
                        className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground"
                      >
                        {c.term}
                      </span>
                    ))}
                    {sec.length > 4 && (
                      <span className="rounded-md px-2 py-0.5 text-xs text-muted-foreground">
                        +{sec.length - 4}
                      </span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={() => setView("config")}>
              <LayoutGrid data-icon="inline-start" /> Re-split
            </Button>
            <Button variant="ghost" onClick={removeSections}>
              Remove sections
            </Button>
          </div>
        </motion.div>
      )}

      {/* ---------- Study ---------- */}
      {view === "study" && !finished && card && (
        <>
          {/* Section dots */}
          {sections && (
            <div className="mb-5 flex items-center justify-center gap-1.5">
              {sections.map((_, i) => (
                <button
                  key={i}
                  onClick={() => startSection(sections, i)}
                  aria-label={`Go to section ${i + 1}`}
                  className={cn(
                    "h-1.5 cursor-pointer rounded-full transition-all",
                    i === sectionIdx
                      ? "w-8 bg-primary"
                      : completed.has(i)
                        ? "w-4 bg-success/70 hover:bg-success"
                        : "w-4 bg-border hover:bg-primary/40"
                  )}
                />
              ))}
            </div>
          )}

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
            {sections && (
              <span className="text-muted-foreground/60"> · section {sectionIdx + 1} of {sections.length}</span>
            )}
          </p>

          {/* Card */}
          <div className="perspective-1200 relative">
            <AnimatePresence mode="popLayout" custom={direction} initial={false}>
              <motion.div
                key={`${card.id}-${round}-${sectionIdx}`}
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

      {/* ---------- End screen ---------- */}
      {view === "study" && finished && deck && (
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
            {missed.length === 0 ? (allSectionsDone ? "🏆" : "🎉") : "💪"}
          </motion.div>
          <h2 className="text-2xl font-bold">
            {sections
              ? missed.length === 0
                ? allSectionsDone
                  ? "All sections mastered!"
                  : `Section ${sectionIdx + 1} mastered!`
                : `Section ${sectionIdx + 1} — round complete`
              : missed.length === 0
                ? "Perfect round!"
                : "Round complete"}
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
            {sections && sectionIdx < sections.length - 1 && (
              <Button
                size="lg"
                variant={missed.length === 0 ? "default" : "outline"}
                className={cn(missed.length === 0 && "shadow-lg shadow-primary/25")}
                onClick={() => startSection(sections, sectionIdx + 1)}
              >
                Next section <ArrowRight data-icon="inline-end" />
              </Button>
            )}
            {sections && (
              <Button size="lg" variant="outline" onClick={() => setView("overview")}>
                <LayoutGrid data-icon="inline-start" /> All sections
              </Button>
            )}
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setRound(1);
                startRound(currentPool, shuffled);
              }}
            >
              <RotateCcw data-icon="inline-start" /> Start over
            </Button>
            {!sections && (
              <Button size="lg" variant="ghost" render={<Link href={`/set?id=${set.id}`} />}>
                Back to set
              </Button>
            )}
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
