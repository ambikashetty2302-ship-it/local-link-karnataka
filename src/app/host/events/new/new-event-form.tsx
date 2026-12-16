"use client";
import { T } from "@/components/language-provider";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Phone, Plus, ShieldCheck, Trash2 } from "lucide-react";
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

const ALLOW_TEST_PHONES = process.env.NEXT_PUBLIC_ALLOW_TEST_PHONES === "true";
const BLOCKED_TEN_DIGIT_NUMBERS = new Set([
    "1234567890",
    "9876543210",
    "6789012345",
]);

function validateIndianMobile(raw: string): { phone: string | null; error: string | null } {
    const digits = raw.replace(/\D/g, "");
    let tenDigits: string | null = null;

    if (digits.length === 10) {
        tenDigits = digits;
    } else if (digits.length === 12 && digits.startsWith("91")) {
        tenDigits = digits.slice(2);
    }

    if (!tenDigits) {
        return {
            phone: null,
            error: "Enter a valid 10-digit Indian mobile number (e.g., 9876543210).",
        };
    }

    if (!/^[6-9]\d{9}$/.test(tenDigits)) {
        return {
            phone: null,
            error: "Indian mobile numbers must be 10 digits and start with 6, 7, 8, or 9.",
        };
    }

    const allSameDigit = /^(\d)\1{9}$/.test(tenDigits);
    const isBlockedPattern = allSameDigit || BLOCKED_TEN_DIGIT_NUMBERS.has(tenDigits);

    if (isBlockedPattern && !ALLOW_TEST_PHONES) {
        return {
            phone: null,
            error:
                "Enter a real-format Indian mobile number rather than a dummy or repeated test number.",
        };
    }

    return { phone: `+91${tenDigits}`, error: null };
}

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

    const [contactPhoneInput, setContactPhoneInput] = useState("");
    const [verifiedContactPhone, setVerifiedContactPhone] = useState<string | null>(null);
    const [otpSent, setOtpSent] = useState(false);
    const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
    const [otpInput, setOtpInput] = useState("");
    const [phoneVerified, setPhoneVerified] = useState(false);
    const [phoneNotice, setPhoneNotice] = useState<string | null>(null);
    const [phoneError, setPhoneError] = useState<string | null>(null);

    const [shifts, setShifts] = useState<Shift[]>([emptyShift()]);

    function handlePhoneChange(value: string) {
        setContactPhoneInput(value);
        setPhoneError(null);
        setPhoneNotice(null);

        const { phone } = validateIndianMobile(value);
        if (!phone || phone !== verifiedContactPhone) {
            setPhoneVerified(false);
            setVerifiedContactPhone(null);
            setOtpSent(false);
            setGeneratedOtp(null);
            setOtpInput("");
        }
    }

    function handleSendOtp() {
        setPhoneError(null);
        setPhoneNotice(null);

        const { phone, error: validationError } = validateIndianMobile(contactPhoneInput);
        if (!phone || validationError) {
            setPhoneError(validationError ?? "Enter a valid 10-digit Indian mobile number.");
            return;
        }

        const code = String(Math.floor(100000 + Math.random() * 900000));
        setGeneratedOtp(code);
        setOtpSent(true);
        setPhoneVerified(false);
        setVerifiedContactPhone(null);
        setOtpInput("");
        setPhoneNotice(`Verification OTP sent to ${phone}: ${code}`);
    }

    function handleVerifyOtp() {
        setPhoneError(null);
        setPhoneNotice(null);

        const { phone, error: validationError } = validateIndianMobile(contactPhoneInput);
        if (!phone || validationError) {
            setPhoneError(validationError ?? "Enter a valid contact mobile number first.");
            return;
        }

        if (!otpSent || !generatedOtp) {
            setPhoneError("Click Send OTP first.");
            return;
        }

        if (otpInput.trim() !== generatedOtp) {
            setPhoneError("Incorrect OTP. Check the code and try again.");
            return;
        }

        setPhoneVerified(true);
        setVerifiedContactPhone(phone);
        setPhoneNotice(`Contact number ${phone} verified.`);
    }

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

        const { phone: normalizedPhone, error: phoneValidationError } =
            validateIndianMobile(contactPhoneInput);
        if (!normalizedPhone || phoneValidationError) {
            setError(
                phoneValidationError ??
                    "Please enter a valid 10-digit Indian contact phone number before creating an event."
            );
            return;
        }

        if (!phoneVerified || verifiedContactPhone !== normalizedPhone) {
            setError("Please verify the contact phone number via OTP before creating an event.");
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
                    contact_phone: normalizedPhone,
                    contact_phone_verified: true,
                    status: "published",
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

                <div className="space-y-2 rounded-lg border border-border bg-background/70 p-4">
                    <label className={labelClass}>
                        <T>Host contact phone &amp; verification</T>
                    </label>
                    <p className="text-xs text-muted-foreground">
                        Verify a 10-digit Indian mobile number for this event. Only volunteers approved for a slot can view this number.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative flex-1">
                            <Phone
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="tel"
                                className={`${inputClass} pl-9`}
                                value={contactPhoneInput}
                                onChange={(e) => handlePhoneChange(e.target.value)}
                                placeholder="9876543210"
                            />
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleSendOtp}
                            className="shrink-0"
                        >
                            {otpSent ? "Resend OTP" : "Send OTP"}
                        </Button>
                    </div>

                    {otpSent && !phoneVerified && (
                        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                className={inputClass}
                                value={otpInput}
                                onChange={(e) => setOtpInput(e.target.value)}
                                placeholder="Enter 6-digit OTP"
                            />
                            <Button
                                type="button"
                                onClick={handleVerifyOtp}
                                className="shrink-0"
                            >
                                Verify OTP
                            </Button>
                        </div>
                    )}

                    {phoneVerified && verifiedContactPhone && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                            <span>Verified contact number: {verifiedContactPhone}</span>
                        </p>
                    )}

                    {phoneNotice && (
                        <p className="text-xs text-muted-foreground">{phoneNotice}</p>
                    )}

                    {phoneError && (
                        <p className="text-xs text-destructive">{phoneError}</p>
                    )}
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