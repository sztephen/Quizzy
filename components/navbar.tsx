"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Zap } from "lucide-react";
import { GithubIcon } from "@/components/github-icon";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/sets", label: "My sets" },
  { href: "/#format", label: "Format" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-transform duration-300 group-hover:rotate-12">
            <Zap className="size-4.5" strokeWidth={2.5} />
          </span>
          <span className="text-lg font-bold tracking-tight">quizzy</span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "hidden rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:block",
                pathname === link.href && "text-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
          <a
            href="https://github.com/sztephen/quizzy"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="GitHub repository"
          >
            <GithubIcon className="size-4.5" />
          </a>
          <Button render={<Link href="/create" />} className="ml-1 shadow-lg shadow-primary/25">
            <Plus data-icon="inline-start" />
            Create set
          </Button>
        </div>
      </nav>
    </header>
  );
}
