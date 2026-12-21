"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SmartImage } from "@/components/ui/smart-image";
import {
  EVENT_FUNCTION_OPTIONS,
  EVENT_PRIVACY_LABELS,
  EVENT_STATUS_OPTIONS,
  type EventFunctionName,
  type EventLifecycleStatus,
  type EventPrivacyMode,
  type EventType,
  type StudioEvent,
} from "@/lib/events/event-types";
import { MANIFEST_IMAGES } from "@/lib/image-manifest";
import type { EventFormInput } from "@/components/providers/workspace-provider";
import { cn } from "@/lib/utils";

const EVENT_TYPES: EventType[] = [
  "Wedding",
  "Pre-Wedding",
  "Haldi & Mehendi",
  "Reception",
  "Corporate",
];

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingEvent?: StudioEvent | null;
  onSubmit: (data: EventFormInput) => void;
}

export function EventFormDialog({
  open,
  onOpenChange,
  editingEvent,
  onSubmit,
}: EventFormDialogProps) {
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState<EventType>("Wedding");
  const [date, setDate] = useState("18 February 2027");
  const [venueCity, setVenueCity] = useState("");
  const [clientNames, setClientNames] = useState("");
  const [description, setDescription] = useState("");
  const [coverId, setCoverId] = useState(MANIFEST_IMAGES[0].id);
  const [privacyMode, setPrivacyMode] = useState<EventPrivacyMode>("public-qr");
  const [status, setStatus] = useState<EventLifecycleStatus>("Draft");
  const [selectedFunctions, setSelectedFunctions] = useState<EventFunctionName[]>([
    "Haldi",
    "Mehendi",
    "Wedding",
    "Reception",
  ]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEvent) {
      setTitle(editingEvent.title);
      setEventType(editingEvent.eventType);
      setDate(editingEvent.date);
      setVenueCity(editingEvent.venueCity);
      setClientNames(editingEvent.clientNames);
      setDescription(editingEvent.description);
      setCoverId(editingEvent.coverImage.id);
      setPrivacyMode(editingEvent.privacyMode);
      setStatus(editingEvent.status);
      setSelectedFunctions(editingEvent.functions.map((f) => f.name));
    } else {
      setTitle("");
      setEventType("Wedding");
      setDate("24 February 2027");
      setVenueCity("");
      setClientNames("");
      setDescription("");
      setCoverId(MANIFEST_IMAGES[0].id);
      setPrivacyMode("public-qr");
      setStatus("Draft");
      setSelectedFunctions(["Haldi", "Mehendi", "Sangeet", "Wedding", "Reception"]);
    }
  }, [open, editingEvent]);

  const toggleFn = (name: EventFunctionName) => {
    setSelectedFunctions((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError("Please enter an event title (at least 3 characters).");
      return;
    }
    if (clientNames.trim().length < 2) {
      setError("Please enter client or couple names.");
      return;
    }
    if (venueCity.trim().length < 2) {
      setError("Please enter the venue or city.");
      return;
    }
    const coverImage = MANIFEST_IMAGES.find((img) => img.id === coverId) ?? MANIFEST_IMAGES[0];
    onSubmit({
      title,
      eventType,
      date: date.trim() || "TBD",
      venueCity,
      clientNames,
      description,
      coverImage,
      privacyMode,
      status,
      selectedFunctions: selectedFunctions.length > 0 ? selectedFunctions : ["Wedding"],
    });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingEvent ? "Edit Event" : "Create New Event"}
      description="Saved in local browser demo persistence until backend APIs connect in Phase 3."
      maxWidthClass="max-w-[640px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ev-form-title" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Event Title
            </label>
            <Input
              id="ev-form-title"
              name="eventTitle"
              placeholder="e.g. Diya & Vivaan Royal Wedding"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          <div>
            <label htmlFor="ev-form-clients" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Client / Couple Names
            </label>
            <Input
              id="ev-form-clients"
              name="clientNames"
              placeholder="e.g. Diya Sharma & Vivaan Rao"
              value={clientNames}
              onChange={(e) => {
                setClientNames(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          <div>
            <label htmlFor="ev-form-venue" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Venue / City
            </label>
            <Input
              id="ev-form-venue"
              name="venueCity"
              placeholder="e.g. Ahmedabad, Gujarat"
              value={venueCity}
              onChange={(e) => {
                setVenueCity(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          <div>
            <label htmlFor="ev-form-date" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Event Date
            </label>
            <Input
              id="ev-form-date"
              name="eventDate"
              placeholder="e.g. 24 February 2027"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="ev-form-type" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Event Type
            </label>
            <select
              id="ev-form-type"
              name="eventType"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:outline-none"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ev-form-status" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Status
            </label>
            <select
              id="ev-form-status"
              name="eventStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value as EventLifecycleStatus)}
              className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:outline-none"
            >
              {EVENT_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ev-form-privacy" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
              Privacy / Access Mode
            </label>
            <select
              id="ev-form-privacy"
              name="privacyMode"
              value={privacyMode}
              onChange={(e) => setPrivacyMode(e.target.value as EventPrivacyMode)}
              className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3 text-[13.5px] text-[var(--cs-text)] focus:border-[var(--cs-primary)] focus:outline-none"
            >
              {(Object.keys(EVENT_PRIVACY_LABELS) as EventPrivacyMode[]).map((mode) => (
                <option key={mode} value={mode}>
                  {EVENT_PRIVACY_LABELS[mode].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Multi-function selector */}
        <div>
          <p className="mb-2 text-[12.5px] font-medium text-[var(--cs-text)]">
            Functions / Sub-events
          </p>
          <div className="flex flex-wrap gap-2">
            {EVENT_FUNCTION_OPTIONS.map((fn) => {
              const active = selectedFunctions.includes(fn);
              return (
                <button
                  key={fn}
                  type="button"
                  onClick={() => toggleFn(fn)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors",
                    active
                      ? "border-[var(--cs-primary)] bg-[color-mix(in_srgb,var(--cs-primary)_11%,transparent)] text-[var(--cs-primary)]"
                      : "border-[var(--cs-border)] bg-[var(--cs-surface)] text-[var(--cs-muted-text)] hover:text-[var(--cs-text)]"
                  )}
                >
                  {active ? <Check className="h-3.5 w-3.5" strokeWidth={2.2} /> : null}
                  {fn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cover image picker from approved manifest */}
        <div>
          <p className="mb-2 text-[12.5px] font-medium text-[var(--cs-text)]">
            Cover Image (from demo manifest)
          </p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {MANIFEST_IMAGES.map((img) => {
              const selected = img.id === coverId;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setCoverId(img.id)}
                  aria-label={`Select cover: ${img.alt}`}
                  className={cn(
                    "relative cursor-pointer overflow-hidden rounded-[8px] border-2 transition-all",
                    selected ? "border-[var(--cs-primary)] ring-2 ring-[color-mix(in_srgb,var(--cs-primary)_28%,transparent)]" : "border-[var(--cs-border)] opacity-75 hover:opacity-100"
                  )}
                >
                  <SmartImage src={img.url} alt={img.alt} source={img.source} aspectClassName="aspect-square" />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="ev-form-desc" className="mb-1.5 block text-[12.5px] font-medium text-[var(--cs-text)]">
            Description (optional)
          </label>
          <textarea
            id="ev-form-desc"
            name="eventDescription"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief notes shown on the public guest event landing page..."
            className="w-full rounded-[10px] border border-[var(--cs-border)] bg-[var(--cs-surface)] px-3.5 py-2.5 text-[13.5px] text-[var(--cs-text)] placeholder:text-[var(--cs-muted-text)] focus:border-[var(--cs-primary)] focus:outline-none"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-[10px] cs-tint-danger px-3 py-2 text-[12.5px]">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--cs-border)] pt-4">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">{editingEvent ? "Save Changes" : "Create Event"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
