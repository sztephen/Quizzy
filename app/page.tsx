"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  Brain,
  Check,
  Layers,
  LayoutGrid,
  MousePointerClick,
  Sparkles,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GithubIcon } from "@/components/github-icon";
import { CopyButton } from "@/components/copy-button";
import { AI_PROMPT, DEMO_CARDS, FORMAT_EXAMPLE } from "@/lib/sample-content";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] as const },
};

function DemoCard() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const flip = setTimeout(() => setFlipped(true), 2200);
    const advance = setTimeout(() => {
      setFlipped(false);
      setTimeout(() => setIndex((i) => (i + 1) % DEMO_CARDS.length), 350);
    }, 4400);
    return () => {
      clearTimeout(flip);
      clearTimeout(advance);
    };
  }, [index]);

  const card = DEMO_CARDS[index];

  return (
    <div
      className="perspective-1200 mx-auto w-full max-w-sm cursor-pointer select-none"
      onClick={() => setFlipped((f) => !f)}
    >
      <motion.div
        className="preserve-3d relative h-56"
        animate={{ rotateX: flipped ? 180 : 0 }}
        transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}
      >
        <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 shadow-xl shadow-primary/10">
          <Badge variant="secondary">term</Badge>
          <AnimatePresence mode="wait">
            <motion.p
              key={card.term}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="text-3xl font-bold tracking-tight"
            >
              {card.term}
            </motion.p>
          </AnimatePresence>
          <p className="text-xs text-muted-foreground">click to flip</p>
        </div>
        <div className="backface-hidden absolute inset-0 flex rotate-x-180 flex-col items-center justify-center gap-3 rounded-2xl border border-primary/30 bg-primary p-8 text-primary-foreground shadow-xl shadow-primary/30">
          <Badge className="bg-primary-foreground/15 text-primary-foreground">definition</Badge>
          <p className="text-center text-lg font-medium text-balance">{card.definition}</p>
        </div>
      </motion.div>
    </div>
  );
}

function FloatingShapes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {[
        { x: "8%", y: "22%", delay: 0, icon: <Check className="size-5 text-success" /> },
        { x: "88%", y: "18%", delay: 1.2, icon: <X className="size-5 text-destructive" /> },
        { x: "12%", y: "68%", delay: 0.6, icon: <Sparkles className="size-5 text-primary" /> },
        { x: "85%", y: "62%", delay: 1.8, icon: <Zap className="size-5 text-primary" /> },
      ].map((s, i) => (
        <motion.div
          key={i}
          className="absolute flex size-11 items-center justify-center rounded-xl border border-border bg-card/80 shadow-lg shadow-primary/5 backdrop-blur"
          style={{ left: s.x, top: s.y }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1, y: [0, -14, 0] }}
          transition={{
            opacity: { delay: 0.8 + s.delay * 0.2, duration: 0.4 },
            scale: { delay: 0.8 + s.delay * 0.2, duration: 0.4 },
            y: { delay: s.delay, duration: 4.5, repeat: Infinity, ease: "easeInOut" },
          }}
        >
          {s.icon}
        </motion.div>
      ))}
    </div>
  );
}

const headline = ["Paste", "text.", "Get", "flashcards."];

