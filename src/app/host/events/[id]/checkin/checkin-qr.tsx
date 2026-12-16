"use client";
import { T } from "@/components/language-provider";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";

export function CheckinQr({ eventId }: { eventId: string }) {
    const [url, setUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function refresh() {
            const supabase = createClient();
            const { data, error: rpcErr } = await supabase.rpc("get_checkin_code", {
                p_event_id: eventId,
            });
            if (cancelled) return;
            if (rpcErr || !data) {
                setError(rpcErr?.message ?? "Could not create the code.");
                return;
            }
            setError(null);
            setUrl(
                `${window.location.origin}/checkin?e=${eventId}&c=${encodeURIComponent(
                    data as string
                )}`
            );
        }

        refresh();
        const timer = setInterval(refresh, 30000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [eventId]);

    if (error) {
        return (
            <p className="mt-8 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                {error}
            </p>
        );
    }

    if (!url) {
        return <p className="mt-8 text-sm text-muted-foreground"><T>Creating code...</T></p>;
    }

    return (
        <div className="mt-8 flex flex-col items-center gap-4">
            <div className="rounded-xl border border-border bg-white p-4">
                <QRCodeSVG value={url} size={240} />
            </div>
            <p className="text-xs text-muted-foreground">
                This code refreshes automatically every 30 seconds.
            </p>
            <a
                href={url}
                className="break-all text-xs text-primary underline-offset-4 hover:underline"
            >
                Test link (for checking without a phone)
            </a>
        </div>
    );
}