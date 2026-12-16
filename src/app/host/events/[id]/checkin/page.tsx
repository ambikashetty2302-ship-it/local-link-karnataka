import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CheckinQr } from "./checkin-qr";

type PageProps = {
    params: Promise<{ id: string }>;
};

async function CheckinScreen({ params }: PageProps) {
    await connection();
    const { id } = await params;
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect(`/login?next=/host/events/${id}/checkin`);

    const { data: host } = await supabase
        .from("hosts")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();
    if (!host) redirect("/host/setup");

    const { data: event } = await supabase
        .from("events")
        .select("id, title, host_id")
        .eq("id", id)
        .maybeSingle();
    if (!event || event.host_id !== host.id) notFound();

    return (
        <main className="mx-auto min-h-screen max-w-md px-4 py-10 text-center">
            <Link
                href={`/host/events/${id}`}
                className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
                Back to volunteers
            </Link>
            <h1 className="mt-4 font-heading text-2xl font-semibold text-foreground">
                {event.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
                Volunteers scan this code when they arrive and again when they finish.
                Keep this screen open at the venue.
            </p>
            <CheckinQr eventId={event.id} />
        </main>
    );
}

export default function CheckinPage({ params }: PageProps) {
    return (
        <Suspense
            fallback={
                <main className="mx-auto min-h-screen max-w-md px-4 py-10">
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </main>
            }
        >
            <CheckinScreen params={params} />
        </Suspense>
    );
}