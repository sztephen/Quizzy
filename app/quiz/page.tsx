"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Pencil,
  RotateCcw,
  Sparkles,
  ToggleLeft,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { sample, shuffle, type Flashcard } from "@/lib/parser";
import { useStudySet } from "@/lib/use-study-set";
import { MissingSet } from "@/components/missing-set";

type QType = "mc" | "written" | "tf";

interface Question {
  card: Flashcard;
  type: QType;
  prompt: string;
  answer: string;
  options?: string[];
  tfShown?: string;
  tfIsCorrect?: boolean;
}

interface Answered {
  question: Question;
  given: string;
  correct: boolean;
}

const TYPE_META: { key: QType; label: string; icon: React.ReactNode; needsTwo: boolean }[] = [
  { key: "mc", label: "Multiple choice", icon: <Sparkles className="size-4" />, needsTwo: true },
  { key: "written", label: "Written", icon: <Pencil className="size-4" />, needsTwo: false },
  { key: "tf", label: "True / False", icon: <ToggleLeft className="size-4" />, needsTwo: true },
];

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!?]$/, "");
}

function buildQuestions(
  cards: Flashcard[],
  opts: { types: QType[]; count: number; answerWith: "term" | "definition" }
): Question[] {
  const pool = sample(cards, opts.count);
  return pool.map((card) => {
    const type = opts.types[Math.floor(Math.random() * opts.types.length)];
    const prompt = opts.answerWith === "definition" ? card.term : card.definition;
    const answer = opts.answerWith === "definition" ? card.definition : card.term;

    if (type === "mc") {
      const distractors = sample(
        cards.filter((c) => c.id !== card.id),
        3
      ).map((c) => (opts.answerWith === "definition" ? c.definition : c.term));
      return { card, type, prompt, answer, options: shuffle([answer, ...distractors]) };
    }
    if (type === "tf") {
      const isCorrect = Math.random() < 0.5 || cards.length < 2;
      const other = sample(cards.filter((c) => c.id !== card.id), 1)[0];
      const tfShown =
        isCorrect || !other
          ? answer
          : opts.answerWith === "definition"
            ? other.definition
            : other.term;
      return { card, type, prompt, answer, tfShown, tfIsCorrect: tfShown === answer };
    }
    return { card, type, prompt, answer };
  });
}

