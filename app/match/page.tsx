"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, Clock, RotateCcw, Trophy, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { sample, shuffle, uid, type Flashcard } from "@/lib/parser";
import { getBestMatchTime, saveBestMatchTime } from "@/lib/storage";
import { useStudySet } from "@/lib/use-study-set";
import { MissingSet } from "@/components/missing-set";

interface Tile {
  key: string;
  cardId: string;
  text: string;
  kind: "term" | "definition";
}

const MAX_PAIRS = 6;
const MISS_PENALTY = 1; // seconds, like Quizlet

function buildTiles(cards: Flashcard[]): Tile[] {
  const pairs = sample(cards, Math.min(MAX_PAIRS, cards.length));
  return shuffle(
    pairs.flatMap((c): Tile[] => [
      { key: uid(), cardId: c.id, text: c.term, kind: "term" },
      { key: uid(), cardId: c.id, text: c.definition, kind: "definition" },
    ])
  );
}

function formatTime(s: number): string {
  return `${s.toFixed(1)}s`;
}

function MatchContent() {
  const set = useStudySet();

  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finalTime, setFinalTime] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pairCount = useMemo(
    () => (tiles ? new Set(tiles.map((t) => t.cardId)).size : 0),
    [tiles]
  );

  useEffect(() => {
    if (set) {
      setTiles(buildTiles(set.cards));
      setBest(getBestMatchTime(set.id));
    }
  }, [set]);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const base = elapsed;
    const interval = setInterval(() => {
      setElapsed(base + (performance.now() - start) / 1000);
    }, 100);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const restart = useCallback(() => {
    if (!set) return;
    setTiles(buildTiles(set.cards));
    setSelected(null);
    setMatched(new Set());
    setWrong([]);
    setMisses(0);
    setRunning(false);
    setElapsed(0);
    setFinalTime(null);
    setIsNewBest(false);
  }, [set]);

  function pick(tile: Tile) {
    if (finalTime !== null || matched.has(tile.cardId) || wrong.length > 0) return;
    if (!running) setRunning(true);

    if (selected === null) {
      setSelected(tile.key);
      return;
    }
    if (selected === tile.key) {
      setSelected(null);
      return;
    }

    const first = tiles!.find((t) => t.key === selected)!;
    setSelected(null);

    if (first.cardId === tile.cardId) {
      const next = new Set(matched);
      next.add(tile.cardId);
      setMatched(next);
      if (next.size === pairCount) {
        setRunning(false);
        const total = Math.round((elapsed + misses * MISS_PENALTY) * 10) / 10;
        setFinalTime(total);
        if (best === null || total < best) {
          saveBestMatchTime(set!.id, total);
          setBest(total);
          setIsNewBest(true);
        }
      }
    } else {
      setMisses((m) => m + 1);
      setWrong([first.key, tile.key]);
      if (wrongTimer.current) clearTimeout(wrongTimer.current);
      wrongTimer.current = setTimeout(() => setWrong([]), 500);
    }
  }

  if (set === undefined || (set && tiles === null)) return null;
  if (set === null) return <MissingSet />;

  const displayTime = finalTime ?? elapsed + misses * MISS_PENALTY;

  return (
    <main className="mx-auto max-w-4xl px-4 pt-24 pb-16 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" render={<Link href={`/set?id=${set.id}`} />}>
          <ChevronLeft data-icon="inline-start" /> {set.title}
        </Button>
        <div className="flex items-center gap-2">
          {misses > 0 && finalTime === null && (
            <Badge variant="secondary" className="text-destructive">
              +{misses * MISS_PENALTY}s penalty
            </Badge>
          )}
          {best !== null && (
            <Badge variant="secondary" className="gap-1">
              <Trophy className="size-3" /> best {formatTime(best)}
            </Badge>
          )}
          <Badge className="gap-1.5 px-3 py-1.5 text-sm tabular-nums">
            <Clock className="size-3.5" /> {formatTime(displayTime)}
          </Badge>
        </div>
      </div>

      {finalTime === null ? (
        <>
          <p className="mb-6 text-center text-sm text-muted-foreground">
            Match each term with its definition. Wrong pairs cost +{MISS_PENALTY}s.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            <AnimatePresence>
              {tiles!.map((tile) =>
                matched.has(tile.cardId) ? null : (
                  <motion.button
                    key={tile.key}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={
                      wrong.includes(tile.key)
                        ? { opacity: 1, scale: 1, x: [0, -8, 8, -6, 6, 0] }
                        : { opacity: 1, scale: 1, x: 0 }
                    }
                    exit={{ opacity: 0, scale: 0.5, rotate: 6 }}
                    transition={{ duration: 0.3 }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => pick(tile)}
                    className={cn(
                      "flex min-h-28 cursor-pointer items-center justify-center rounded-2xl border-2 bg-card p-4 text-center text-sm font-semibold break-words shadow-sm transition-colors select-none",
                      selected === tile.key
                        ? "border-primary bg-primary/10 shadow-lg shadow-primary/20"
                        : wrong.includes(tile.key)
                          ? "border-destructive bg-destructive/10"
                          : "border-border hover:border-primary/40 hover:shadow-md",
                      tile.kind === "definition" && "font-normal text-muted-foreground"
                    )}
                  >
                    {tile.text}
                  </motion.button>
                )
              )}
            </AnimatePresence>
          </div>
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-border bg-card p-10 text-center shadow-xl shadow-primary/10"
        >
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
            className="mx-auto mb-4 text-5xl"
          >
            {isNewBest ? "🏆" : "⚡"}
          </motion.div>
          <h2 className="text-2xl font-bold">{isNewBest ? "New best time!" : "All matched!"}</h2>
          <p className="mt-2 text-5xl font-bold text-primary tabular-nums">
            {formatTime(finalTime)}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {misses} wrong {misses === 1 ? "pair" : "pairs"} (+{misses * MISS_PENALTY}s)
            {best !== null && !isNewBest && <> · best {formatTime(best)}</>}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" className="shadow-lg shadow-primary/25" onClick={restart}>
              <Zap data-icon="inline-start" /> Play again
            </Button>
            <Button size="lg" variant="outline" render={<Link href={`/set?id=${set.id}`} />}>
              <RotateCcw data-icon="inline-start" /> Back to set
            </Button>
          </div>
        </motion.div>
      )}
    </main>
  );
}

export default function MatchPage() {
  return (
    <Suspense>
      <MatchContent />
    </Suspense>
  );
}
