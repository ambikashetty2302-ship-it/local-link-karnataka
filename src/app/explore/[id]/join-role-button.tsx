"use client";
import { T } from "@/components/language-provider";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, HandHeart, Loader2, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

type JoinRoleButtonProps = {
    roleId: string;
    eventId: string;
    isLoggedIn: boolean;
    initialSignupId: string | null;
    initialStatus: string | null;
    isFull: boolean;
    isPast: boolean;
};

export function JoinRoleButton({
    roleId,
    eventId,
    isLoggedIn,
    initialSignupId,
    initialStatus,
    isFull,
    isPast,
}: JoinRoleButtonProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [signupId, setSignupId] = useState<string | null>(initialSignupId);
    const [status, setStatus] = useState<string | null>(initialStatus);
    const [error, setError] = useState<string | null>(null);

    if (isPast) {
        return (
            <p className="mt-4 rounded-lg border border-border bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
                {signupId !== null && status !== "cancelled"
                    ? "You were registered for this shift"
                    : "This shift has ended"}
            </p>
        );
    }

    if (!isLoggedIn) {
        return (
            <Link
                href={`/login?next=/explore/${eventId}`}
                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
            >
                <LogIn className="size-3.5" aria-hidden="true" />
                <span><T>Sign in to volunteer</T></span>
            </Link>
        );
    }

    const isJoined = signupId !== null && status !== "cancelled";
    const isConfirmed = status === "confirmed" || status === "completed";

    async function handleJoin() {
        setError(null);
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            router.push(`/login?next=/explore/${eventId}`);
            return;
        }

        if (signupId && status === "cancelled") {
            const { error: updateErr } = await supabase
                .from("signups")
                .update({ status: "registered" })
                .eq("id", signupId);

            if (updateErr) {
                setError(updateErr.message);
                return;
            }
            setStatus("registered");
        } else {
            const { data, error: insertErr } = await supabase
                .from("signups")
                .insert({
                    user_id: user.id,
                    role_id: roleId,
                    status: "registered",
                })
                .select("id, status")
                .single();

            if (insertErr) {
                setError(insertErr.message);
                return;
            }
            setSignupId(data.id);
            setStatus(data.status);
        }

        startTransition(() => {
            router.refresh();
        });
    }

    async function handleCancel() {
        if (!signupId) return;
        setError(null);
        const supabase = createClient();

        const { error: cancelErr } = await supabase
            .from("signups")
            .update({ status: "cancelled" })
            .eq("id", signupId);

        if (cancelErr) {
            setError(cancelErr.message);
            return;
        }

        setStatus("cancelled");
        startTransition(() => {
            router.refresh();
        });
    }

    return (
        <div className="mt-4 space-y-2">
            {isJoined ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/10 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                        {isConfirmed ? (
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                        ) : (
                            <Clock className="size-4" aria-hidden="true" />
                        )}
                        <span>
                            {isConfirmed ? (
                                <T>Approved</T>
                            ) : (
                                <T>Pending approval</T>
                            )}
                        </span>
                    </span>
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={isPending}
                        className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                    >
                        Cancel
                    </button>
                </div>
            ) : (
                <Button
                    type="button"
                    onClick={handleJoin}
                    disabled={isPending || isFull}
                    className="h-9 w-full gap-2 rounded-lg bg-primary text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                    {isPending ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                        <HandHeart className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{isFull ? "Shift full" : "Apply to volunteer"}</span>
                </Button>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}