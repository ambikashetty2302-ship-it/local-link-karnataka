"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

type SignupApprovalButtonsProps = {
    signupId: string;
    currentStatus: string;
};

export function SignupApprovalButtons({
    signupId,
    currentStatus,
}: SignupApprovalButtonsProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [status, setStatus] = useState(currentStatus);
    const [error, setError] = useState<string | null>(null);

    async function updateStatus(nextStatus: "confirmed" | "cancelled") {
        setError(null);
        const supabase = createClient();
        const { error: err } = await supabase
            .from("signups")
            .update({ status: nextStatus })
            .eq("id", signupId);

        if (err) {
            setError(err.message);
            return;
        }

        setStatus(nextStatus);
        startTransition(() => {
            router.refresh();
        });
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {status !== "confirmed" && (
                <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => updateStatus("confirmed")}
                    className="h-8 gap-1 px-2.5 text-xs"
                >
                    {isPending ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                        <Check className="size-3.5" aria-hidden="true" />
                    )}
                    <span>Approve</span>
                </Button>
            )}

            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => updateStatus("cancelled")}
                className="h-8 gap-1 px-2.5 text-xs"
            >
                <X className="size-3.5" aria-hidden="true" />
                <span>{status === "confirmed" ? "Revoke" : "Decline"}</span>
            </Button>

            {error && <p className="w-full text-xs text-destructive">{error}</p>}
        </div>
    );
}