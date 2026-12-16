import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { TrustBadge } from "@/components/trust-badge";
import { T } from "@/components/language-provider";

export const instant = false;

function formatDate(start: string | null, approximate: boolean) {
    if (!start) return "Date to be announced";
    const d = new Date(start);
    if (approximate) {
        return (
            "Around " +
            d.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
                timeZone: "Asia/Kolkata",
            })
        );
    }
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
    });
}

export default async function ExplorePage({
    searchParams,
}: {
    searchParams: Promise<{ q?: string; category?: string }>;
}) {
    await connection();
    const { q = "", category = "" } = await searchParams;
    const supabase = await createClient();

    const { data: all } = await supabase
        .from("events")
        .select("category")
        .eq("status", "published");
    const categories = Array.from(
        new Set((all ?? []).map((e) => e.category).filter(Boolean))
    ) as string[];

    let query = supabase
        .from("events")
        .select(
            "id, title, description, category, start_at, end_at, date_is_approximate, venue_name, trust_level"
        )
        .eq("status", "published")
        .order("start_at", { ascending: true, nullsFirst: false });

    if (category) query = query.eq("category", category);
    if (q) {
        const safe = q.replace(/[%,()]/g, " ");
        query = query.or(
            `title.ilike.%${safe}%,venue_name.ilike.%${safe}%,description.ilike.%${safe}%`
        );
    }

    const { data: rawEvents, error } = await query;

    const now = Date.now();
    const isEnded = (e: { start_at: string | null; end_at: string | null }) => {
        const last = e.end_at ?? e.start_at;
        return last ? new Date(last).getTime() < now : false;
    };
    // Upcoming and undated events first, ended ones last.
    const events = [...(rawEvents ?? [])].sort(
        (a, b) => Number(isEnded(a)) - Number(isEnded(b))
    );

    return (
        <main className="mx-auto max-w-6xl px-4 py-8 bg-[#FAF7F2] min-h-screen">
            <h1 className="font-serif text-3xl text-[#7A1F2B]"><T>Explore festivals</T></h1>
            <p className="mt-1 text-stone-600">
                Real festivals and community events across Karnataka. Each listing shows
                how well it has been verified.
            </p>

            <form className="mt-6 flex flex-col gap-3 sm:flex-row" method="get">
                <input
                    name="q"
                    defaultValue={q}
                    placeholder="Search by name, place or tradition"
                    className="flex-1 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
                />
                <select
                    name="category"
                    defaultValue={category}
                    className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                    <option value=""><T>All categories</T></option>
                    {categories.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
                <button
                    type="submit"
                    className="rounded-md bg-[#7A1F2B] px-4 py-2 text-sm font-medium text-white"
                >
                    Search
                </button>
            </form>

            {error && (
                <p className="mt-6 text-sm text-red-700">
                    Could not load events: {error.message}
                </p>
            )}

            <p className="mt-6 text-sm text-stone-500">
                {events.length} <T>events found</T>
            </p>

            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((e) => (
                    <Link
                        key={e.id}
                        href={`/explore/${e.id}`}
                        className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <TrustBadge level={e.trust_level} />
                            {e.category && (
                                <span className="text-xs text-stone-500">{e.category}</span>
                            )}
                        </div>
                        <h2 className="mt-3 font-serif text-lg text-stone-900">
                            {e.title}
                        </h2>
                        <p className="mt-1 text-sm font-medium text-[#D99A1E]">
                            {formatDate(e.start_at, e.date_is_approximate)}
                            {isEnded(e) && (
                                <span className="ml-2 rounded bg-stone-200 px-1.5 py-0.5 text-xs font-medium text-stone-600">
                                    Ended
                                </span>
                            )}
                        </p>
                        {e.venue_name && (
                            <p className="mt-1 text-sm text-stone-600">{e.venue_name}</p>
                        )}
                        <p className="mt-2 line-clamp-3 text-sm text-stone-600">
                            {e.description}
                        </p>
                    </Link>
                ))}
            </div>
        </main>
    );
}