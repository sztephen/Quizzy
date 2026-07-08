# ⚡ Quizzy

**Paste text. Get flashcards. Actually learn.**

Quizzy is a free, open-source flashcard app in the spirit of Quizlet — minus the ads, paywalls, and accounts. Paste a vocab list, and study it with flip cards, customizable quizzes, and a match game. Everything runs entirely in your browser; your sets are stored in localStorage and never leave your device.

## Features

- **Paste-to-import** — one line per card, `term - definition`. Tabs, commas, colons, and `::` are auto-detected. A live preview shows your cards as you type.
- **Flashcards** — 3D flip animation, ⬅️ ➡️ navigation, mark each card ✓ (know it) or ✗ (still learning), then review just the ones you missed — round after round until they stick.
- **Sections** — split a big set into bite-size chunks (e.g. 20 words → 4 sections of 5). Keep the original order, shuffle before splitting, or hand-pick the cards to study. Master a section (perfect pass) and move to the next; jump between sections anytime.
- **Quiz** — customize question types (multiple choice, written, true/false), quiz length, and whether you answer with the term or the definition. Retake just the questions you missed.
- **Match** — race the clock pairing terms with definitions. Wrong pairs cost +1s. Best time is saved per set.
- **AI formatting prompt** — messy notes? Copy the built-in prompt into ChatGPT/Claude and get back perfectly formatted lines.
- **Keyboard-first** — space to flip, arrows to navigate, `1`/`2` to grade.
- **No backend** — 100% client-side. Deploy it anywhere static.

## The format

One card per line, term and definition separated by a dash (or tab / comma / colon / `::`):

```
ephemeral - lasting for a very short time
ubiquitous - present or found everywhere
pragmatic - dealing with things sensibly and realistically
```

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Tech stack

- [Next.js](https://nextjs.org) (App Router)
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com) (Base UI primitives)
- [Motion](https://motion.dev) for animations
- [Lucide](https://lucide.dev) icons
- Space Grotesk via `next/font`

## Contributing

PRs welcome! It's a small codebase — `lib/parser.ts` handles text → cards, `lib/storage.ts` wraps localStorage, and each study mode lives in its own route under `app/`.

## License

[MIT](./LICENSE)
