const LEVELS: Record<string, { label: string; hint: string; cls: string }> = {
    unverified: {
        label: "Unverified",
        hint: "Submitted by a host we have not checked yet.",
        cls: "bg-stone-100 text-stone-700 border-stone-300",
    },
    source_linked: {
        label: "Source linked",
        hint: "Listed from a public source. Not confirmed by the organizer.",
        cls: "bg-amber-50 text-amber-800 border-amber-300",
    },
    verified_host: {
        label: "Verified host",
        hint: "The organizer's identity has been checked by LocalLink.",
        cls: "bg-emerald-50 text-emerald-800 border-emerald-300",
    },
    community_confirmed: {
        label: "Community confirmed",
        hint: "Attendees have confirmed this event took place.",
        cls: "bg-[#7A1F2B]/10 text-[#7A1F2B] border-[#7A1F2B]/30",
    },
};

export function TrustBadge({ level }: { level: string }) {
    const l = LEVELS[level] ?? LEVELS.unverified;
    return (
        <span
            title={l.hint}
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${l.cls}`}
        >
            {l.label}
        </span>
    );
}