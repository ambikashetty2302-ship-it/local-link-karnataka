"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass, HandHeart, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function goToExplore(searchText: string) {
    const trimmed = searchText.trim();
    if (trimmed) {
      router.push(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/explore");
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    goToExplore(query);
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-36"
    >
      {/* Subtle warm editorial wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-accent/10 via-primary/[0.03] to-transparent"
      />

      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="mb-6 inline-block h-1 w-14 rounded-full bg-accent" />

        <h1
          id="hero-heading"
          className="font-heading text-4xl leading-[1.12] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
        >
          Serve Karnataka’s community festivals and local gatherings.
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Find verified cultural events near you, volunteer with local trusts and
          samithis, and build a record of your service.
        </p>

        <form onSubmit={handleSubmit} className="mt-9 w-full max-w-xl">
          <div className="relative flex items-center rounded-lg border border-border bg-card p-1.5 shadow-soft transition-shadow focus-within:border-primary/40 focus-within:ring-3 focus-within:ring-primary/15">
            <Search
              className="pointer-events-none absolute left-4 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search events, cities, or hosts"
              placeholder="Search events, towns, or hosts (e.g., Mysuru, Udupi)..."
              className="h-11 border-0 bg-transparent pr-3 pl-9 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 sm:text-base"
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button
              type="submit"
              size="lg"
              className="h-11 w-full gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90 sm:w-auto"
            >
              <Compass className="size-4" aria-hidden="true" />
              <span>Find events</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => router.push("/explore")}
              className="h-11 w-full gap-2 rounded-lg border-border bg-card px-6 text-sm font-medium text-foreground shadow-xs hover:border-accent/60 hover:bg-secondary sm:w-auto"
            >
              <HandHeart className="size-4 text-primary" aria-hidden="true" />
              <span>Volunteer with us</span>
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
