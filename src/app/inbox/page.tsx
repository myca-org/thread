"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  Inbox as InboxIcon,
  Layers,
  Lock,
  PhoneCall,
  Plug,
  Search,
  Send,
  Sparkles,
  UserCheck,
  UserSquare2,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge, formatRelativeTime, getWindowStatus } from "@/components/ChannelBadge";
import type {
  ChannelType,
  Conversation,
  LifecycleStage,
  Message,
  WhatsAppTemplate,
} from "@/lib/types";

type InboxScope = "all" | "mine" | "unassigned" | "ai";
type RightTab = "details" | "bookings" | "integrations";

const STAGE_META: Record<LifecycleStage, { label: string; dot: string; pill: string }> = {
  new_lead: {
    label: "New Lead",
    dot: "bg-[#616f80]",
    pill: "bg-subtle text-ink-secondary",
  },
  qualified: {
    label: "Qualified",
    dot: "bg-[#1a73ff]",
    pill: "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]",
  },
  booked: {
    label: "Booked",
    dot: "bg-[#7370ff]",
    pill: "bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff]",
  },
  customer: {
    label: "Customer",
    dot: "bg-[#22c55e]",
    pill: "bg-[#e7f7ec] dark:bg-[#113124] text-[#1f8a4c] dark:text-[#4ade80]",
  },
  at_risk: {
    label: "At Risk",
    dot: "bg-[#e53935]",
    pill: "bg-[#ffebee] dark:bg-[#36191b] text-[#e53935] dark:text-[#f87171]",
  },
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const [scopeFilter, setScopeFilter] = useState<InboxScope>("all");
  const [lifecycleFilter, setLifecycleFilter] = useState<"all" | LifecycleStage>("all");
  const [channelFilter, setChannelFilter] = useState<"all" | ChannelType>("all");
  const [statusFilter, setStatusFilter] = useState<"open" | "closed" | "all">("open");
  const [search, setSearch] = useState("");

  const [composerMode, setComposerMode] = useState<"text" | "template" | "booking_card" | "note">(
    "text"
  );
  const [draft, setDraft] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("tpl_checkin");
  const [bookingSlot, setBookingSlot] = useState("Tomorrow 10:30 AM EST");
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>("details");

  const fetchInbox = useCallback(async (targetConvId?: string | null) => {
    try {
      const qs = targetConvId ? `?conversationId=${encodeURIComponent(targetConvId)}` : "";
      const res = await fetch(`/api/inbox${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        conversations: Conversation[];
        messages: Message[];
        activeConversationId: string | null;
      };
      setConversations(data.conversations);
      setMessages(data.messages);
      setActiveId(targetConvId || data.activeConversationId);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/inbox", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            conversations: Conversation[];
            messages: Message[];
            activeConversationId: string | null;
          } | null
        ) => {
          if (!active || !data) return;
          setConversations(data.conversations);
          setMessages(data.messages);
          setActiveId(data.activeConversationId);
        }
      )
      .finally(() => {
        if (active) setLoading(false);
      });

    fetch("/api/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { templates?: WhatsAppTemplate[] }) => {
        if (active && d.templates) setTemplates(d.templates);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const windowInfo = getWindowStatus(activeConv?.window_expires_at ?? null);
  const isMetaChannel =
    activeConv?.channel === "whatsapp" ||
    activeConv?.channel === "instagram" ||
    activeConv?.channel === "messenger";
  const isWindowExpired = isMetaChannel && windowInfo.state === "expired";

  const effectiveComposerMode =
    isWindowExpired && (composerMode === "text" || composerMode === "booking_card")
      ? "template"
      : composerMode;

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (channelFilter !== "all" && c.channel !== channelFilter) return false;
      if (lifecycleFilter !== "all" && c.contact?.lifecycle_stage !== lifecycleFilter) return false;
      if (scopeFilter === "ai" && !c.ai_handled) return false;
      if (scopeFilter === "mine" && c.assigned_to !== "Shelden R.") return false;
      if (scopeFilter === "unassigned" && (c.assigned_to || c.ai_handled)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const name = c.contact?.name.toLowerCase() ?? "";
        const company = c.contact?.company?.toLowerCase() ?? "";
        const preview = c.last_message_preview.toLowerCase();
        if (!name.includes(q) && !company.includes(q) && !preview.includes(q)) return false;
      }
      return true;
    });
  }, [conversations, statusFilter, channelFilter, lifecycleFilter, scopeFilter, search]);

  const scopeCounts = useMemo(() => {
    const openConvs = conversations.filter((c) => c.status === "open");
    return {
      all: openConvs.length,
      mine: openConvs.filter((c) => c.assigned_to === "Shelden R.").length,
      unassigned: openConvs.filter((c) => !c.assigned_to && !c.ai_handled).length,
      ai: openConvs.filter((c) => c.ai_handled).length,
    };
  }, [conversations]);

  const selectConversation = async (convId: string) => {
    setActiveId(convId);
    setErrorBanner(null);
    setComposerMode("text");
    await fetchInbox(convId);
    const conv = conversations.find((c) => c.id === convId);
    if (conv && conv.unread_count > 0) {
      fetch("/api/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: convId, unread_count: 0 }),
      }).then(() => fetchInbox(convId));
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv) return;
    setErrorBanner(null);

    let bodyToSend = draft.trim();
    let metadata: Record<string, unknown> = {};

    if (effectiveComposerMode === "template") {
      const tpl = templates.find((t) => t.id === selectedTemplateId);
      if (!tpl) return;
      bodyToSend = tpl.body
        .replace("{{1}}", activeConv.contact?.name.split(" ")[0] || "there")
        .replace("{{2}}", "MYCA Thread")
        .replace("{{3}}", "mycathread.app/book")
        .replace("{{4}}", bookingSlot);
      metadata = { template_name: tpl.name, est_cost_usd: tpl.estimated_cost_usd };
    } else if (effectiveComposerMode === "booking_card") {
      bodyToSend =
        bodyToSend ||
        `Pick a 30-min walkthrough slot directly in chat (${bookingSlot} with Shelden R.).`;
      metadata = { slot: bookingSlot, duration: "30 min", host: "Shelden R." };
    }

    if (!bodyToSend) return;

    setSending(true);
    try {
      const res = await fetch("/api/inbox/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConv.id,
          body: bodyToSend,
          messageType: effectiveComposerMode,
          metadata,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorBanner(data.error || "Failed to send message");
        return;
      }
      setDraft("");
      await fetchInbox(activeConv.id);
    } finally {
      setSending(false);
    }
  };

  const handleToggleAI = async () => {
    if (!activeConv) return;
    await fetch("/api/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeConv.id,
        ai_handled: !activeConv.ai_handled,
        handoff_reason: activeConv.ai_handled ? "Manual human takeover" : null,
      }),
    });
    await fetchInbox(activeConv.id);
  };

  const handleToggleStatus = async () => {
    if (!activeConv) return;
    const nextStatus = activeConv.status === "closed" ? "open" : "closed";
    await fetch("/api/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: activeConv.id, status: nextStatus }),
    });
    await fetchInbox(activeConv.id);
  };

  const handleStageChange = async (stage: LifecycleStage) => {
    if (!activeConv?.contact) return;
    await fetch("/api/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: activeConv.contact.id, lifecycle_stage: stage }),
    });
    await fetchInbox(activeConv.id);
  };

  const handleQuickCustomerReply = async () => {
    if (!activeConv) return;
    await fetch("/api/simulate/inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeConv.id,
        channel: activeConv.channel,
        message: "Sounds great — can we book a 30-min call tomorrow at 10:30 AM?",
      }),
    });
    await fetchInbox(activeConv.id);
  };

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  return (
    <AppShell
      title="Inbox"
      hideHeader
      onSimulatedInbound={(convId) => fetchInbox(convId)}
    >
      <div className="flex h-full min-h-0 w-full flex-col bg-surface lg:flex-row">
        {/* Pane 1: Respond.io Inbox Views & Lifecycle Sub-Sidebar (196px) */}
        <aside className="hidden w-[196px] shrink-0 flex-col border-r border-hairline bg-surface pt-3 lg:flex">
          <div className="flex items-center justify-between px-4 pb-3">
            <span className="text-[15px] font-semibold text-ink">Inbox</span>
            <span className="rounded-full bg-[#eef4ff] dark:bg-[#1a2842] px-2 py-0.5 text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
              {scopeCounts.all}
            </span>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-2.5 pb-4">
            {/* Standard Views */}
            <div className="space-y-0.5">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Views
              </div>
              {(
                [
                  { id: "all", label: "All", count: scopeCounts.all, icon: InboxIcon },
                  { id: "mine", label: "Mine", count: scopeCounts.mine, icon: UserCheck },
                  {
                    id: "unassigned",
                    label: "Unassigned",
                    count: scopeCounts.unassigned,
                    icon: Users,
                  },
                  { id: "ai", label: "AI Agents", count: scopeCounts.ai, icon: Bot },
                ] as const
              ).map((v) => {
                const Icon = v.icon;
                const active = scopeFilter === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setScopeFilter(v.id)}
                    className={`flex h-8 w-full items-center justify-between rounded-[6px] px-2.5 text-[13px] transition-colors ${
                      active
                        ? v.id === "ai"
                          ? "bg-[#f0f0ff] dark:bg-[#212040] font-medium text-[#7370ff] dark:text-[#a5a3ff]"
                          : "bg-[#eef4ff] dark:bg-[#1a2842] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5" />
                      <span>{v.label}</span>
                    </span>
                    <span className="text-[11px] tabular-nums opacity-80">{v.count}</span>
                  </button>
                );
              })}
            </div>

            {/* Lifecycle Stages */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between px-2.5 py-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Lifecycle
                </span>
                {lifecycleFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setLifecycleFilter("all")}
                    className="text-[10.5px] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                  >
                    Reset
                  </button>
                )}
              </div>
              {(Object.keys(STAGE_META) as LifecycleStage[]).map((stageKey) => {
                const stage = STAGE_META[stageKey];
                const active = lifecycleFilter === stageKey;
                const count = conversations.filter(
                  (c) => c.contact?.lifecycle_stage === stageKey
                ).length;
                return (
                  <button
                    key={stageKey}
                    type="button"
                    onClick={() =>
                      setLifecycleFilter((prev) => (prev === stageKey ? "all" : stageKey))
                    }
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
                    <span className="text-[11px] tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Channels */}
            <div className="space-y-0.5">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Channels
              </div>
              {(
                [
                  { id: "all", label: "All channels" },
                  { id: "whatsapp", label: "WhatsApp" },
                  { id: "instagram", label: "Instagram" },
                  { id: "linkedin", label: "LinkedIn" },
                  { id: "messenger", label: "Messenger" },
                  { id: "voip", label: "VoIP Calls" },
                  { id: "email", label: "Email" },
                ] as const
              ).map((ch) => {
                const active = channelFilter === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannelFilter(ch.id)}
                    className={`flex h-7 w-full items-center justify-between rounded-[6px] px-2.5 text-[12.5px] transition-colors ${
                      active
                        ? "bg-[#eef4ff] dark:bg-[#1a2842] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <span>{ch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Pane 2: Conversation List (296px) */}
        <section className="flex w-full shrink-0 flex-col border-b border-hairline bg-surface lg:w-[296px] lg:border-r lg:border-b-0">
          {/* Open / Closed / All Underline Tabs */}
          <div className="flex items-center justify-between border-b border-hairline px-3 pt-2.5">
            <div className="flex items-center gap-1" role="tablist">
              {(["open", "closed", "all"] as const).map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab)}
                    className={`relative px-2.5 pb-2 text-[12.5px] font-medium capitalize transition-colors ${
                      active ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {tab}
                    {active && (
                      <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                    )}
                  </button>
                );
              })}
            </div>

            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as "all" | ChannelType)}
              className="mb-1.5 rounded border border-hairline bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary outline-none lg:hidden"
            >
              <option value="all">All</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
              <option value="linkedin">LinkedIn</option>
              <option value="voip">VoIP</option>
              <option value="email">Email</option>
            </select>
          </div>

          <div className="border-b border-hairline p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-ink-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts or messages..."
                className="w-full rounded-[6px] border border-hairline bg-canvas py-1.5 pr-3 pl-8 text-[12.5px] text-ink outline-none focus:border-[#1a73ff] focus:bg-surface"
              />
            </div>
          </div>

          <div className="max-h-60 flex-1 divide-y divide-hairline overflow-y-auto lg:max-h-none">
            {loading ? (
              <div className="p-6 text-center text-[12.5px] text-ink-secondary">
                Loading conversations...
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-[12.5px] text-ink-secondary">
                No conversations match this filter.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const win = getWindowStatus(conv.window_expires_at);
                const selected = conv.id === activeId;
                const stage = conv.contact?.lifecycle_stage
                  ? STAGE_META[conv.contact.lifecycle_stage]
                  : null;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => selectConversation(conv.id)}
                    className={`w-full px-3 py-3 text-left transition-colors ${
                      selected
                        ? "border-l-2 border-l-[#1a73ff] bg-[#eef4ff] dark:bg-[#1a2842]"
                        : "hover:bg-canvas"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dceaff] dark:bg-[#1e3152] text-[11.5px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                        {getInitials(conv.contact?.name ?? "?")}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-ink">
                            {conv.contact?.name ?? "Unknown"}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
                            {formatRelativeTime(conv.last_message_at)}
                          </span>
                        </div>

                        <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-secondary">
                          {conv.last_message_preview}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <ChannelBadge channel={conv.channel} compact />
                            {conv.ai_handled ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-[#f0f0ff] dark:bg-[#212040] px-1.5 py-0.5 text-[10px] font-medium text-[#7370ff] dark:text-[#a5a3ff]">
                                <Bot className="h-2.5 w-2.5" />
                                AI
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 rounded bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                                <UserCheck className="h-2.5 w-2.5" />
                                Human
                              </span>
                            )}
                            {stage && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${stage.pill}`}
                              >
                                {stage.label}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {(win.state === "urgent" || win.state === "expired") && (
                              <span
                                className={`font-mono text-[10px] font-medium ${
                                  win.state === "expired" ? "text-[#e53935] dark:text-[#f87171]" : "text-[#d97706]"
                                }`}
                              >
                                {win.state === "expired" ? "24h Exp" : "<1h"}
                              </span>
                            )}
                            {conv.unread_count > 0 && (
                              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1a73ff] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                                {conv.unread_count}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Pane 3: Conversation Thread + Composer */}
        <section className="flex min-w-0 flex-1 flex-col bg-canvas">
          {activeConv ? (
            <>
              {/* Respond.io Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#dceaff] dark:bg-[#1e3152] text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                    {getInitials(activeConv.contact?.name ?? "?")}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-[14.5px] font-semibold text-ink">
                        {activeConv.contact?.name}
                      </h2>
                      <ChannelBadge channel={activeConv.channel} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-secondary">
                      <span>{activeConv.contact?.company || "Independent"}</span>
                      <span>·</span>
                      <span className="font-mono">
                        {activeConv.contact?.phone || activeConv.contact?.email}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {isMetaChannel && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${
                        windowInfo.state === "expired"
                          ? "border-[#ffcdd2] dark:border-[#5c262a] bg-[#ffebee] dark:bg-[#36191b] text-[#e53935] dark:text-[#f87171]"
                          : windowInfo.state === "urgent"
                          ? "border-[#ffd8a8] dark:border-[#523916] bg-[#fff4e5] dark:bg-[#33240f] text-[#b45309]"
                          : "border-[#bdd7ff] dark:border-[#294066] bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {windowInfo.label}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleAI}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                      activeConv.ai_handled
                        ? "border-[#d3d2ff] dark:border-[#3a3875] bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff] hover:bg-[#e5e4ff]"
                        : "border-hairline bg-surface text-ink-secondary hover:bg-subtle"
                    }`}
                  >
                    {activeConv.ai_handled ? (
                      <>
                        <Bot className="h-3.5 w-3.5" />
                        <span>AI Active ({activeConv.ai_confidence}%) · Take Over</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-[#7370ff] dark:text-[#a5a3ff]" />
                        <span>Hand Back to AI</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleQuickCustomerReply}
                    className="inline-flex items-center gap-1 rounded-[6px] border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-secondary hover:bg-subtle"
                    title="Simulate customer sending a follow-up in this thread"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#1a73ff] dark:text-[#60a5fa]" />
                    <span>Sim Reply</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleStatus}
                    className={`inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                      activeConv.status === "closed"
                        ? "border border-hairline bg-surface text-ink hover:bg-subtle"
                        : "bg-[#1a73ff] text-white hover:bg-[#005ce6]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{activeConv.status === "closed" ? "Reopen" : "Close"}</span>
                  </button>
                </div>
              </div>

              {/* Handoff Alert */}
              {activeConv.handoff_reason && !activeConv.ai_handled && (
                <div className="flex items-center gap-2 border-b border-[#ffd8a8] dark:border-[#523916] bg-[#fff4e5] dark:bg-[#33240f] px-4 py-2 text-[12px] text-[#9a5510] dark:text-[#fbbf24]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>Human Handoff:</strong> {activeConv.handoff_reason}
                  </span>
                </div>
              )}

              {/* Messages Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4 lg:p-5">
                {messages.map((msg) => {
                  if (msg.message_type === "note" || msg.message_type === "call_log") {
                    return (
                      <div
                        key={msg.id}
                        className={`mx-auto flex max-w-xl items-start gap-2.5 rounded-[8px] border px-3.5 py-2.5 text-[12px] ${
                          msg.message_type === "note"
                            ? "border-[#ffe0b2] dark:border-[#523916] bg-[#fff8eb] dark:bg-[#2d2110] text-[#7a4b12] dark:text-[#fcd34d]"
                            : "border-hairline bg-surface text-ink-secondary"
                        }`}
                      >
                        {msg.message_type === "call_log" ? (
                          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#fb8c00]" />
                        ) : (
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#fb8c00]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink">
                            <span>
                              {msg.sender_name}{" "}
                              <span className="font-normal text-ink-muted">
                                · {msg.message_type === "note" ? "Internal Comment" : "Call Log"}
                              </span>
                            </span>
                            <span className="font-mono font-normal text-ink-muted">
                              {formatRelativeTime(msg.created_at)}
                            </span>
                          </div>
                          <p className="mt-0.5 leading-relaxed">{msg.body}</p>
                        </div>
                      </div>
                    );
                  }

                  const isOutbound =
                    msg.sender_type === "human_agent" || msg.sender_type === "ai_agent";

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isOutbound ? "items-end" : "items-start"}`}
                    >
                      <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-ink-muted">
                        <span className="font-medium text-ink-secondary">{msg.sender_name}</span>
                        {msg.sender_type === "ai_agent" && (
                          <span className="rounded bg-[#f0f0ff] dark:bg-[#212040] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#7370ff] dark:text-[#a5a3ff]">
                            AI · {String(msg.metadata?.confidence ?? 92)}%
                          </span>
                        )}
                        {msg.message_type === "template" && (
                          <span className="rounded bg-[#eef4ff] dark:bg-[#1a2842] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#1a73ff] dark:text-[#60a5fa]">
                            Template
                          </span>
                        )}
                        <span className="font-mono">{formatRelativeTime(msg.created_at)}</span>
                      </div>

                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-2xs sm:max-w-[70%] ${
                          msg.sender_type === "human_agent"
                            ? "bg-[#1a73ff] text-white"
                            : msg.sender_type === "ai_agent"
                            ? "border border-[#d3d2ff] dark:border-[#3a3875] bg-[#f0f0ff] dark:bg-[#212040] text-ink"
                            : "border border-hairline bg-surface text-ink"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.body}</p>

                        {msg.message_type === "booking_card" && (
                          <div className="mt-2.5 rounded-xl border border-hairline bg-surface p-3 text-ink">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1a73ff] dark:text-[#60a5fa]">
                                Built-in Booking Card
                              </span>
                              <span className="font-mono text-[11px] text-ink-muted">
                                {String(msg.metadata?.duration ?? "30 min")}
                              </span>
                            </div>
                            <div className="mt-1 text-[13px] font-semibold">
                              {String(msg.metadata?.slot ?? "Tomorrow 10:30 AM EST")}
                            </div>
                            <div className="mt-0.5 text-[11px] text-ink-secondary">
                              Host: {String(msg.metadata?.host ?? "Shelden R.")} · Instant calendar
                              sync
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Respond.io Composer */}
              <form
                onSubmit={handleSend}
                className="border-t border-hairline bg-surface p-3.5"
              >
                {isWindowExpired && (
                  <div className="mb-2.5 flex items-center justify-between gap-2 rounded-[6px] border border-[#ffcdd2] dark:border-[#5c262a] bg-[#ffebee] dark:bg-[#36191b] px-3 py-2 text-[12px] text-[#c62828] dark:text-[#fca5a5]">
                    <span className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>Meta 24h Window Expired:</strong> Free-form replies are blocked.
                        Send an approved template to reopen the thread.
                      </span>
                    </span>
                  </div>
                )}

                {errorBanner && (
                  <div className="mb-2.5 rounded-[6px] border border-[#ffcdd2] dark:border-[#5c262a] bg-[#ffebee] dark:bg-[#36191b] px-3 py-2 text-[12px] text-[#c62828] dark:text-[#fca5a5]">
                    {errorBanner}
                  </div>
                )}

                <div className="mb-2 flex flex-wrap items-center gap-1 border-b border-hairline pb-2">
                  <button
                    type="button"
                    disabled={isWindowExpired}
                    onClick={() => setComposerMode("text")}
                    className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      effectiveComposerMode === "text"
                        ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("note")}
                    className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      effectiveComposerMode === "note"
                        ? "bg-[#fff4e5] dark:bg-[#33240f] text-[#b45309]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    Comment
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("template")}
                    className={`rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      effectiveComposerMode === "template"
                        ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    Template
                  </button>
                  <button
                    type="button"
                    disabled={isWindowExpired}
                    onClick={() => setComposerMode("booking_card")}
                    className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      effectiveComposerMode === "booking_card"
                        ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Booking Card
                  </button>
                </div>

                {effectiveComposerMode === "template" ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={selectedTemplateId}
                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                        className="rounded-[6px] border border-hairline bg-canvas px-3 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-[#1a73ff]"
                      >
                        {templates.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.name} ({tpl.category} · ${tpl.estimated_cost_usd.toFixed(3)})
                          </option>
                        ))}
                      </select>
                      {selectedTemplate && (
                        <span className="font-mono text-[11px] text-ink-secondary">
                          Meta fee: ${selectedTemplate.estimated_cost_usd.toFixed(3)} · Zero MYCA
                          markup
                        </span>
                      )}
                    </div>
                    {selectedTemplate && (
                      <div className="rounded-[6px] border border-hairline bg-canvas p-2.5 text-[12px] text-ink-secondary">
                        {selectedTemplate.body
                          .replace("{{1}}", activeConv.contact?.name.split(" ")[0] || "there")
                          .replace("{{2}}", "MYCA Thread")
                          .replace("{{3}}", "mycathread.app/book")
                          .replace("{{4}}", bookingSlot)}
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#005ce6]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{sending ? "Sending..." : "Send Approved Template"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {effectiveComposerMode === "booking_card" && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11.5px] font-medium text-ink-secondary">Slot:</span>
                        <input
                          value={bookingSlot}
                          onChange={(e) => setBookingSlot(e.target.value)}
                          className="rounded-[6px] border border-hairline bg-canvas px-2.5 py-1 text-[12px] text-ink outline-none focus:border-[#1a73ff]"
                        />
                      </div>
                    )}
                    <div className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend(e);
                          }
                        }}
                        placeholder={
                          effectiveComposerMode === "note"
                            ? "Add an internal teammate comment (not visible to customer)..."
                            : effectiveComposerMode === "booking_card"
                            ? "Optional message to accompany the booking card..."
                            : `Reply on ${activeConv.channel}... (Enter to send)`
                        }
                        className={`flex-1 resize-none rounded-[8px] border px-3 py-2 text-[13px] text-ink outline-none ${
                          effectiveComposerMode === "note"
                            ? "border-[#ffe0b2] dark:border-[#523916] bg-[#fff8eb] dark:bg-[#2d2110] focus:border-[#fb8c00]"
                            : "border-hairline bg-canvas focus:border-[#1a73ff] focus:bg-surface"
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={
                          sending || (!draft.trim() && effectiveComposerMode !== "booking_card")
                        }
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#1a73ff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#005ce6] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send</span>
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-[13px] text-ink-secondary">
              Select a conversation thread to view messages.
            </div>
          )}
        </section>

        {/* Pane 4: Respond.io Right Contact Details Drawer + Vertical Edge Tab Strip */}
        {activeConv?.contact && (
          <aside className="hidden shrink-0 border-l border-hairline bg-surface xl:flex">
            <div className="flex w-[288px] flex-col divide-y divide-hairline overflow-y-auto">
              {rightTab === "details" && (
                <>
                  <div className="p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dceaff] dark:bg-[#1e3152] text-[13px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                        {getInitials(activeConv.contact.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-semibold text-ink">
                          {activeConv.contact.name}
                        </div>
                        <div className="truncate text-[12px] text-ink-secondary">
                          {activeConv.contact.company || "Independent"}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Lifecycle Stage
                        </label>
                        <select
                          value={activeConv.contact.lifecycle_stage}
                          onChange={(e) => handleStageChange(e.target.value as LifecycleStage)}
                          className="w-full rounded-[6px] border border-hairline bg-canvas px-2.5 py-1.5 text-[12.5px] font-medium text-ink outline-none focus:border-[#1a73ff]"
                        >
                          {(Object.keys(STAGE_META) as LifecycleStage[]).map((key) => (
                            <option key={key} value={key}>
                              {STAGE_META[key].label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-[6px] border border-hairline bg-canvas p-2.5">
                          <div className="text-[10.5px] font-medium text-ink-secondary">Lead Score</div>
                          <div className="mt-0.5 font-mono text-[15px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
                            {activeConv.contact.lead_score}/100
                          </div>
                        </div>
                        <div className="rounded-[6px] border border-hairline bg-canvas p-2.5">
                          <div className="text-[10.5px] font-medium text-ink-secondary">Est. Deal</div>
                          <div className="mt-0.5 font-mono text-[15px] font-semibold text-ink tabular-nums">
                            ${activeConv.contact.deal_value.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      AI Extracted Fields
                    </div>
                    <dl className="mt-2.5 space-y-2 text-[12px]">
                      {Object.entries(activeConv.contact.custom_fields).length === 0 ? (
                        <p className="text-ink-secondary">No fields captured yet.</p>
                      ) : (
                        Object.entries(activeConv.contact.custom_fields).map(([k, v]) => (
                          <div key={k} className="rounded-[6px] bg-canvas px-2.5 py-2">
                            <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                              {k.replace(/_/g, " ")}
                            </dt>
                            <dd className="mt-0.5 text-ink">{v}</dd>
                          </div>
                        ))
                      )}
                    </dl>
                  </div>

                  <div className="p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Contact Channels
                    </div>
                    <div className="mt-2.5 space-y-1.5 font-mono text-[11px] text-ink-secondary">
                      {activeConv.contact.phone && (
                        <div className="flex justify-between gap-2">
                          <span>WhatsApp</span>
                          <span className="truncate text-ink">{activeConv.contact.phone}</span>
                        </div>
                      )}
                      {activeConv.contact.email && (
                        <div className="flex justify-between gap-2">
                          <span>Email</span>
                          <span className="truncate text-ink">{activeConv.contact.email}</span>
                        </div>
                      )}
                      {activeConv.contact.instagram_handle && (
                        <div className="flex justify-between gap-2">
                          <span>Instagram</span>
                          <span className="truncate text-ink">
                            {activeConv.contact.instagram_handle}
                          </span>
                        </div>
                      )}
                      {activeConv.contact.linkedin_handle && (
                        <div className="flex justify-between gap-2">
                          <span>LinkedIn</span>
                          <span className="truncate text-ink">
                            {activeConv.contact.linkedin_handle}
                          </span>
                        </div>
                      )}
                    </div>

                    {activeConv.contact.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {activeConv.contact.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {rightTab === "bookings" && (
                <div className="space-y-4 p-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Native Scheduling
                    </div>
                    <p className="mt-1 text-[12px] text-ink-secondary">
                      Drop a booking card directly in chat or open the full calendar.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposerMode("booking_card")}
                    className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#005ce6]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Insert Booking Card in Reply</span>
                  </button>
                  <Link
                    href="/bookings"
                    className="flex w-full items-center justify-center gap-1.5 rounded-[6px] border border-hairline px-3 py-2 text-[12px] font-medium text-ink hover:bg-subtle"
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-[#1a73ff] dark:text-[#60a5fa]" />
                    <span>Open All Bookings</span>
                  </Link>
                </div>
              )}

              {rightTab === "integrations" && (
                <div className="space-y-3 p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    CRM Sync Context
                  </div>
                  <div className="rounded-[8px] border border-hairline bg-canvas p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-ink">HubSpot CRM</span>
                      <span className="rounded bg-[#e7f7ec] dark:bg-[#113124] px-2 py-0.5 text-[10.5px] font-semibold text-[#1f8a4c] dark:text-[#4ade80]">
                        Synced
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-ink-secondary">
                      Deal value ${activeConv.contact.deal_value.toLocaleString()} · Stage{" "}
                      {STAGE_META[activeConv.contact.lifecycle_stage].label}
                    </p>
                  </div>
                  <Link
                    href="/settings?tab=integrations"
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                  >
                    <Plug className="h-3.5 w-3.5" />
                    <span>Manage Integrations</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Right-edge Vertical Icon Tabs (classic Respond.io contact drawer strip) */}
            <div className="flex w-10 shrink-0 flex-col items-center gap-2 border-l border-hairline bg-canvas py-3">
              {(
                [
                  { id: "details", label: "Contact Details", icon: UserSquare2 },
                  { id: "bookings", label: "Bookings", icon: CalendarClock },
                  { id: "integrations", label: "CRM Integrations", icon: Layers },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = rightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    title={tab.label}
                    onClick={() => setRightTab(tab.id)}
                    className={`flex h-8 w-8 items-center justify-center rounded-[6px] transition-colors ${
                      active
                        ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </AppShell>
  );
}
