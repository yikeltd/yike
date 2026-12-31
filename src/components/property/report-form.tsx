"use client";

import { useState } from "react";
import { REPORT_REASONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  HumanVerifyField,
  readHumanVerifyFromForm,
} from "@/components/forms/human-verify-field";

export function ReportListingForm({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [verifyOk, setVerifyOk] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const check = readHumanVerifyFromForm(form);
    if (!check.ok) {
      setError(check.error ?? "Please solve the math check.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/reports/listing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        propertyId,
        reporterName: (form.get("name") as string) || undefined,
        reporterPhone: (form.get("phone") as string) || undefined,
        reporterEmail: (form.get("email") as string) || undefined,
        reason: form.get("reason") as string,
        message: (form.get("message") as string) || undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(
        typeof data.error === "string"
          ? data.error
          : "Could not submit report. Try again."
      );
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <p className="text-sm text-primary">
        Thanks — we&apos;ll review this report shortly.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className="min-h-11 text-sm font-medium text-danger underline-offset-2 hover:underline"
      >
        Report this listing
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="dialog"
      aria-labelledby="report-listing-title"
      className="space-y-3 rounded-xl border border-border p-4"
    >
      <p id="report-listing-title" className="font-medium text-sm">
        Report listing
      </p>
      <label className="block text-xs font-semibold text-navy">
        Your name (optional)
        <Input name="name" className="mt-1" autoComplete="name" />
      </label>
      <label className="block text-xs font-semibold text-navy">
        Your phone (optional)
        <Input name="phone" type="tel" className="mt-1" autoComplete="tel" />
      </label>
      <label className="block text-xs font-semibold text-navy">
        Your email (optional)
        <Input name="email" type="email" className="mt-1" autoComplete="email" />
      </label>
      <label className="block text-xs font-semibold text-navy">
        Reason
        <Select name="reason" required defaultValue="" className="mt-1">
          <option value="" disabled>
            Select reason
          </option>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </label>
      <label className="block text-xs font-semibold text-navy">
        More details (optional)
        <Textarea name="message" rows={3} className="mt-1" />
      </label>
      <HumanVerifyField onValidChange={setVerifyOk} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={loading || !verifyOk} size="sm">
          {loading ? "Sending…" : "Submit report"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
