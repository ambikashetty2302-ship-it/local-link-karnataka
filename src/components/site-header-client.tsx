"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Landmark,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { T, useLanguage } from "@/components/language-provider";
import { Button, buttonVariants } from "@/components/ui/button";

export interface NavbarUser {
  id: string;
  name: string;
}

interface SiteHeaderClientProps {
  user: NavbarUser | null;
}

const NAV_LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/host/events", label: "For Hosts" },
] as const;

export function SiteHeaderClient({ user }: SiteHeaderClientProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { language, toggleLanguage } = useLanguage();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <Landmark className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate font-heading text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            LocalLink Karnataka
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <T>{item.label}</T>
            </Link>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={toggleLanguage}
            aria-label="Toggle language placeholder"
            title="Language switcher placeholder"
            className="h-9 gap-1.5 rounded-lg border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary"
          >
            <Languages className="size-3.5 text-primary" aria-hidden="true" />
            <span suppressHydrationWarning>{language === "en" ? "EN / ಕನ್ನಡ" : "ಕನ್ನಡ / EN"}</span>
          </Button>

          {user ? (
            <div ref={dropdownRef} className="relative">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="h-9 max-w-[13rem] gap-2 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <User className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{user.name}</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 shrink-0 text-muted-foreground transition-transform",
                    dropdownOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </Button>

              {dropdownOpen && (
                <div
                  role="menu"
                  aria-label="User menu"
                  className="absolute right-0 mt-2 w-48 rounded-lg border border-border bg-card p-1.5 shadow-soft"
                >
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setDropdownOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                  >
                    <LayoutDashboard
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span><T>My dashboard</T></span>
                  </Link>

                  <form action="/auth/signout" method="post">
                    <button
                      type="submit"
                      role="menuitem"
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      <span><T>Sign out</T></span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default", size: "default" }),
                "h-9 rounded-lg px-4 text-sm font-medium shadow-xs"
              )}
            >
              Login
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="size-10 rounded-lg text-foreground md:hidden"
        >
          {mobileMenuOpen ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </Button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-border bg-card px-4 py-4 shadow-soft md:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-1.5"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-foreground transition-colors hover:bg-secondary"
              >
                <T>{item.label}</T>
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={toggleLanguage}
              aria-label="Toggle language placeholder"
              className="h-11 w-full justify-center gap-2 rounded-lg border-border bg-background text-sm font-medium text-foreground"
            >
              <Languages className="size-4 text-primary" aria-hidden="true" />
              <span>
                {language === "en" ? "Language: English (ಕನ್ನಡ)" : "ಭಾಷೆ: ಕನ್ನಡ (EN)"}
              </span>
            </Button>

            {user ? (
              <div className="space-y-2 rounded-lg border border-border bg-background p-3">
                <div className="flex items-center gap-2 px-1 text-sm font-medium text-foreground">
                  <User className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{user.name}</span>
                </div>

                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-10 w-full justify-start gap-2 rounded-lg text-sm font-medium"
                  )}
                >
                  <LayoutDashboard className="size-4 text-primary" aria-hidden="true" />
                  <span><T>My dashboard</T></span>
                </Link>

                <form action="/auth/signout" method="post">
                  <Button
                    type="submit"
                    variant="destructive"
                    size="lg"
                    className="h-10 w-full justify-start gap-2 rounded-lg text-sm font-medium"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span><T>Sign out</T></span>
                  </Button>
                </form>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-11 w-full rounded-lg text-sm font-medium"
                )}
              >
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