function QuizContent() {
  const set = useStudySet();

  const [phase, setPhase] = useState<"setup" | "play" | "results">("setup");
  const [types, setTypes] = useState<QType[]>(["mc"]);
  const [count, setCount] = useState<number | null>(null);
  const [answerWith, setAnswerWith] = useState<"term" | "definition">("definition");

  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Answered[]>([]);
  const [given, setGiven] = useState<string | null>(null);
  const [written, setWritten] = useState("");

  const cards = set?.cards ?? [];
  const maxCount = cards.length;
  const effectiveCount = count ?? Math.min(10, maxCount);
  const canUseTwo = cards.length >= 2;

  const question = questions[qIndex];
  const isCorrect = useMemo(() => {
    if (!question || given === null) return false;
    if (question.type === "tf") return given === (question.tfIsCorrect ? "true" : "false");
    return normalize(given) === normalize(question.answer);
  }, [question, given]);

  if (set === undefined) return null;
  if (set === null) return <MissingSet />;

  function start(fromCards?: Flashcard[]) {
    const source = fromCards ?? cards;
    const allowed = canUseTwo ? types : types.filter((t) => t === "written");
    const qs = buildQuestions(source, {
      types: allowed.length > 0 ? allowed : ["written"],
      count: fromCards ? fromCards.length : effectiveCount,
      answerWith,
    });
    setQuestions(qs);
    setQIndex(0);
    setAnswers([]);
    setGiven(null);
    setWritten("");
    setPhase("play");
  }

  function submit(value: string) {
    if (given !== null || !question) return;
    setGiven(value);
    const correct =
      question.type === "tf"
        ? value === (question.tfIsCorrect ? "true" : "false")
        : normalize(value) === normalize(question.answer);
    setAnswers((a) => [...a, { question, given: value, correct }]);
  }

  function next() {
    if (qIndex + 1 >= questions.length) {
      setPhase("results");
    } else {
      setQIndex((i) => i + 1);
      setGiven(null);
      setWritten("");
    }
  }

  const missedCards = answers.filter((a) => !a.correct).map((a) => a.question.card);
  const score = answers.filter((a) => a.correct).length;

  return (
    <main className="mx-auto max-w-2xl px-4 pt-24 pb-16 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" size="sm" render={<Link href={`/set?id=${set.id}`} />}>
          <ChevronLeft data-icon="inline-start" /> {set.title}
        </Button>
        {phase === "play" && (
          <Badge variant="secondary">
            {qIndex + 1} / {questions.length}
          </Badge>
        )}
      </div>

      {/* ---------- Setup ---------- */}
      {phase === "setup" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-border bg-card p-8 shadow-xl shadow-primary/10"
        >
          <h1 className="text-2xl font-bold">Set up your quiz</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick the question types and length — just like the real thing.
          </p>

          <div className="mt-7 space-y-7">
            <div>
              <label className="mb-3 block text-sm font-semibold">Question types</label>
              <div className="flex flex-wrap gap-2">
                {TYPE_META.map((t) => {
                  const disabled = t.needsTwo && !canUseTwo;
                  const active = types.includes(t.key);
                  return (
                    <button
                      key={t.key}
                      disabled={disabled}
                      onClick={() =>
                        setTypes((prev) => {
                          const next = active ? prev.filter((k) => k !== t.key) : [...prev, t.key];
                          return next.length === 0 ? prev : next;
                        })
                      }
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition-all hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-40",
                        active &&
                          "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                      )}
                    >
                      {t.icon} {t.label}
                      {active && <Check className="size-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <label className="text-sm font-semibold">Questions</label>
                <span className="rounded-lg bg-secondary px-2.5 py-1 text-sm font-bold text-secondary-foreground tabular-nums">
                  {effectiveCount}
                </span>
              </div>
              <Slider
                min={1}
                max={maxCount}
                value={effectiveCount}
                onValueChange={(v) => setCount(Array.isArray(v) ? v[0] : v)}
              />
            </div>

            <div>
              <label className="mb-3 block text-sm font-semibold">Answer with</label>
              <div className="flex gap-2">
                {(["definition", "term"] as const).map((side) => (
                  <button
                    key={side}
                    onClick={() => setAnswerWith(side)}
                    className={cn(
                      "flex-1 cursor-pointer rounded-xl border border-border px-4 py-2.5 text-sm font-semibold capitalize transition-all hover:border-primary/40",
                      answerWith === side &&
                        "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                    )}
                  >
                    {side}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {answerWith === "definition"
                  ? "You'll be shown the term and answer with its definition."
                  : "You'll be shown the definition and answer with the term."}
              </p>
            </div>

            <Button size="lg" className="w-full shadow-lg shadow-primary/25" onClick={() => start()}>
              Start quiz <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        </motion.div>
      )}

      {/* ---------- Play ---------- */}
      {phase === "play" && question && (
        <>
          <div className="mb-8">
            <Progress value={(qIndex / questions.length) * 100} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={qIndex}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.3 }}
              className={cn(
                "rounded-3xl border-2 bg-card p-8 shadow-xl transition-colors",
                given === null
                  ? "border-border shadow-primary/5"
                  : isCorrect
                    ? "border-success/50 shadow-success/10"
                    : "border-destructive/50 shadow-destructive/10"
              )}
            >
              <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
                {question.type === "mc"
                  ? "Choose the answer"
                  : question.type === "written"
                    ? "Type the answer"
                    : "True or false?"}
              </p>
              <h2 className="mt-3 text-2xl font-bold text-balance sm:text-3xl">
                {question.prompt}
              </h2>

              {question.type === "tf" && (
                <div className="mt-4 rounded-xl border border-border bg-secondary/50 p-4 text-lg font-medium">
                  {question.tfShown}
                </div>
              )}

              {/* MC options */}
              {question.type === "mc" && (
                <div className="mt-6 grid gap-2.5">
                  {question.options!.map((opt, i) => {
                    const chosen = given === opt;
                    const isAnswer = normalize(opt) === normalize(question.answer);
                    return (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 + i * 0.06 }}
                        whileTap={given === null ? { scale: 0.98 } : undefined}
                        disabled={given !== null}
                        onClick={() => submit(opt)}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-border px-4 py-3.5 text-left text-sm font-medium transition-all hover:border-primary/50 hover:bg-accent disabled:cursor-default",
                          given !== null && isAnswer && "border-success bg-success/10",
                          given !== null && chosen && !isAnswer && "border-destructive bg-destructive/10",
                          given !== null && !chosen && !isAnswer && "opacity-50"
                        )}
                      >
                        {opt}
                        {given !== null && isAnswer && <Check className="size-4 shrink-0 text-success" />}
                        {given !== null && chosen && !isAnswer && (
                          <X className="size-4 shrink-0 text-destructive" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}

              {/* Written */}
              {question.type === "written" && (
                <form
                  className="mt-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (written.trim()) submit(written);
                  }}
                >
                  <Input
                    autoFocus
                    disabled={given !== null}
                    placeholder="Type your answer…"
                    value={written}
                    onChange={(e) => setWritten(e.target.value)}
                    className="h-12 text-base"
                  />
                  {given === null && (
                    <Button type="submit" className="mt-3 w-full" disabled={!written.trim()}>
                      Check answer
                    </Button>
                  )}
                </form>
              )}

              {/* True / False buttons */}
              {question.type === "tf" && given === null && (
                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => submit("true")}
                    className="cursor-pointer rounded-xl border-2 border-success/40 bg-success/5 px-4 py-3.5 font-bold text-success transition-all hover:bg-success/15"
                  >
                    True
                  </button>
                  <button
                    onClick={() => submit("false")}
                    className="cursor-pointer rounded-xl border-2 border-destructive/40 bg-destructive/5 px-4 py-3.5 font-bold text-destructive transition-all hover:bg-destructive/15"
                  >
                    False
                  </button>
                </div>
              )}

              {/* Feedback */}
              <AnimatePresence>
                {given !== null && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      className={cn(
                        "mt-6 flex items-start gap-3 rounded-xl p-4",
                        isCorrect ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                      )}
                    >
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 400, damping: 15 }}
                        className="mt-0.5"
                      >
                        {isCorrect ? <Check className="size-5" /> : <X className="size-5" />}
                      </motion.span>
                      <div className="text-sm font-medium">
                        {isCorrect ? (
                          "Nailed it!"
                        ) : (
                          <>
                            <p className="font-bold">Not quite.</p>
                            <p className="mt-1 text-foreground">
                              {question.type === "tf"
                                ? `That pairing was ${question.tfIsCorrect ? "correct" : "wrong"} — the right answer is "${question.answer}".`
                                : `Correct answer: ${question.answer}`}
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                    <Button autoFocus size="lg" className="mt-4 w-full" onClick={next}>
                      {qIndex + 1 >= questions.length ? "See results" : "Next question"}
                      <ArrowRight data-icon="inline-end" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </>
      )}

      {/* ---------- Results ---------- */}
      {phase === "results" && (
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
            {score === answers.length ? "🏆" : score / Math.max(answers.length, 1) >= 0.7 ? "🎉" : "📚"}
          </motion.div>
          <h2 className="text-2xl font-bold">
            {score} / {answers.length} correct
          </h2>
          <p className="mt-1 text-4xl font-bold text-primary">
            {answers.length ? Math.round((score / answers.length) * 100) : 0}%
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {missedCards.length > 0 && (
              <Button
                size="lg"
                className="shadow-lg shadow-primary/25"
                onClick={() => start(missedCards)}
              >
                Retake {missedCards.length} missed
                <ArrowRight data-icon="inline-end" />
              </Button>
            )}
            <Button size="lg" variant="outline" onClick={() => setPhase("setup")}>
              <RotateCcw data-icon="inline-start" /> New quiz
            </Button>
          </div>

          {missedCards.length > 0 && (
            <div className="mt-8 space-y-2 text-left">
              <p className="text-sm font-bold text-muted-foreground">Review these</p>
              {answers
                .filter((a) => !a.correct)
                .map((a, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.05 }}
                    className="rounded-xl border border-border p-4"
                  >
                    <p className="font-bold">{a.question.prompt}</p>
                    <p className="mt-1 text-sm text-destructive">
                      Your answer: {a.question.type === "tf" ? a.given : a.given || "—"}
                    </p>
                    <p className="text-sm text-success">Correct: {a.question.answer}</p>
                  </motion.div>
                ))}
            </div>
          )}
        </motion.div>
      )}
    </main>
  );
}

export default function QuizPage() {
  return (
    <Suspense>
      <QuizContent />
    </Suspense>
  );
}