export default function Home() {
  return (
    <main className="overflow-x-hidden">
      {/* Hero */}
      <section className="bg-hero-glow relative">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent)]" />
        <FloatingShapes />
        <div className="relative mx-auto max-w-6xl px-4 pt-36 pb-20 text-center sm:px-6 sm:pt-44">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Badge variant="secondary" className="mb-6 gap-1.5 px-3 py-1.5 text-xs font-semibold">
              <GithubIcon className="size-3.5" />
              Free & open source — no account needed
            </Badge>
          </motion.div>

          <h1 className="mx-auto max-w-3xl text-5xl font-bold tracking-tighter text-balance sm:text-7xl">
            {headline.map((word, i) => (
              <motion.span
                key={i}
                className={
                  word === "flashcards." ? "inline-block text-primary" : "inline-block"
                }
                initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.15 + i * 0.12, duration: 0.6, ease: "easeOut" }}
              >
                {word}
                {i < headline.length - 1 && <span>&nbsp;</span>}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="mx-auto mt-6 max-w-xl text-lg text-balance text-muted-foreground"
          >
            Drop in your vocab list and study it with flip cards, custom quizzes,
            and a match game. Everything runs in your browser.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.5 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Button
              size="lg"
              className="h-11 px-6 text-base shadow-xl shadow-primary/30"
              render={<Link href="/create" />}
            >
              Start learning
              <ArrowRight data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11 px-6 text-base"
              render={<Link href="/#format" />}
            >
              See the format
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.7, ease: "easeOut" }}
            className="mt-16"
          >
            <DemoCard />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <motion.div {...fadeUp} className="mb-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Three ways to make it stick
          </h2>
          <p className="mt-3 text-muted-foreground">
            The study modes you know, minus the ads and paywalls.
          </p>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-3">
          {[
            {
              icon: <Layers className="size-5" />,
              title: "Flashcards",
              desc: "Flip through your deck, mark each card with a ✓ or ✗, then re-study just the ones you missed.",
            },
            {
              icon: <Brain className="size-5" />,
              title: "Quiz",
              desc: "Multiple choice, written answers, true or false — pick the types, length, and which side you answer with.",
            },
            {
              icon: <LayoutGrid className="size-5" />,
              title: "Match",
              desc: "Race the clock pairing terms with definitions. Beat your best time on every set.",
            },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.12 }}
              whileHover={{ y: -6 }}
              className="group rounded-2xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-xl hover:shadow-primary/10"
            >
              <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                {f.icon}
              </div>
              <h3 className="text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Format */}
      <section id="format" className="border-y border-border bg-secondary/40 py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div {...fadeUp} className="mb-12 text-center">
            <Badge variant="secondary" className="mb-4 gap-1.5">
              <MousePointerClick className="size-3.5" />
              The format
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              One line, one card. That&apos;s it.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
              Write <span className="font-semibold text-foreground">term - definition</span> on
              each line. Tabs, commas, and colons work too — Quizzy auto-detects them.
            </p>
          </motion.div>

          <div className="grid gap-6 lg:grid-cols-2">
            <motion.div
              {...fadeUp}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-destructive/70" />
                  <span className="size-2.5 rounded-full bg-chart-4" />
                  <span className="size-2.5 rounded-full bg-success/70" />
                  <span className="ml-2 text-xs font-semibold text-muted-foreground">
                    example.txt
                  </span>
                </div>
                <CopyButton text={FORMAT_EXAMPLE} label="Copy example" />
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-sm leading-7 text-foreground/90">
                {FORMAT_EXAMPLE}
              </pre>
            </motion.div>

            <motion.div
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: 0.15 }}
              className="flex flex-col overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2 text-primary">
                  <Wand2 className="size-4" />
                  <span className="text-xs font-semibold">Let AI format it for you</span>
                </div>
                <CopyButton text={AI_PROMPT} label="Copy prompt" />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Have messy notes? Paste this prompt into ChatGPT, Claude, or any AI along
                  with your material — it will return perfectly formatted lines you can paste
                  straight into Quizzy.
                </p>
                <pre className="mt-4 flex-1 overflow-x-auto rounded-xl bg-secondary p-4 font-mono text-xs leading-6 whitespace-pre-wrap text-secondary-foreground">
                  {AI_PROMPT}
                </pre>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <motion.div
          {...fadeUp}
          className="bg-grid relative overflow-hidden rounded-3xl border border-primary/20 bg-primary px-6 py-16 text-center text-primary-foreground shadow-2xl shadow-primary/30"
        >
          <motion.div
            aria-hidden
            className="absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-primary-foreground/20 blur-3xl"
            animate={{ opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />
          <h2 className="relative text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Your next vocab test won&apos;t know what hit it.
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-primary-foreground/80">
            Paste your first list and be studying in under ten seconds.
          </p>
          <Button
            size="lg"
            variant="secondary"
            className="relative mt-8 h-11 bg-primary-foreground px-6 text-base text-primary hover:bg-primary-foreground/90"
            render={<Link href="/create" />}
          >
            Create your first set
            <ArrowRight data-icon="inline-end" />
          </Button>
        </motion.div>
      </section>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Zap className="size-3.5" strokeWidth={2.5} />
            </span>
            <span className="font-semibold text-foreground">quizzy</span>
            <span>— open source flashcards</span>
          </div>
          <a
            href="https://github.com/sztephen/quizzy"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <GithubIcon className="size-4" /> Star on GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}
