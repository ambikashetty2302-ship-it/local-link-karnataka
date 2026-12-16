import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CheckinButton } from "./checkin-button";

type PageProps = {
    searchParams: Promise<{ e?: string; c?: string }>;
};

async function CheckinContent({ searchParams }: PageProps) {
    await connection();
    const { e, c } = await searchParams;

    if (!e || !c) {
        return (
            <main className="mx-auto min-h-screen max-w-md px-4 py-10 text-center">
                <p className="text-sm text-muted-foreground">
                    This check-in link is incomplete. Please scan the host&apos;s QR code
                    again.
                </p>
            </main>
        );
    }

    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        const back = `/checkin?e=${e}&c=${encodeURIComponent(c)}`;
        redirect(`/login?next=${encodeURIComponent(back)}`);
    }

    const { data: event } = await supabase
        .from("events")
        .select("id, title, venue_name")
        .eq("id", e)
        .maybeSingle();

    return (
        <main className="mx-auto min-h-screen max-w-md px-4 py-10 text-center">
            <h1 className="font-heading text-2xl font-semibold text-foreground">
                Volunteer check-in
            </h1>
            <p className="mt-2 text-base font-medium text-foreground">
                {event?.title ?? "Event"}
            </p>
            {event?.venue_name && (
                <p className="text-sm text-muted-foreground">{event.venue_name}</p>
            )}
            <CheckinButton eventId={e} code={c} />
            <Link
                href="/dashboard"
                className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
                Go to my dashboard
            </Link>
        </main>
    );
}

export default function CheckinPage({ searchParams }: PageProps) {
    return (
        <Suspense
            fallback={
                <main className="mx-auto min-h-screen max-w-md px-4 py-10">
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </main>
            }
        >
            <CheckinContent searchParams={searchParams} />
        </Suspense>
    );
}