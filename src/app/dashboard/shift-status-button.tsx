"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

type ShiftStatusButtonProps = {
    signupId: string;
    initialStatus: string;
};

export function ShiftStatusButton({
    signupId,
    initialStatus,
}: ShiftStatusButtonProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] = useState(initialStatus);
    const [error, setError] = useState<string | null>(null);

    const isCancelled = status === "cancelled";

    async function handleToggle() {
        setError(null);
        const nextStatus = isCancelled ? "registered" : "cancelled";
        const supabase = createClient();

        const { error: updateErr } = await supabase
            .from("signups")
            .update({ status: nextStatus })
            .eq("id", signupId);

        if (updateErr) {
            setError(updateErr.message);
            return;
        }

        setStatus(nextStatus);
        startTransition(() => {
            router.refresh();
        });
    }

    return (
        <div className="flex flex-col items-start gap-1 sm:items-end">
            <Button
                type="button"
                variant={isCancelled ? "default" : "outline"}
                size="sm"
                disabled={isPending}
                onClick={handleToggle}
                className="w-fit shrink-0 text-xs"
            >
                {isPending && (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>{isCancelled ? "Re-join shift" : "Cancel shift"}</span>
            </Button>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}