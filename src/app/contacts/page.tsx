"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  GitMerge,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Contact, DuplicateGroup, LifecycleStage } from "@/lib/types";

const STAGES: Array<{ id: LifecycleStage; label: string; dot: string }> = [
  { id: "new_lead", label: "New Lead", dot: "bg-[#6b7280]" },
  { id: "qualified", label: "Qualified", dot: "bg-[#247bc7]" },
  { id: "booked", label: "Booked", dot: "bg-[#1d4e89]" },
  { id: "customer", label: "Customer", dot: "bg-[#0d2137]" },
  { id: "at_risk", label: "At Risk", dot: "bg-[#c25626]" },
];

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [search, setSearch] = useState("");
  const [mergingKey, setMergingKey] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newDeal, setNewDeal] = useState("2400");

  const loadContacts = useCallback(async () => {
    const res = await fetch("/api/contacts", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      contacts: Contact[];
      duplicates: DuplicateGroup[];
    };
    setContacts(data.contacts);
    setDuplicates(data.duplicates);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/contacts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { contacts: Contact[]; duplicates: DuplicateGroup[] } | null) => {
        if (!active || !data) return;
        setContacts(data.contacts);
        setDuplicates(data.duplicates);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return contacts;
    const q = search.toLowerCase();
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.phone || "").includes(q)
    );
  }, [contacts, search]);

  const handleStageChange = async (id: string, stage: LifecycleStage) => {
    await fetch("/api/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, lifecycle_stage: stage }),
    });
    await loadContacts();
  };

  const handleMergeGroup = async (group: DuplicateGroup) => {
    if (group.contacts.length < 2) return;
    setMergingKey(group.key);
    try {
      const sorted = [...group.contacts].sort((a, b) => b.lead_score - a.lead_score);
      const primary = sorted[0];
      const dupIds = sorted.slice(1).map((c) => c.id);
      await fetch("/api/contacts/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryId: primary.id, duplicateIds: dupIds }),
      });
      await loadContacts();
    } finally {
      setMergingKey(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await fetch("/api/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        phone: newPhone || undefined,
        email: newEmail || undefined,
        company: newCompany || undefined,
        deal_value: Number(newDeal || 0),
      }),
    });
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setNewCompany("");
    setShowAdd(false);
    await loadContacts();
  };

  return (
    <AppShell
      title="Contacts & Lifecycle Pipeline"
      subtitle="Unlimited contacts included · Cross-channel identity matching & 1-click merge"
      actions={
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-brand px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Contact</span>
        </button>
      }
    >
      <div className="space-y-5 p-4 lg:p-6">
        {/* Smart Deduplication Alert */}
        {duplicates.length > 0 && (
          <div className="rounded-xl border border-[#f3dec0] bg-[#fef6e7] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitMerge className="h-4 w-4 text-[#9a5510]" />
                <span className="font-display text-[14px] font-semibold text-[#6e3b09]">
                  {duplicates.length} Duplicate Contact{" "}
                  {duplicates.length === 1 ? "Cluster" : "Clusters"} Detected
                </span>
                <span className="text-[12px] text-[#8a4b0d]">
                  Automatically matched across WhatsApp, Instagram & Messenger
                </span>
              </div>
            </div>

            <div className="mt-3 grid gap-2.5 md:grid-cols-2">
              {duplicates.map((group) => (
                <div
                  key={group.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#edd5b0] bg-surface px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-ink">
                      {group.contacts.map((c) => c.name).join("  +  ")}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                      {group.reason}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={mergingKey === group.key}
                    onClick={() => handleMergeGroup(group)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-rail px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#16385d] disabled:opacity-60"
                  >
                    <Sparkles className="h-3 w-3 text-[#76bdf6]" />
                    <span>{mergingKey === group.key ? "Merging..." : "1-Click Merge"}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Add Form */}
        {showAdd && (
          <form
            onSubmit={handleCreate}
            className="grid gap-3 rounded-xl border border-hairline bg-surface p-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name *"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
            />
            <input
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="WhatsApp / Phone"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-emerald-brand"
            />
            <input
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
            />
            <input
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Company"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
            />
            <input
              type="number"
              value={newDeal}
              onChange={(e) => setNewDeal(e.target.value)}
              placeholder="Deal value ($)"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-emerald-brand"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-brand px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
            >
              Save Contact
            </button>
          </form>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, company, phone, email..."
              className="w-full rounded-lg border border-hairline bg-surface py-2 pl-9 pr-3 text-[13px] outline-none focus:border-emerald-brand"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-hairline bg-surface p-1">
            <button
              type="button"
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium ${
                view === "table" ? "bg-rail text-white" : "text-ink-secondary hover:text-ink"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium ${
                view === "kanban" ? "bg-rail text-white" : "text-ink-secondary hover:text-ink"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Pipeline Kanban</span>
            </button>
          </div>
        </div>

        {/* Table View */}
        {view === "table" ? (
          <div className="overflow-x-auto rounded-xl border border-hairline bg-surface">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-hairline bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Channels</th>
                  <th className="px-4 py-3">Lifecycle</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Deal Value</th>
                  <th className="px-4 py-3">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((contact) => (
                  <tr key={contact.id} className="hover:bg-canvas/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink">{contact.name}</div>
                      <div className="text-[11px] text-ink-muted">
                        {contact.company || "—"} ·{" "}
                        <span className="font-mono">{contact.phone || contact.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                        {contact.whatsapp_id && (
                          <span className="rounded bg-[#e9f3fc] px-1.5 py-0.5 text-emerald-brand">
                            WA
                          </span>
                        )}
                        {contact.instagram_handle && (
                          <span className="rounded bg-[#fbeff4] px-1.5 py-0.5 text-[#9f2d5e]">
                            IG
                          </span>
                        )}
                        {contact.linkedin_handle && (
                          <span className="rounded bg-[#eef4fa] px-1.5 py-0.5 text-[#1d4e89]">
                            IN
                          </span>
                        )}
                        {contact.messenger_id && (
                          <span className="rounded bg-[#edf3fc] px-1.5 py-0.5 text-[#2557a7]">
                            FB
                          </span>
                        )}
                        {contact.email && (
                          <span className="rounded bg-subtle px-1.5 py-0.5 text-ink-secondary">
                            EM
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={contact.lifecycle_stage}
                        onChange={(e) =>
                          handleStageChange(contact.id, e.target.value as LifecycleStage)
                        }
                        className="rounded-md border border-hairline bg-canvas px-2 py-1 text-[12px] font-medium text-ink outline-none focus:border-emerald-brand"
                      >
                        {STAGES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] font-semibold text-emerald-brand tabular-nums">
                      {contact.lead_score}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] font-medium text-ink tabular-nums">
                      ${contact.deal_value.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-ink-secondary">
                      {contact.assigned_to || "Unassigned"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Kanban View */
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
            {STAGES.map((stage) => {
              const items = filtered.filter((c) => c.lifecycle_stage === stage.id);
              const stageVal = items.reduce((s, c) => s + c.deal_value, 0);
              const nextStage =
                STAGES[Math.min(STAGES.length - 1, STAGES.findIndex((s) => s.id === stage.id) + 1)];

              return (
                <div
                  key={stage.id}
                  className="flex flex-col rounded-xl border border-hairline bg-subtle/50 p-3"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                      <span className="font-display text-[13px] font-semibold text-ink">
                        {stage.label}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        ({items.length})
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-medium text-ink-secondary tabular-nums">
                      ${stageVal.toLocaleString()}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {items.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-lg border border-hairline bg-surface p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-[13px] text-ink">{c.name}</div>
                          <span className="font-mono text-[11px] font-medium text-emerald-brand tabular-nums">
                            ${c.deal_value.toLocaleString()}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-muted">
                          {c.company || c.phone || c.email}
                        </div>
                        {stage.id !== "customer" && stage.id !== "at_risk" && (
                          <button
                            type="button"
                            onClick={() => handleStageChange(c.id, nextStage.id)}
                            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-brand hover:underline"
                          >
                            <span>Move to {nextStage.label}</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
