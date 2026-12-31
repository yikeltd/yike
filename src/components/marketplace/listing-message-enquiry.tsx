"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  listingId: string;
  agentId: string;
  sourcePage: string;
  placement: string;
  className?: string;
};

export function ListingMessageEnquiry({
  listingId,
  agentId,
  sourcePage,
  placement,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ ref: string } | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId,
        agentId,
        message,
        sourcePage,
        placement,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      yikeReference?: string;
      leadPersisted?: boolean;
    };
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not send enquiry.");
      return;
    }
    if (data.leadPersisted === false) {
      setError("Your message was not saved. Please try again.");
      return;
    }
    setSuccess({ ref: data.yikeReference ?? "" });
    setMessage("");
  }

  if (success) {
    return (
      <div
        className={cn(
          "rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm text-navy",
          className
        )}
        role="status"
      >
        <p className="font-semibold">Enquiry saved</p>
        <p className="mt-1 text-muted">
          Your message is stored on Yike
          {success.ref ? ` (ref ${success.ref})` : ""}. The seller can view it in their enquiry
          inbox; you are not notified until they reply in-app. Track status in{" "}
          <Link href="/agent/enquiries" className="font-semibold underline">
            My enquiries
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className={cn("rounded-xl border border-border bg-white p-4", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left text-sm font-semibold text-navy"
      >
        <span>Send a written enquiry</span>
        <span className="text-muted">{open ? "−" : "+"}</span>
      </button>
      <p className="mt-1 text-xs text-muted">
        Stays on Yike until the seller replies — not the same as opening WhatsApp.
      </p>
      {open ? (
        <div className="mt-3 space-y-2">
          <label className="sr-only" htmlFor={`enquiry-${listingId}`}>
            Your message
          </label>
          <textarea
            id={`enquiry-${listingId}`}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about availability, condition, viewing, or price…"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            maxLength={2000}
          />
          {error ? (
            <p className="text-xs text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <p className="text-[10px] text-muted">
            <Link href="/auth/login" className="underline">
              Sign in
            </Link>{" "}
            required. We block duplicate spam within 15 minutes.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            {busy ? "Sending…" : "Send enquiry"}
          </button>
        </div>
      ) : null}
    </div>
  );
}