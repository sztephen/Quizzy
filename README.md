# ⚡ Quizzy

**Paste text. Get flashcards. Actually learn.**

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![No backend](https://img.shields.io/badge/backend-none-brightgreen)

Quizzy is a free, open-source flashcard app in the spirit of Quizlet, minus the ads, paywalls, and accounts. Paste a vocab list and study it with flip cards, customizable quizzes, and a match game.

Everything runs in your browser. Your sets are stored in `localStorage` and never leave your device.

## Contents

- [How it works](#how-it-works)
- [Features](#features)
- [The format](#the-format)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Getting started](#getting-started)
- [Project layout](#project-layout)
- [Privacy](#privacy)
- [Contributing](#contributing)
- [License](#license)

## How it works

1. **Create a set.** Click **Create set**, give it a title, and paste your terms, one card per line.
2. **Study.** Quizzy opens straight into flashcards for your most recent set.
3. **Switch modes.** Use the **Flashcards / Quiz / Match** tabs at the top of any study screen. Click the set title to see every card in the set.
4. **Come back later.** **My sets** lists everything saved on this device.

## Features

- **Paste-to-import**: one line per card, `term - definition`. Tabs, commas, colons, and `::` are auto-detected. A live preview shows your cards as you type.
- **Flashcards**: 3D flip animation, mark each card ✓ (know it) or ✗ (still learning), then review only the ones you missed, round after round, until they stick.
- **Sections**: split a big set into bite-size chunks (for example, 20 words into 4 sections of 5). Keep the original order, shuffle before splitting, or hand-pick the cards to study. Master a section with a perfect pass and move to the next.
- **Quiz**: choose the question types (multiple choice, written, true/false), the quiz length, and whether you answer with the term or the definition. Retake only the questions you missed.
- **Match**: race the clock pairing terms with definitions. Wrong pairs cost +1s. Your best time is saved per set.
- **AI formatting prompt**: messy notes? Copy the built-in prompt into ChatGPT or Claude and get back perfectly formatted lines.
- **No backend**: 100% client-side. Deploy it anywhere that serves static files.

## The format

One card per line, with the term and definition separated by a dash (or a tab, comma, colon, or `::`):

```
ephemeral - lasting for a very short time
ubiquitous - present or found everywhere
pragmatic - dealing with things sensibly and realistically
```

## Keyboard shortcuts

In flashcards:

| Key | Action |
| --- | --- |
| `Space` / `Enter` | Flip the card |
| `←` / `→` | Previous / next card |
| `1` or `X` | Still learning |
| `2` or `K` | Know it |
| `R` | Restart |

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/sztephen/Quizzy.git
cd Quizzy
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To make a production build:

```bash
npm run build
npm start
```

## Project layout

```
app/            one route per screen: / (flashcards), /quiz, /match, /create, /set, /sets
components/     the flashcards screen, mode tabs, navbar, and shadcn/ui primitives (ui/)
lib/parser.ts   turns pasted text into cards
lib/storage.ts  reads and writes sets in localStorage
```

Built with [Next.js](https://nextjs.org) (App Router), [Tailwind CSS v4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on Base UI primitives, [Motion](https://motion.dev) for animation, and [Lucide](https://lucide.dev) icons.

## Privacy

Quizzy has no server, no accounts, and no analytics. Sets and best times live in your browser's `localStorage`, so they stay on the device and browser you created them in. Clearing your browser's site data deletes them.

## Contributing

Issues and pull requests are welcome. It's a small codebase: run `npm run build` before opening a PR to make sure it compiles and type-checks.

## License

[MIT](./LICENSE)
