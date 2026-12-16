"use client";
import { T } from "@/components/language-provider";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

type Shift = {
    role_name: string;
    slots_needed: string;
    shift_start: string;
    shift_end: string;
    reporting_point_note: string;
};

const emptyShift = (): Shift => ({
    role_name: "",
    slots_needed: "1",
    shift_start: "",
    shift_end: "",
    reporting_point_note: "",
});

const CATEGORIES = [
    "Cultural Festival",
    "Temple Festival",
    "Community Event",
    "Heritage Walk",
    "Cleanup Drive",
];

const inputClass =
    "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground";
const labelClass = "mb-1 block text-sm font-medium text-foreground";

export function NewEventForm({ hostId }: { hostId: string }) {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [title, setTitle] = useState("");
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [description, setDescription] = useState("");
    const [culturalNote, setCulturalNote] = useState("");
    const [startAt, setStartAt] = useState("");
    const [endAt, setEndAt] = useState("");
    const [venue, setVenue] = useState("");
    const [landmark, setLandmark] = useState("");
    const [lat, setLat] = useState("");
    const [lng, setLng] = useState("");
    const [sourceUrl, setSourceUrl] = useState("");
    const [shifts, setShifts] = useState<Shift[]>([emptyShift()]);

    function updateShift(i: number, patch: Partial<Shift>) {
        setShifts((prev) =>
            prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s))
        );
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (saving) return;
        setError(null);

        if (
            !title.trim() ||
            !description.trim() ||
            !venue.trim() ||
            !startAt ||
            !endAt
        ) {
            setError("Please fill the title, description, venue and event dates.");
            return;
        }

        const eventStart = new Date(startAt);
        const eventEnd = new Date(endAt);
        if (Number.isNaN(eventStart.getTime()) || Number.isNaN(eventEnd.getTime())) {
            setError("Please enter valid start and end dates.");
            return;
        }
        if (eventEnd <= eventStart) {
            setError("The event end must be after its start.");
            return;
        }

        const filledShifts = shifts.filter((s) => s.role_name.trim());
        for (const s of filledShifts) {
            if (!s.shift_start || !s.shift_end) {
                setError(`Please set start and end times for "${s.role_name}".`);
                return;
            }
            const sStart = new Date(s.shift_start);
            const sEnd = new Date(s.shift_end);
            if (Number.isNaN(sStart.getTime()) || Number.isNaN(sEnd.getTime())) {
                setError(`Please enter valid shift times for "${s.role_name}".`);
                return;
            }
            if (sEnd <= sStart) {
                setError(`The shift "${s.role_name}" must end after it starts.`);
                return;
            }
            if (!(Number(s.slots_needed) >= 1)) {
                setError(`The shift "${s.role_name}" needs at least 1 slot.`);
                return;
            }
        }

        setSaving(true);
        let createdEventId: string | null = null;

        try {
            const supabase = createClient();

            const { data: ev, error: evErr } = await supabase
                .from("events")
                .insert({
                    host_id: hostId,
                    title: title.trim(),
                    description: description.trim(),
                    cultural_note: culturalNote.trim() || null,
                    category,
                    start_at: eventStart.toISOString(),
                    end_at: eventEnd.toISOString(),
                    venue_name: venue.trim(),
                    landmark_note: landmark.trim() || null,
                    lat: lat ? Number(lat) : null,
                    lng: lng ? Number(lng) : null,
                    source_url: sourceUrl.trim() || null,
                })
                .select("id")
                .single();

            if (evErr || !ev) {
                setError(evErr?.message ?? "Could not create the event.");
                return;
            }

            createdEventId = ev.id;

            if (filledShifts.length > 0) {
                const { error: roleErr } = await supabase.from("event_roles").insert(
                    filledShifts.map((s) => ({
                        event_id: ev.id,
                        role_name: s.role_name.trim(),
                        slots_needed: Number(s.slots_needed),
                        shift_start: new Date(s.shift_start).toISOString(),
                        shift_end: new Date(s.shift_end).toISOString(),
                        reporting_point_note: s.reporting_point_note.trim() || null,
                    }))
                );

                if (roleErr) {
                    setError(
                        `The event was created, but the shifts were not saved: ${roleErr.message}`
                    );
                    return;
                }
            }

            router.push(`/explore/${ev.id}`);
            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong while saving."
            );
        } finally {
            if (!createdEventId) {
                setSaving(false);
            }
        }
    }

    return (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                <h2 className="font-heading text-lg font-semibold"><T>Event details</T></h2>

                <div>
                    <label className={labelClass}><T>Title</T></label>
                    <input
                        className={inputClass}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="DEMO: Test Community Cleanup"
                    />
                </div>

                <div>
                    <label className={labelClass}><T>Category</T></label>
                    <select
                        className={inputClass}
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className={labelClass}><T>Description</T></label>
                    <textarea
                        className={inputClass}
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                <div>
                    <label className={labelClass}><T>Cultural note (optional)</T></label>
                    <textarea
                        className={inputClass}
                        rows={2}
                        value={culturalNote}
                        onChange={(e) => setCulturalNote(e.target.value)}
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelClass}><T>Starts</T></label>
                        <input
                            type="datetime-local"
                            className={inputClass}
                            value={startAt}
                            onChange={(e) => setStartAt(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className={labelClass}><T>Ends</T></label>
                        <input
                            type="datetime-local"
                            className={inputClass}
                            value={endAt}
                            onChange={(e) => setEndAt(e.target.value)}
                        />
                    </div>
                </div>

                <div>
                    <label className={labelClass}><T>Venue</T></label>
                    <input
                        className={inputClass}
                        value={venue}
                        onChange={(e) => setVenue(e.target.value)}
                    />
                </div>

                <div>
                    <label className={labelClass}><T>Landmark note (optional)</T></label>
                    <input
                        className={inputClass}
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Near the main gate"
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className={labelClass}><T>Latitude (optional)</T></label>
                        <input
                            className={inputClass}
                            inputMode="decimal"
                            value={lat}
                            onChange={(e) => setLat(e.target.value)}
                            placeholder="12.9716"
                        />
                    </div>
                    <div>
                        <label className={labelClass}><T>Longitude (optional)</T></label>
                        <input
                            className={inputClass}
                            inputMode="decimal"
                            value={lng}
                            onChange={(e) => setLng(e.target.value)}
                            placeholder="77.5946"
                        />
                    </div>
                </div>

                <div>
                    <label className={labelClass}><T>Source or proof link (optional)</T></label>
                    <input
                        className={inputClass}
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                        placeholder="https://..."
                    />
                </div>
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                <h2 className="font-heading text-lg font-semibold"><T>Volunteer shifts</T></h2>
                <p className="text-sm text-muted-foreground">
                    Leave the role name empty to skip a shift. Times are in your local time
                    (IST).
                </p>

                {shifts.map((s, i) => (
                    <div
                        key={i}
                        className="space-y-3 rounded-lg border border-border bg-background p-4"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium"><T>Shift</T> {i + 1}</p>
                            {shifts.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShifts((prev) => prev.filter((_, idx) => idx !== i))
                                    }
                                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                                >
                                    <Trash2 className="size-3.5" aria-hidden="true" />
                                    Remove
                                </button>
                            )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                                <label className={labelClass}><T>Role name</T></label>
                                <input
                                    className={inputClass}
                                    value={s.role_name}
                                    onChange={(e) =>
                                        updateShift(i, { role_name: e.target.value })
                                    }
                                />
                            </div>
                            <div>
                                <label className={labelClass}><T>Slots</T></label>
                                <input
                                    type="number"
                                    min={1}
                                    className={inputClass}
                                    value={s.slots_needed}
                                    onChange={(e) =>
                                        updateShift(i, { slots_needed: e.target.value })
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label className={labelClass}><T>Shift starts</T></label>
                                <input
                                    type="datetime-local"
                                    className={inputClass}
                                    value={s.shift_start}
                                    onChange={(e) =>
                                        updateShift(i, { shift_start: e.target.value })
                                    }
                                />
                            </div>
                            <div>
                                <label className={labelClass}><T>Shift ends</T></label>
                                <input
                                    type="datetime-local"
                                    className={inputClass}
                                    value={s.shift_end}
                                    onChange={(e) =>
                                        updateShift(i, { shift_end: e.target.value })
                                    }
                                />
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}><T>Reporting point (optional)</T></label>
                            <input
                                className={inputClass}
                                value={s.reporting_point_note}
                                onChange={(e) =>
                                    updateShift(i, { reporting_point_note: e.target.value })
                                }
                                placeholder="Where volunteers should check in"
                            />
                        </div>
                    </div>
                ))}

                <button
                    type="button"
                    onClick={() => setShifts((prev) => [...prev, emptyShift()])}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Add another shift
                </button>
            </section>

            {error && (
                <p className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                    {error}
                </p>
            )}

            <Button type="submit" disabled={saving} className="gap-2">
                {saving && (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>{saving ? "Saving..." : "Create event"}</span>
            </Button>
        </form>
    );
}