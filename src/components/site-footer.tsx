import Link from "next/link";
import { Landmark } from "lucide-react";

const FOOTER_LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/hosts", label: "For Hosts" },
  { href: "/verify", label: "Verify Certificate" },
  { href: "/login", label: "Login" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-foreground">
            <Landmark className="size-4 text-primary" aria-hidden="true" />
            <span className="font-heading text-base font-semibold">
              LocalLink Karnataka
            </span>
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            Connecting community volunteers with cultural festivals and civic
            gatherings across Karnataka.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
        >
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© 2026 LocalLink Karnataka</p>
          <p className="font-kannada">ಕರ್ನಾಟಕದ ಸಾಂಸ್ಕೃತಿಕ ಉತ್ಸವಗಳು ಮತ್ತು ಸ್ವಯಂಸೇವಕರು</p>
        </div>
      </div>
    </footer>
  );
}
