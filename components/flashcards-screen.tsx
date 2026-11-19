"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  LayoutGrid,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { shuffle, type Flashcard } from "@/lib/parser";
import { useStudySet } from "@/lib/use-study-set";
import { MissingSet } from "@/components/missing-set";
import { StudyHeader } from "@/components/mode-tabs";

type Grade = "know" | "miss";
type View = "study" | "config" | "overview";
/** How the outgoing card leaves and the incoming one arrives. */
type CardMotion = { enterX: number; exitX: number; rotate: number };

const SECTION_PRESETS = [3, 5, 10, 15, 20, 25, 50];
const MAX_SEGMENTS = 60;

const DEAL: CardMotion = { enterX: 0, exitX: 0, rotate: 0 };
const KNOW: CardMotion = { enterX: 0, exitX: 260, rotate: 8 };
const MISS: CardMotion = { enterX: 0, exitX: -260, rotate: -8 };
const NEXT: CardMotion = { enterX: 120, exitX: -120, rotate: 0 };
const PREV: CardMotion = { enterX: -120, exitX: 120, rotate: 0 };

const cardVariants = {
  enter: (m: CardMotion) => ({
    opacity: 0,
    x: m.enterX,
    y: m.enterX ? 0 : 16,
    scale: 0.96,
    rotate: 0,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    transition: { type: "spring" as const, stiffness: 320, damping: 28 },
  },
  exit: (m: CardMotion) => ({
    opacity: 0,
    x: m.exitX,
    y: 0,
    scale: m.exitX ? 1 : 0.96,
    rotate: m.rotate,
    transition: { duration: 0.25, ease: "easeIn" as const },
  }),
};

const viewMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.22, ease: "easeOut" as const },
};

const pill =
  "flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground";
const pillOn = "border-primary/40 bg-primary/10 text-primary hover:text-primary";

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function EmptyState() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-4 pt-44 pb-20 text-center">
      <motion.div {...viewMotion}>
        <h1 className="text-2xl font-bold tracking-tight">No cards yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Paste a list of terms and definitions and start flipping.
        </p>
        <Button size="lg" className="mt-6" render={<Link href="/create" />}>
          <Plus data-icon="inline-start" /> Create a set
        </Button>
      </motion.div>
    </main>
  );
}

