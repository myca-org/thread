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
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Contact, DuplicateGroup, LifecycleStage } from "@/lib/types";

const STAGES: Array<{ id: LifecycleStage; label: string; dot: string; pill: string }> = [
  { id: "new_lead", label: "New Lead", dot: "bg-[#616f80]", pill: "bg-subtle text-ink-secondary" },
  { id: "qualified", label: "Qualified", dot: "bg-[#1a73ff]", pill: "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]" },
  { id: "booked", label: "Booked", dot: "bg-[#7370ff]", pill: "bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff]" },
  { id: "customer", label: "Customer", dot: "bg-[#22c55e]", pill: "bg-[#e7f7ec] dark:bg-[#113124] text-[#1f8a4c] dark:text-[#4ade80]" },
  { id: "at_risk", label: "At Risk", dot: "bg-[#e53935]", pill: "bg-[#ffebee] dark:bg-[#36191b] text-[#e53935] dark:text-[#f87171]" },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [segment, setSegment] = useState<"all" | LifecycleStage>("all");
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
    return contacts.filter((c) => {
      if (segment !== "all" && c.lifecycle_stage !== segment) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches =
          c.name.toLowerCase().includes(q) ||
          (c.company || "").toLowerCase().includes(q) ||
          (c.email || "").toLowerCase().includes(q) ||
          (c.phone || "").includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [contacts, segment, search]);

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
    <AppShell title="Contacts" hideHeader>
      <div className="flex h-full w-full overflow-hidden bg-surface">
        {/* Left Respond.io Contacts Segments Sub-Sidebar (205px) */}
        <aside className="hidden w-[205px] shrink-0 flex-col border-r border-hairline bg-surface pt-3 md:flex">
          <div className="flex items-center justify-between px-4 pb-3">
            <span className="text-[15px] font-semibold text-ink">Contacts</span>
            <span className="rounded-full bg-[#eef4ff] dark:bg-[#1a2842] px-2 py-0.5 text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
              {contacts.length}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-2.5 pb-4">
            <div className="space-y-0.5">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Segments
              </div>
              <button
                type="button"
                onClick={() => setSegment("all")}
                className={`flex h-8 w-full items-center justify-between rounded-[6px] px-2.5 text-[13px] transition-colors ${
                  segment === "all"
                    ? "bg-[#eef4ff] dark:bg-[#1a2842] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                    : "text-ink-secondary hover:bg-subtle hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5" />
                  <span>All Contacts</span>
                </span>
                <span className="text-[11px] tabular-nums">{contacts.length}</span>
              </button>
            </div>

            <div className="space-y-0.5">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Lifecycle
              </div>
              {STAGES.map((stage) => {
                const active = segment === stage.id;
                const count = contacts.filter((c) => c.lifecycle_stage === stage.id).length;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setSegment(stage.id)}
                    className={`flex h-8 w-full items-center justify-between rounded-[6px] px-2.5 text-[12.5px] transition-colors ${
                      active
                        ? "bg-[#eef4ff] dark:bg-[#1a2842] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                      <span>{stage.label}</span>
                    </span>
                    <span className="text-[11px] tabular-nums">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-hairline p-3">
            <div className="rounded-[6px] bg-canvas p-2.5 text-[11.5px] text-ink-secondary">
              <div className="font-semibold text-ink">Unlimited Contacts</div>
              <div className="mt-0.5">Zero MAC overage fees on Flat $49/mo.</div>
            </div>
          </div>
        </aside>

        {/* Right Contacts Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface">
          {/* Header & View Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 pt-3">
            <div className="flex items-center gap-6">
              <div className="pb-2.5">
                <h1 className="text-[15.5px] font-semibold text-ink">
                  {segment === "all"
                    ? "All Contacts"
                    : STAGES.find((s) => s.id === segment)?.label}
                </h1>
              </div>

              <div className="flex items-center gap-1" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "table"}
                  onClick={() => setView("table")}
                  className={`relative inline-flex items-center gap-1.5 px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                    view === "table" ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Table</span>
                  {view === "table" && (
                    <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                  )}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "kanban"}
                  onClick={() => setView("kanban")}
                  className={`relative inline-flex items-center gap-1.5 px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                    view === "kanban" ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Lifecycle Board</span>
                  {view === "kanban" && (
                    <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pb-2.5">
              <div className="relative w-52 sm:w-64">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-ink-muted" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search contacts..."
                  className="w-full rounded-[6px] border border-hairline bg-canvas py-1.5 pr-3 pl-8 text-[12.5px] outline-none focus:border-[#1a73ff] focus:bg-surface"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#005ce6]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Contact</span>
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-canvas p-5">
            {/* Smart Deduplication Alert */}
            {duplicates.length > 0 && (
              <div className="rounded-[8px] border border-[#ffd8a8] dark:border-[#523916] bg-[#fff4e5] dark:bg-[#33240f] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GitMerge className="h-4 w-4 text-[#b45309]" />
                    <span className="text-[13.5px] font-semibold text-[#7a4b12] dark:text-[#fcd34d]">
                      {duplicates.length} Duplicate Contact{" "}
                      {duplicates.length === 1 ? "Cluster" : "Clusters"} Detected
                    </span>
                    <span className="text-[12px] text-[#9a5510] dark:text-[#fbbf24]">
                      Matched across WhatsApp, Instagram & Messenger
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid gap-2.5 md:grid-cols-2">
                  {duplicates.map((group) => (
                    <div
                      key={group.key}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-[#ffe0b2] dark:border-[#523916] bg-surface px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-ink">
                          {group.contacts.map((c) => c.name).join("  +  ")}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                          {group.reason}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={mergingKey === group.key}
                        onClick={() => handleMergeGroup(group)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#005ce6] disabled:opacity-60"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>{mergingKey === group.key ? "Merging..." : "Merge"}</span>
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
                className="grid gap-3 rounded-[8px] border border-hairline bg-surface p-4 sm:grid-cols-2 lg:grid-cols-6"
              >
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name *"
                  className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
                />
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="WhatsApp / Phone"
                  className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-[#1a73ff]"
                />
                <input
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Email"
                  className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
                />
                <input
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="Company"
                  className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
                />
                <input
                  type="number"
                  value={newDeal}
                  onChange={(e) => setNewDeal(e.target.value)}
                  placeholder="Deal value ($)"
                  className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-[#1a73ff]"
                />
                <button
                  type="submit"
                  className="rounded-[6px] bg-[#1a73ff] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#005ce6]"
                >
                  Save Contact
                </button>
              </form>
            )}

            {/* Table View */}
            {view === "table" ? (
              <div className="overflow-x-auto rounded-[8px] border border-hairline bg-surface">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Channels</th>
                      <th className="px-4 py-3">Lifecycle</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Deal Value</th>
                      <th className="px-4 py-3">Assignee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {filtered.map((contact) => (
                      <tr key={contact.id} className="hover:bg-canvas">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dceaff] dark:bg-[#1e3152] text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                              {getInitials(contact.name)}
                            </span>
                            <div>
                              <div className="font-semibold text-ink">{contact.name}</div>
                              <div className="text-[11.5px] text-ink-secondary">
                                {contact.company || "—"} ·{" "}
                                <span className="font-mono">{contact.phone || contact.email}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                            {contact.whatsapp_id && (
                              <span className="rounded bg-[#e7f4ee] px-1.5 py-0.5 text-[#0d7a5a] dark:bg-[#113124] dark:text-[#4ade80]">
                                WA
                              </span>
                            )}
                            {contact.instagram_handle && (
                              <span className="rounded bg-[#fbeff4] px-1.5 py-0.5 text-[#9f2d5e] dark:bg-[#361829] dark:text-[#f472b6]">
                                IG
                              </span>
                            )}
                            {contact.linkedin_handle && (
                              <span className="rounded bg-[#eef4fa] px-1.5 py-0.5 text-[#1d4e89] dark:bg-[#172840] dark:text-[#60a5fa]">
                                IN
                              </span>
                            )}
                            {contact.messenger_id && (
                              <span className="rounded bg-[#edf3fc] px-1.5 py-0.5 text-[#2557a7] dark:bg-[#172845] dark:text-[#60a5fa]">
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
                            className="rounded-[6px] border border-hairline bg-canvas px-2 py-1 text-[12px] font-medium text-ink outline-none focus:border-[#1a73ff]"
                          >
                            {STAGES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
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
              /* Lifecycle Kanban Board */
              <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
                {STAGES.map((stage) => {
                  const items = filtered.filter((c) => c.lifecycle_stage === stage.id);
                  const stageVal = items.reduce((s, c) => s + c.deal_value, 0);
                  const nextStage =
                    STAGES[
                      Math.min(STAGES.length - 1, STAGES.findIndex((s) => s.id === stage.id) + 1)
                    ];

                  return (
                    <div
                      key={stage.id}
                      className="flex flex-col rounded-[8px] border border-hairline bg-subtle p-3"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                          <span className="text-[13px] font-semibold text-ink">
                            {stage.label}
                          </span>
                          <span className="font-mono text-[11px] text-ink-secondary">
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
                            className="rounded-[8px] border border-hairline bg-surface p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-[13px] font-semibold text-ink">
                                {c.name}
                              </div>
                              <span className="font-mono text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
                                ${c.deal_value.toLocaleString()}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11.5px] text-ink-secondary">
                              {c.company || c.phone || c.email}
                            </div>
                            {stage.id !== "customer" && stage.id !== "at_risk" && (
                              <button
                                type="button"
                                onClick={() => handleStageChange(c.id, nextStage.id)}
                                className="mt-2.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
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
        </div>
      </div>
    </AppShell>
  );
}
