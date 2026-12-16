"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function CheckinButton({ eventId, code }: { eventId: string; code: string }) {
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function handleClick() {
        setBusy(true);
        setError(null);
        setMessage(null);
        const supabase = createClient();
        const { data, error: rpcErr } = await supabase.rpc("record_attendance", {
            p_event_id: eventId,
            p_code: code,
        });
        setBusy(false);

        if (rpcErr) {
            setError(rpcErr.message);
            return;
        }
        setMessage(
            data === "checked_in"
                ? "You are checked in. Scan again when your shift ends to check out."
                : "You are checked out. Your host will confirm your hours."
        );
    }

    return (
        <div className="mt-8 space-y-3">
            <Button onClick={handleClick} disabled={busy || message !== null} className="gap-2">
                {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                <span>Confirm check-in or check-out</span>
            </Button>
            {message && (
                <p className="rounded-md border border-primary/25 bg-primary/10 p-3 text-sm text-foreground">
                    {message}
                </p>
            )}
            {error && (
                <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                    {error}
                </p>
            )}
        </div>
    );
}