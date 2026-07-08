"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, FileText, Sparkles, TriangleAlert, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CopyButton } from "@/components/copy-button";
import { cn } from "@/lib/utils";
import { parseCards, uid, SEPARATOR_OPTIONS, type SeparatorChoice } from "@/lib/parser";
import { saveSet } from "@/lib/storage";
import { AI_PROMPT, FORMAT_EXAMPLE } from "@/lib/sample-content";

export default function CreatePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [separator, setSeparator] = useState<SeparatorChoice>("auto");

  const result = useMemo(() => parseCards(text, separator), [text, separator]);
  const canCreate = result.cards.length > 0;

  function create() {
    if (!canCreate) return;
    const set = {
      id: uid(),
      title: title.trim() || "Untitled set",
      cards: result.cards,
      createdAt: Date.now(),
    };
    saveSet(set);
    router.push(`/set?id=${set.id}`);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Create a set</h1>
        <p className="mt-2 text-muted-foreground">
          Paste one card per line — <span className="font-semibold text-foreground">term - definition</span>.
          Separators are auto-detected.
        </p>
      </motion.div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        {/* Left: input */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-semibold">Title</label>
            <Input
              placeholder="e.g. SAT Vocab — Unit 4"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-sm font-semibold">Your cards</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setText(FORMAT_EXAMPLE)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold transition-colors hover:bg-accent"
                >
                  <FileText className="size-3.5" /> Use example
                </button>
                <CopyButton text={AI_PROMPT} label="AI prompt" />
              </div>
            </div>
            <Textarea
              placeholder={"ephemeral - lasting a very short time\nubiquitous - found everywhere\n..."}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-72 resize-y font-mono text-sm leading-7"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Term / definition separator</label>
            <div className="flex flex-wrap gap-2">
              {SEPARATOR_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => setSeparator(opt.value)}
                  className={cn(
                    "cursor-pointer rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold transition-all hover:border-primary/40",
                    separator === opt.value &&
                      "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button
              size="lg"
              className="h-11 px-6 shadow-lg shadow-primary/25"
              disabled={!canCreate}
              onClick={create}
            >
              Create set ({result.cards.length} {result.cards.length === 1 ? "card" : "cards"})
              <ArrowRight data-icon="inline-end" />
            </Button>
            <AnimatePresence>
              {result.skipped.length > 0 && text.trim() && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-1.5 text-xs font-medium text-destructive"
                >
                  <TriangleAlert className="size-3.5" />
                  {result.skipped.length} line{result.skipped.length > 1 ? "s" : ""} skipped
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Right: live preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-semibold">Live preview</label>
            {result.separator && result.cards.length > 0 && (
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="size-3" />
                {result.separator === "\t"
                  ? "tab detected"
                  : `"${result.separator.trim() || result.separator}" detected`}
              </Badge>
            )}
          </div>

          <div className="no-scrollbar max-h-[560px] space-y-2.5 overflow-y-auto rounded-2xl border border-border bg-secondary/40 p-4">
            {result.cards.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Wand2 className="size-5" />
                </div>
                <p className="max-w-56 text-sm text-muted-foreground">
                  Your cards will appear here as you type
                </p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {result.cards.map((card, i) => (
                  <motion.div
                    key={`${card.term}-${i}`}
                    layout
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2, delay: Math.min(i * 0.03, 0.3) }}
                    className="flex overflow-hidden rounded-xl border border-border bg-card shadow-sm"
                  >
                    <div className="flex w-2/5 items-center border-r border-border bg-primary/5 px-4 py-3">
                      <span className="text-sm font-bold break-words">{card.term}</span>
                    </div>
                    <div className="flex flex-1 items-center px-4 py-3">
                      <span className="text-sm break-words text-muted-foreground">
                        {card.definition}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.div>
      </div>
    </main>
  );
}
