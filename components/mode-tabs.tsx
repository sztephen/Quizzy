import Link from "next/link";
import { Brain, ChevronLeft, Layers, Puzzle } from "lucide-react";
import { cn } from "@/lib/utils";

const MODES = [
  { key: "flashcards", label: "Flashcards", href: "/", icon: Layers },
  { key: "quiz", label: "Quiz", href: "/quiz", icon: Brain },
  { key: "match", label: "Match", href: "/match", icon: Puzzle },
] as const;

export type StudyMode = (typeof MODES)[number]["key"];

/** Set title (links to the set page) plus the Flashcards / Quiz / Match picker. */
export function StudyHeader({
  setId,
  title,
  active,
}: {
  setId: string;
  title: string;
  active: StudyMode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <Link
        href={`/set?id=${setId}`}
        title="View all cards in this set"
        className="group flex min-w-0 items-center gap-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
        <span className="truncate">{title}</span>
      </Link>

      <nav className="flex rounded-full bg-muted p-1">
        {MODES.map((m) => (
          <Link
            key={m.key}
            href={`${m.href}?id=${setId}`}
            aria-current={m.key === active ? "page" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground",
              m.key === active && "bg-background text-foreground shadow-sm"
            )}
          >
            <m.icon className="size-3.5" />
            {m.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
