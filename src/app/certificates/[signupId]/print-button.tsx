"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
    >
      <Printer className="size-4" aria-hidden="true" />
      <span>Print / Save as PDF</span>
    </Button>
  );
}
