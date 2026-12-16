import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Calendar, MapPin, Plus, QrCode, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { T } from "@/components/language-provider";
import { PublishEventButton } from "./publish-event-button";

type EventRow = {
    id: string;
    title: string;
    status: string | null;
    venue_name: string | null;
    start_at: string | null;
};

async function HostEventsContent() {
    await connection();
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=/host/events");

    const { data: host } = await supabase
        .from("hosts")
        .select("id, org_name")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();

    if (!host) redirect("/host/setup");

    const { data: events, error: eventsError } = await supabase
        .from("events")
        .select("id, title, status, venue_name, start_at")
        .eq("host_id", host.id)
        .order("created_at", { ascending: false });

    const list = (events ?? []) as EventRow[];

    return (
        <main className="mx-auto min-h-screen max-w-3xl px-4 py-10 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        {host.org_name || "Host Dashboard"}
                    </p>
                    <h1 className="mt-1 font-heading text-3xl font-semibold text-foreground">
                        My Festivals
                    </h1>
                </div>
                <Link
                    href="/host/events/new"
                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    <span><T>Host a festival</T></span>
                </Link>
            </div>

            {eventsError && (
                <p className="mt-6 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900">
                    Could not load festivals: {eventsError.message}
                </p>
            )}

            {list.length === 0 ? (
                <div className="mt-6 rounded-xl border border-border bg-card p-6 text-center shadow-soft">
                    <p className="text-sm text-muted-foreground">
                        <T>You haven&apos;t created any festivals yet.</T>
                    </p>
                </div>
            ) : (
                <div className="mt-6 space-y-4">
                    {list.map((ev) => (
                        <section
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-soft"
                        >
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="font-semibold text-foreground">{ev.title}</h2>
                                    {ev.status && (
                                        <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">
                                            {ev.status}
                                        </span>
                                    )}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5">
                                        <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                                        <span>{ev.venue_name || "Location TBD"}</span>
                                    </span>
                                    {ev.start_at && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Calendar className="size-3.5 text-primary" aria-hidden="true" />
                                            <span>
                                                {new Date(ev.start_at).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "short",
                                                    year: "numeric",
                                                    timeZone: "Asia/Kolkata",
                                                })}
                                            </span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {ev.status !== "published" && (
                                    <PublishEventButton eventId={ev.id} />
                                )}
                                <Link
                                    href={`/host/events/${ev.id}`}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                                >
                                    <Users className="size-3.5" aria-hidden="true" />
                                    <span><T>Volunteers &amp; Roster</T></span>
                                </Link>
                                <Link
                                    href={`/host/events/${ev.id}/checkin`}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                                >
                                    <QrCode className="size-3.5" aria-hidden="true" />
                                    <span><T>Check-in QR</T></span>
                                </Link>
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </main>
    );
}

export default function HostEventsPage() {
    return (
        <Suspense
            fallback={
                <main className="mx-auto min-h-screen max-w-3xl px-4 py-10">
                    <p className="text-sm text-muted-foreground"><T>Loading festivals...</T></p>
                </main>
            }
        >
            <HostEventsContent />
        </Suspense>
    );
}