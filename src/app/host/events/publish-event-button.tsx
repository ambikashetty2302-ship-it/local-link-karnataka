"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function PublishEventButton({ eventId }: { eventId: string }) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    async function handlePublish() {
        setError(null);
        const supabase = createClient();
        const { error: err } = await supabase
            .from("events")
            .update({ status: "published" })
            .eq("id", eventId);

        if (err) {
            setError(err.message);
            return;
        }

        startTransition(() => {
            router.refresh();
        });
    }

    return (
        <div className="inline-flex flex-col items-end">
            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handlePublish}
                className="h-8 gap-1.5 px-3 text-xs"
            >
                {isPending ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                    <Globe className="size-3.5" aria-hidden="true" />
                )}
                <span>Publish</span>
            </Button>
            {error && <span className="mt-1 text-xs text-destructive">{error}</span>}
        </div>
    );
}