"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Check, Copy, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge } from "@/components/ChannelBadge";
import type { Booking, Contact } from "@/lib/types";

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactId, setContactId] = useState("");
  const [title, setTitle] = useState("WhatsApp CRM Walkthrough");
  const [scheduledFor, setScheduledFor] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [copiedLink, setCopiedLink] = useState(false);

  const loadBookings = useCallback(async () => {
    const res = await fetch("/api/bookings", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { bookings: Booking[]; contacts: Contact[] };
    setBookings(data.bookings);
    setContacts(data.contacts);
    if (!contactId && data.contacts[0]) {
      setContactId(data.contacts[0].id);
    }
  }, [contactId]);

  useEffect(() => {
    let active = true;
    fetch("/api/bookings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { bookings: Booking[]; contacts: Contact[] } | null) => {
        if (!active || !data) return;
        setBookings(data.bookings);
        setContacts(data.contacts);
        if (data.contacts[0]) {
          setContactId((prev) => prev || data.contacts[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactId || !title.trim()) return;
    await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contactId,
        title,
        scheduledFor: new Date(scheduledFor).toISOString(),
      }),
    });
    await loadBookings();
  };

  const handleUpdateStatus = async (id: string, status: Booking["status"]) => {
    await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await loadBookings();
  };

  const copyBookingLink = () => {
    navigator.clipboard?.writeText("https://book.mycathread.app/shelden/30min").catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <AppShell
      title="Bookings & Calendar"
      subtitle="Native appointment scheduling with automatic WhatsApp 24h reminders"
      actions={
        <button
          type="button"
          onClick={copyBookingLink}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-hairline bg-surface px-3 py-1 text-[12px] font-medium text-ink hover:bg-subtle"
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#1f8a4c] dark:text-[#4ade80]" />
              <span>Link Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#1a73ff] dark:text-[#60a5fa]" />
              <span>Copy Booking Link</span>
            </>
          )}
        </button>
      }
    >
      <div className="grid gap-5 p-5 lg:grid-cols-12 lg:p-6">
        {/* Book Meeting Form */}
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-[8px] border border-hairline bg-surface p-5 lg:col-span-4"
        >
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
            <h2 className="text-[15px] font-semibold text-ink">Schedule Appointment</h2>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Contact
            </label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
            >
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.company ? `(${c.company})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Meeting Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
              Date & Time
            </label>
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-[#1a73ff]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-[6px] bg-[#1a73ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#005ce6]"
          >
            Confirm & Send WhatsApp Reminder
          </button>
        </form>

        {/* Bookings List */}
        <div className="space-y-3 lg:col-span-8">
          {bookings.map((bk) => (
            <div
              key={bk.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-hairline bg-surface p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[14px] font-semibold text-ink">{bk.title}</h3>
                    <ChannelBadge channel={bk.channel} compact />
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        bk.status === "confirmed"
                          ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                          : bk.status === "completed"
                          ? "bg-subtle text-ink-secondary"
                          : "bg-[#ffebee] dark:bg-[#36191b] text-[#e53935] dark:text-[#f87171]"
                      }`}
                    >
                      {bk.status}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] text-ink-secondary">
                    With <strong>{bk.contact_name}</strong> · Host: {bk.host_name} ·{" "}
                    <span className="font-mono">
                      {new Date(bk.scheduled_for).toLocaleString()}
                    </span>{" "}
                    ({bk.duration_mins}m)
                  </div>
                  {bk.notes && <p className="mt-1 text-[11.5px] text-ink-muted">{bk.notes}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {bk.status === "confirmed" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(bk.id, "completed")}
                      className="rounded-[6px] border border-hairline px-2.5 py-1.5 text-[11.5px] font-medium text-ink hover:bg-subtle"
                    >
                      Mark Done
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(bk.id, "cancelled")}
                      className="rounded-[6px] border border-hairline px-2.5 py-1.5 text-[11.5px] font-medium text-[#e53935] dark:text-[#f87171] hover:bg-[#ffebee]"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