export function FlashcardsScreen() {
  const set = useStudySet(true);
  const hasId = useSearchParams().get("id") !== null;

  // `pool` is what the current session draws from (a section, hand-picked cards,
  // or the whole set) in its original order. `deck` is the pool (or the missed
  // part of it) in the order it is being studied this round.
  const [pool, setPool] = useState<Flashcard[]>([]);
  const [deck, setDeck] = useState<Flashcard[] | null>(null);
  const [dealId, setDealId] = useState(0);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [cardMotion, setCardMotion] = useState<CardMotion>(DEAL);
  const [burst, setBurst] = useState<{ kind: Grade; n: number } | null>(null);
  const [spins, setSpins] = useState(0);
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
    if (set) {
      setPool(set.cards);
      setDeck(set.cards);
    }
  }, [set]);

  const finished = deck !== null && deck.length > 0 && index >= deck.length;
  const card = deck && index < deck.length ? deck[index] : null;
  const total = deck?.length ?? 0;

  const missed = useMemo(
    () => (deck ? deck.filter((c) => results[c.id] !== "know") : []),
    [deck, results]
  );
  const knownCount = total - missed.length;
  const missCount = Object.values(results).filter((r) => r === "miss").length;
  const knowSoFar = Object.values(results).filter((r) => r === "know").length;

  /** Deal a fresh round. With shuffle on, every deal gets a new random order. */
  const deal = useCallback(
    (cards: Flashcard[]) => {
      setDeck(shuffled ? shuffle(cards) : cards);
      setResults({});
      setIndex(0);
      setFlipped(false);
      setCardMotion(DEAL);
      setDealId((n) => n + 1);
    },
    [shuffled]
  );

  const startSession = useCallback(
    (cards: Flashcard[]) => {
      setPool(cards);
      setRound(1);
      deal(cards);
      setView("study");
    },
    [deal]
  );

  const startSection = useCallback(
    (secs: Flashcard[][], i: number) => {
      setSectionIdx(i);
      startSession(secs[i]);
    },
    [startSession]
  );

  /** Start the current section (or set) over from round 1. */
  const restart = useCallback(() => {
    setSpins((n) => n + 1);
    setRound(1);
    deal(pool);
  }, [deal, pool]);

  const reviewMissed = useCallback(() => {
    const ids = new Set(missed.map((c) => c.id));
    setRound((r) => r + 1);
    deal(pool.filter((c) => ids.has(c.id)));
  }, [deal, missed, pool]);

  /** Toggling mid-round keeps progress and only reorders the cards still ahead. */
  function toggleShuffle() {
    const next = !shuffled;
    setShuffled(next);
    if (!deck || finished) return;

    const done = deck.slice(0, index);
    const rest = deck.slice(index);
    let reordered: Flashcard[];
    if (next) {
      reordered = shuffle(rest);
      // Make sure the card in front actually changes, so the toggle is visible.
      if (rest.length > 1 && reordered[0].id === rest[0].id) {
        const j = 1 + Math.floor(Math.random() * (rest.length - 1));
        [reordered[0], reordered[j]] = [reordered[j], reordered[0]];
      }
    } else {
      const ids = new Set(rest.map((c) => c.id));
      reordered = pool.filter((c) => ids.has(c.id));
    }
    setDeck([...done, ...reordered]);
    setFlipped(false);
    setCardMotion(DEAL);
    setDealId((n) => n + 1);
  }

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
      setCardMotion(kind === "know" ? KNOW : MISS);
      setBurst((b) => ({ kind, n: (b?.n ?? 0) + 1 }));
      setFlipped(false);
      setIndex((i) => i + 1);
    },
    [card]
  );

  const go = useCallback(
    (delta: number) => {
      if (!deck) return;
      setCardMotion(delta > 0 ? NEXT : PREV);
      setFlipped(false);
      setIndex((i) => Math.min(Math.max(i + delta, 0), deck.length));
    },
    [deck]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (view !== "study" || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "r") return restart();
      if (finished || !card) return;
      if (key === " " || key === "enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (key === "arrowleft") go(-1);
      else if (key === "arrowright") go(1);
      else if (key === "1" || key === "x") grade("miss");
      else if (key === "2" || key === "k") grade("know");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, finished, go, grade, restart, view]);

  if (set === undefined || (set && deck === null)) return null;
  if (set === null) return hasId ? <MissingSet /> : <EmptyState />;

  // A section has to be smaller than the set, otherwise there is nothing to split.
  const maxSize = set.cards.length - 1;
  const canSplit = maxSize >= 1;
  const size = Math.min(Math.max(sizeChoice, 1), Math.max(maxSize, 1));
  const sectionCount = Math.ceil(set.cards.length / size);
  const sizePresets = SECTION_PRESETS.filter((s) => s <= maxSize);
  const allSectionsDone = sections !== null && completed.size === sections.length;
  const restartLabel = sections ? "Restart section" : "Restart";
  const closeConfig = () => setView(sections ? "overview" : "study");

  function createSections() {
    const base = shuffleFirst ? shuffle(set!.cards) : set!.cards;
    setSections(chunk(base, size));
    setCompleted(new Set());
    setView("overview");
  }

  function studyPicked() {
    const cards = set!.cards.filter((c) => picked.has(c.id));
    if (cards.length === 0) return;
    setSections(null);
    setCompleted(new Set());
    startSession(cards);
  }

  function removeSections() {
    setSections(null);
    setCompleted(new Set());
    startSession(set!.cards);
  }

  const viewKey = view === "study" ? (finished ? "done" : "study") : view;

  return (
    <main className="mx-auto max-w-3xl px-4 pt-20 pb-8 sm:px-6">
      <StudyHeader setId={set.id} title={set.title} active="flashcards" />

      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setView(sections ? "overview" : "config")}
          className={cn(pill, (sections !== null || view === "config") && pillOn)}
        >
          <LayoutGrid className="size-3.5" />
          {sections ? `Section ${sectionIdx + 1} of ${sections.length}` : "Sections"}
        </button>
        <button onClick={() => setDefFirst((v) => !v)} className={cn(pill, defFirst && pillOn)}>
          <ArrowLeftRight className="size-3.5" />
          {defFirst ? "Definition first" : "Term first"}
        </button>
        <button
          onClick={toggleShuffle}
          aria-pressed={shuffled}
          className={cn(pill, shuffled && pillOn)}
        >
          <motion.span
            animate={{ rotate: shuffled ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="flex"
          >
            <Shuffle className="size-3.5" />
          </motion.span>
          Shuffle {shuffled ? "on" : "off"}
        </button>
        {round > 1 && (
          <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
            Round {round}
          </span>
        )}
        {view === "study" && (
          <button onClick={restart} className={cn(pill, "ml-auto")} title="Restart (R)">
            <motion.span
              animate={{ rotate: -360 * spins }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="flex"
            >
              <RotateCcw className="size-3.5" />
            </motion.span>
            {restartLabel}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {/* ---------- Section config ---------- */}
        {view === "config" && (
          <motion.div
            key={viewKey}
            {...viewMotion}
            className="rounded-3xl border border-border bg-card p-6 sm:p-8"
          >
            <h2 className="text-xl font-bold tracking-tight">Split into sections</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Learn a few cards at a time. Master a section, then move to the next.
            </p>

            <div className="mt-6 flex rounded-full bg-muted p-1">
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
                    "flex-1 cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors",
                    configMode === m.key && "bg-background text-foreground shadow-sm"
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
                  {canSplit ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex h-11 items-center rounded-xl border border-border">
                          <button
                            onClick={() => setSizeChoice(Math.max(size - 1, 1))}
                            disabled={size <= 1}
                            className="flex h-full w-10 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            aria-label="Fewer cards per section"
                          >
                            <Minus className="size-4" />
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={maxSize}
                            value={sizeChoice || ""}
                            onChange={(e) =>
                              setSizeChoice(
                                Math.min(Math.max(Math.floor(Number(e.target.value)) || 0, 0), maxSize)
                              )
                            }
                            onBlur={() => setSizeChoice(size)}
                            aria-label="Cards per section"
                            className="h-full w-12 [appearance:textfield] bg-transparent text-center text-sm font-bold outline-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            onClick={() => setSizeChoice(Math.min(size + 1, maxSize))}
                            disabled={size >= maxSize}
                            className="flex h-full w-10 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                            aria-label="More cards per section"
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                        {sizePresets.map((preset) => (
                          <button
                            key={preset}
                            onClick={() => setSizeChoice(preset)}
                            className={cn(
                              "h-11 min-w-11 cursor-pointer rounded-xl border border-border px-3 text-sm font-bold transition-colors hover:border-primary/40",
                              size === preset && "border-primary bg-primary text-primary-foreground"
                            )}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <motion.p
                        key={size}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 text-sm text-muted-foreground"
                      >
                        {set.cards.length} cards → {sectionCount} sections of{" "}
                        {set.cards.length % size === 0 ? size : `up to ${size}`}
                      </motion.p>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      This set is too small to split — it has only {set.cards.length}{" "}
                      {set.cards.length === 1 ? "card" : "cards"}.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-3 block text-sm font-semibold">
                    Which cards go in each section
                  </label>
                  <div className="flex gap-2">
                    {(
                      [
                        { value: false, label: "In order", hint: "first five, next five…" },
                        { value: true, label: "Random mix", hint: "random cards per section" },
                      ] as const
                    ).map((o) => (
                      <button
                        key={o.label}
                        onClick={() => setShuffleFirst(o.value)}
                        className={cn(
                          "flex-1 cursor-pointer rounded-xl border border-border px-4 py-3 text-left transition-colors hover:border-primary/40",
                          shuffleFirst === o.value && "border-primary bg-primary/5"
                        )}
                      >
                        <span
                          className={cn(
                            "flex items-center gap-1.5 text-sm font-semibold",
                            shuffleFirst === o.value && "text-primary"
                          )}
                        >
                          {o.label}
                          {shuffleFirst === o.value && <Check className="ml-auto size-4" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{o.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    size="lg"
                    className="flex-1"
                    disabled={!canSplit}
                    onClick={createSections}
                  >
                    Create sections <ArrowRight data-icon="inline-end" />
                  </Button>
                  <Button size="lg" variant="outline" onClick={closeConfig}>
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
                          "flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-border px-3 py-2.5 text-left text-sm font-semibold break-words transition-colors hover:border-primary/40",
                          active && "border-primary bg-primary/5 text-primary"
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
                    className="flex-1"
                    disabled={picked.size === 0}
                    onClick={studyPicked}
                  >
                    Study {picked.size} {picked.size === 1 ? "card" : "cards"}
                    <ArrowRight data-icon="inline-end" />
                  </Button>
                  <Button size="lg" variant="outline" onClick={closeConfig}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ---------- Sections overview ---------- */}
        {view === "overview" && sections && (
          <motion.div key={viewKey} {...viewMotion}>
            <h2 className="text-xl font-bold tracking-tight">
              {allSectionsDone ? "All sections mastered" : "Your sections"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Get every card right to master a section. Pick any section to start it fresh.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {sections.map((sec, i) => {
                const done = completed.has(i);
                return (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => startSection(sections, i)}
                    className={cn(
                      "cursor-pointer rounded-2xl border bg-card p-5 text-left transition-colors hover:border-primary/50",
                      done ? "border-success/40" : "border-border",
                      i === sectionIdx && !done && "border-primary/40"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Section {i + 1}</span>
                      {done ? (
                        <span className="flex items-center gap-1 text-xs font-bold text-success">
                          <Check className="size-3.5" /> Mastered
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-muted-foreground">
                          {sec.length} cards
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {sec.map((c) => c.term).join(" · ")}
                    </p>
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setView("config")}>
                Re-split
              </Button>
              <Button variant="ghost" onClick={removeSections}>
                Remove sections
              </Button>
            </div>
          </motion.div>
        )}

        {/* ---------- Study ---------- */}
        {view === "study" && !finished && card && deck && (
          <motion.div key={viewKey} {...viewMotion}>
            {/* Progress: one segment per card, coloured by how it was graded */}
            <div className="mb-3 flex items-center gap-3">
              <motion.span
                key={`miss-${missCount}`}
                initial={{ scale: missCount ? 1.5 : 1 }}
                animate={{ scale: 1 }}
                className="flex w-9 items-center gap-1 text-sm font-bold text-destructive tabular-nums"
              >
                <X className="size-4" /> {missCount}
              </motion.span>

              {total <= MAX_SEGMENTS ? (
                <div className={cn("flex flex-1", total > 30 ? "gap-0.5" : "gap-1")}>
                  {deck.map((c, i) => (
                    <span
                      key={c.id}
                      className={cn(
                        "h-1.5 flex-1 origin-center rounded-full transition-all duration-300",
                        i === index && "scale-y-[1.8]",
                        results[c.id] === "know"
                          ? "bg-success"
                          : results[c.id] === "miss"
                            ? "bg-destructive"
                            : "bg-border",
                        i === index && "bg-foreground"
                      )}
                    />
                  ))}
                </div>
              ) : (
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                  <motion.div
                    className="h-full rounded-full bg-primary"
                    animate={{ width: `${(index / total) * 100}%` }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  />
                </div>
              )}

              <motion.span
                key={`know-${knowSoFar}`}
                initial={{ scale: knowSoFar ? 1.5 : 1 }}
                animate={{ scale: 1 }}
                className="flex w-9 items-center justify-end gap-1 text-sm font-bold text-success tabular-nums"
              >
                {knowSoFar} <Check className="size-4" />
              </motion.span>
            </div>

            <p className="mb-3 text-center text-xs font-semibold text-muted-foreground tabular-nums">
              {index + 1} / {total}
            </p>

            {/* Card — its height tracks the viewport so the screen never needs scrolling */}
            <div className="relative">
              {/* The rest of the deck, peeking out underneath */}
              {[2, 1].map((n) => (
                <motion.div
                  key={n}
                  aria-hidden
                  initial={false}
                  animate={{
                    y: n * 10,
                    scale: 1 - n * 0.04,
                    opacity: total - index > n ? 1 - n * 0.35 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="absolute inset-0 rounded-3xl border border-border bg-card"
                />
              ))}

              <AnimatePresence mode="popLayout" custom={cardMotion} initial={false}>
                <motion.div
                  key={`${card.id}-${dealId}`}
                  custom={cardMotion}
                  variants={cardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <motion.div
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="perspective-1200 cursor-pointer select-none"
                    onClick={() => setFlipped((f) => !f)}
                  >
                    <motion.div
                      className="preserve-3d relative h-[clamp(13rem,calc(100dvh-27rem),26rem)]"
                      animate={{ rotateX: flipped ? 180 : 0 }}
                      transition={{ type: "spring", stiffness: 220, damping: 24 }}
                    >
                      <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-border bg-card p-8 shadow-lg shadow-foreground/5 sm:p-10">
                        <span className="absolute top-5 left-6 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                          {defFirst ? "Definition" : "Term"}
                        </span>
                        <p className="text-center text-3xl font-bold tracking-tight text-balance break-words sm:text-5xl">
                          {defFirst ? card.definition : card.term}
                        </p>
                        <span className="absolute bottom-5 text-xs text-muted-foreground">
                          tap to flip
                        </span>
                      </div>
                      <div className="backface-hidden absolute inset-0 flex rotate-x-180 flex-col items-center justify-center rounded-3xl bg-primary p-8 text-primary-foreground shadow-lg shadow-primary/20 sm:p-10">
                        <span className="absolute top-5 left-6 text-[11px] font-semibold tracking-widest text-primary-foreground/70 uppercase">
                          {defFirst ? "Term" : "Definition"}
                        </span>
                        <p className="text-center text-2xl font-semibold text-balance break-words sm:text-4xl">
                          {defFirst ? card.term : card.definition}
                        </p>
                      </div>
                    </motion.div>
                  </motion.div>
                </motion.div>
              </AnimatePresence>

              {/* Quick ✓ / ✗ stamp when a card is graded */}
              {burst && (
                <motion.div
                  key={burst.n}
                  aria-hidden
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 0], scale: [0.4, 1.1, 1.3] }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                >
                  <span
                    className={cn(
                      "flex size-20 items-center justify-center rounded-full text-white",
                      burst.kind === "know" ? "bg-success" : "bg-destructive"
                    )}
                  >
                    {burst.kind === "know" ? (
                      <Check className="size-10" strokeWidth={3} />
                    ) : (
                      <X className="size-10" strokeWidth={3} />
                    )}
                  </span>
                </motion.div>
              )}
            </div>

            {/* Controls */}
            <div className="mt-9 flex items-center justify-center gap-3">
              <button
                onClick={() => go(-1)}
                disabled={index === 0}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
                aria-label="Previous card"
              >
                <ArrowLeft className="size-5" />
              </button>

              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => grade("miss")}
                className="flex h-14 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-destructive/10 text-sm font-bold text-destructive transition-colors hover:bg-destructive/15 sm:max-w-52"
              >
                <X className="size-5" strokeWidth={2.5} /> Still learning
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => grade("know")}
                className="flex h-14 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-success/10 text-sm font-bold text-success transition-colors hover:bg-success/15 sm:max-w-52"
              >
                <Check className="size-5" strokeWidth={2.5} /> Know it
              </motion.button>

              <button
                onClick={() => go(1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Skip card"
              >
                <ArrowRight className="size-5" />
              </button>
            </div>

            <p className="mt-4 hidden text-center text-xs text-muted-foreground sm:block">
              space flip · 1 still learning · 2 know it · ← → move · R restart
            </p>
          </motion.div>
        )}

        {/* ---------- End screen ---------- */}
        {view === "study" && finished && deck && (
          <motion.div
            key={viewKey}
            {...viewMotion}
            className="rounded-3xl border border-border bg-card p-8 text-center sm:p-10"
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="relative mx-auto size-28"
            >
              <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                <circle cx="50" cy="50" r="44" fill="none" strokeWidth="8" className="stroke-muted" />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  className={missed.length === 0 ? "stroke-success" : "stroke-primary"}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: total ? knownCount / total : 0 }}
                  transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xl font-bold tabular-nums">
                {knownCount}/{total}
              </span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="mt-5 text-2xl font-bold tracking-tight"
            >
              {missed.length > 0
                ? `${missed.length} to review`
                : sections
                  ? allSectionsDone
                    ? "All sections mastered"
                    : `Section ${sectionIdx + 1} mastered`
                  : "You know them all"}
            </motion.h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {sections && `Section ${sectionIdx + 1} of ${sections.length} · `}
              Round {round}
              {shuffled && " · shuffled"}
            </p>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-2"
            >
              {missed.length > 0 && (
                <Button size="lg" onClick={reviewMissed}>
                  Review {missed.length} missed <ArrowRight data-icon="inline-end" />
                </Button>
              )}
              {sections && sectionIdx < sections.length - 1 && (
                <Button
                  size="lg"
                  variant={missed.length === 0 ? "default" : "outline"}
                  onClick={() => startSection(sections, sectionIdx + 1)}
                >
                  Next section <ArrowRight data-icon="inline-end" />
                </Button>
              )}
              <Button size="lg" variant="outline" onClick={restart}>
                <RotateCcw data-icon="inline-start" /> {restartLabel}
              </Button>
              {sections && (
                <Button size="lg" variant="ghost" onClick={() => setView("overview")}>
                  All sections
                </Button>
              )}
            </motion.div>

            {missed.length > 0 && (
              <div className="mt-8 divide-y divide-border border-t border-border text-left">
                {missed.map((c, i) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + Math.min(i * 0.04, 0.5) }}
                    className="flex gap-4 py-2.5 text-sm"
                  >
                    <span className="w-1/3 shrink-0 font-semibold break-words">{c.term}</span>
                    <span className="break-words text-muted-foreground">{c.definition}</span>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
