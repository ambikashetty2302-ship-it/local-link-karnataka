import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { NewEventForm } from "./new-event-form";

async function NewEventContent() {
    await connection();
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=/host/events/new");

    const { data: host } = await supabase
        .from("hosts")
        .select("id, org_name, verified")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();
    if (!host) redirect("/host/setup");

    return (
        <main className="mx-auto min-h-screen max-w-3xl px-4 py-10 sm:px-6">
            <Link
                href="/host/events"
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
                Back to my events
            </Link>

            <div className="mt-4">
                <h1 className="font-heading text-3xl font-semibold text-foreground">
                    Create an event
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {host.org_name}
                    {host.verified ? " (verified host)" : " (pending verification)"}
                </p>
            </div>

            <NewEventForm hostId={host.id} />
        </main>
    );
}

export default function NewEventPage() {
    return (
        <Suspense
            fallback={
                <main className="mx-auto min-h-screen max-w-3xl px-4 py-10">
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </main>
            }
        >
            <NewEventContent />
        </Suspense>
    );
}