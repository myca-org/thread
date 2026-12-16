"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  PhoneCall,
  Search,
  Send,
  Sparkles,
  UserCheck,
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

const STAGE_LABELS: Record<LifecycleStage, string> = {
  new_lead: "New Lead",
  qualified: "Qualified",
  booked: "Booked",
  customer: "Customer",
  at_risk: "At Risk",
};

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<"all" | ChannelType>("all");
  const [statusFilter, setStatusFilter] = useState<"open" | "closed" | "all">("open");

  const [composerMode, setComposerMode] = useState<"text" | "template" | "booking_card" | "note">(
    "text"
  );
  const [draft, setDraft] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("tpl_checkin");
  const [bookingSlot, setBookingSlot] = useState("Tomorrow 10:30 AM EST");
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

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
      if (search.trim()) {
        const q = search.toLowerCase();
        const name = c.contact?.name.toLowerCase() ?? "";
        const company = c.contact?.company?.toLowerCase() ?? "";
        const preview = c.last_message_preview.toLowerCase();
        if (!name.includes(q) && !company.includes(q) && !preview.includes(q)) return false;
      }
      return true;
    });
  }, [conversations, statusFilter, channelFilter, search]);

  const selectConversation = async (convId: string) => {
    setActiveId(convId);
    setErrorBanner(null);
    setComposerMode("text");
    await fetchInbox(convId);
    // Clear unread optimistically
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
      title="Unified Shared Inbox"
      subtitle="WhatsApp, Instagram, LinkedIn, Messenger, Email & VoIP in one lag-free thread"
      onSimulatedInbound={(convId) => fetchInbox(convId)}
    >
      <div className="flex h-full min-h-0 flex-col lg:flex-row">
        {/* Left Pane: Thread List */}
        <section className="flex w-full shrink-0 flex-col border-b border-hairline bg-surface lg:w-[320px] lg:border-b-0 lg:border-r">
          <div className="space-y-2.5 border-b border-hairline p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts or messages..."
                className="w-full rounded-lg border border-hairline bg-canvas py-1.5 pl-8 pr-3 text-[12px] text-ink outline-none focus:border-emerald-brand"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {(["all", "whatsapp", "instagram", "linkedin", "voip", "email"] as const).map(
                  (ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannelFilter(ch)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                        channelFilter === ch
                          ? "bg-rail text-white"
                          : "bg-subtle text-ink-secondary hover:text-ink"
                      }`}
                    >
                      {ch === "all" ? "All" : ch === "voip" ? "VoIP" : ch}
                    </button>
                  )
                )}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "open" | "closed" | "all")}
                className="rounded-md border border-hairline bg-canvas px-2 py-1 text-[11px] font-medium text-ink-secondary outline-none"
              >
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="all">All</option>
              </select>
            </div>
          </div>

          <div className="max-h-64 flex-1 divide-y divide-hairline overflow-y-auto lg:max-h-none">
            {loading ? (
              <div className="p-6 text-center text-[12px] text-ink-muted">Loading threads...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-ink-muted">
                No threads match this filter.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const win = getWindowStatus(conv.window_expires_at);
                const selected = conv.id === activeId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => selectConversation(conv.id)}
                    className={`w-full px-3.5 py-3 text-left transition-colors ${
                      selected ? "bg-[#edf5fd]" : "hover:bg-canvas"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-ink">
                            {conv.contact?.name ?? "Unknown"}
                          </span>
                          {conv.unread_count > 0 && (
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-brand px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                              {conv.unread_count}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <ChannelBadge channel={conv.channel} compact />
                          {conv.ai_handled ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-brand">
                              <Bot className="h-3 w-3" />
                              AI
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-ink-muted">
                              <UserCheck className="h-3 w-3" />
                              Human
                            </span>
                          )}
                          {(win.state === "urgent" || win.state === "expired") && (
                            <span
                              className={`font-mono text-[10px] font-medium ${
                                win.state === "expired" ? "text-terracotta" : "text-[#b45309]"
                              }`}
                            >
                              {win.state === "expired" ? "24h Expired" : "<1h left"}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums">
                        {formatRelativeTime(conv.last_message_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-ink-secondary">
                      {conv.last_message_preview}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Center Pane: Conversation Thread + Composer */}
        <section className="flex min-w-0 flex-1 flex-col bg-canvas">
          {activeConv ? (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="truncate font-display text-[15px] font-semibold text-ink">
                        {activeConv.contact?.name}
                      </h2>
                      <ChannelBadge channel={activeConv.channel} />
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                      <span>{activeConv.contact?.company || "Independent"}</span>
                      <span>·</span>
                      <span className="font-mono">{activeConv.contact?.phone || activeConv.contact?.email}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isMetaChannel && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ${
                        windowInfo.state === "expired"
                          ? "border-[#f3cbb9] bg-[#fdf0ea] text-terracotta"
                          : windowInfo.state === "urgent"
                          ? "border-[#f3dec0] bg-[#fef6e7] text-[#9a5510]"
                          : "border-[#bddaf4] bg-[#e9f3fc] text-emerald-brand"
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {windowInfo.label}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleAI}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                      activeConv.ai_handled
                        ? "border-[#bddaf4] bg-[#e9f3fc] text-emerald-brand hover:bg-[#dcecfb]"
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
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Hand Back to AI</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleQuickCustomerReply}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-secondary hover:bg-subtle"
                    title="Simulate customer sending a follow-up in this thread"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-brand" />
                    <span>Sim Reply</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleStatus}
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink hover:bg-subtle"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-brand" />
                    <span>{activeConv.status === "closed" ? "Reopen" : "Resolve"}</span>
                  </button>
                </div>
              </div>

              {/* Handoff Alert */}
              {activeConv.handoff_reason && !activeConv.ai_handled && (
                <div className="flex items-center gap-2 border-b border-[#f3dec0] bg-[#fef6e7] px-4 py-2 text-[12px] text-[#8a4b0d]">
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
                        className="mx-auto flex max-w-xl items-start gap-2.5 rounded-lg border border-hairline bg-subtle px-3.5 py-2.5 text-[12px] text-ink-secondary"
                      >
                        {msg.message_type === "call_log" ? (
                          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#9a5510]" />
                        ) : (
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-ink">
                            <span>{msg.sender_name}</span>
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
                          <span className="rounded bg-[#e9f3fc] px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-brand">
                            AI · {String(msg.metadata?.confidence ?? 92)}%
                          </span>
                        )}
                        {msg.message_type === "template" && (
                          <span className="rounded bg-[#eef4fa] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#1d4e89]">
                            Template
                          </span>
                        )}
                        <span className="font-mono">{formatRelativeTime(msg.created_at)}</span>
                      </div>

                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed sm:max-w-[70%] ${
                          msg.sender_type === "human_agent"
                            ? "bg-rail text-white"
                            : msg.sender_type === "ai_agent"
                            ? "border border-[#bddaf4] bg-[#e9f3fc] text-ink"
                            : "border border-hairline bg-surface text-ink"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.body}</p>

                        {msg.message_type === "booking_card" && (
                          <div className="mt-2.5 rounded-xl border border-hairline bg-surface p-3 text-ink">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-brand">
                                Built-in Booking Card
                              </span>
                              <span className="font-mono text-[11px] text-ink-muted">
                                {String(msg.metadata?.duration ?? "30 min")}
                              </span>
                            </div>
                            <div className="mt-1 font-display text-[13px] font-semibold">
                              {String(msg.metadata?.slot ?? "Tomorrow 10:30 AM EST")}
                            </div>
                            <div className="mt-0.5 text-[11px] text-ink-secondary">
                              Host: {String(msg.metadata?.host ?? "Shelden R.")} · Instant calendar sync
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="border-t border-hairline bg-surface p-3.5"
              >
                {isWindowExpired && (
                  <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#f3cbb9] bg-[#fdf0ea] px-3 py-2 text-[12px] text-terracotta">
                    <span className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>Meta 24h Window Expired:</strong> Free-form replies are blocked by
                        Meta. Send an approved template to reopen the chat.
                      </span>
                    </span>
                  </div>
                )}

                {errorBanner && (
                  <div className="mb-2.5 rounded-lg border border-[#f3cbb9] bg-[#fdf0ea] px-3 py-2 text-[12px] text-terracotta">
                    {errorBanner}
                  </div>
                )}

                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isWindowExpired}
                    onClick={() => setComposerMode("text")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      effectiveComposerMode === "text"
                        ? "bg-rail text-white"
                        : "bg-subtle text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("template")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      effectiveComposerMode === "template"
                        ? "bg-rail text-white"
                        : "bg-subtle text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Approved Template
                  </button>
                  <button
                    type="button"
                    disabled={isWindowExpired}
                    onClick={() => setComposerMode("booking_card")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                      effectiveComposerMode === "booking_card"
                        ? "bg-rail text-white"
                        : "bg-subtle text-ink-secondary hover:text-ink"
                    }`}
                  >
                    <CalendarPlus className="h-3 w-3" />
                    Booking Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode("note")}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      effectiveComposerMode === "note"
                        ? "bg-[#fef6e7] text-[#9a5510] ring-1 ring-[#f3dec0]"
                        : "bg-subtle text-ink-secondary hover:text-ink"
                    }`}
                  >
                    Internal Note
                  </button>
                </div>

                {effectiveComposerMode === "template" ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={selectedTemplateId}
                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                        className="rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-emerald-brand"
                      >
                        {templates.map((tpl) => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.name} ({tpl.category} · ${tpl.estimated_cost_usd.toFixed(3)})
                          </option>
                        ))}
                      </select>
                      {selectedTemplate && (
                        <span className="font-mono text-[11px] text-ink-muted">
                          Meta fee: ${selectedTemplate.estimated_cost_usd.toFixed(3)} · Zero MYCA markup
                        </span>
                      )}
                    </div>
                    {selectedTemplate && (
                      <div className="rounded-lg border border-hairline bg-canvas p-2.5 text-[12px] text-ink-secondary">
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
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-brand px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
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
                        <span className="text-[11px] font-medium text-ink-secondary">Slot:</span>
                        <input
                          value={bookingSlot}
                          onChange={(e) => setBookingSlot(e.target.value)}
                          className="rounded-md border border-hairline bg-canvas px-2.5 py-1 text-[12px] text-ink outline-none focus:border-emerald-brand"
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
                            ? "Write a private internal note for teammates..."
                            : effectiveComposerMode === "booking_card"
                            ? "Optional message to accompany the booking card..."
                            : `Reply on ${activeConv.channel}... (Enter to send)`
                        }
                        className="flex-1 resize-none rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] text-ink outline-none focus:border-emerald-brand"
                      />
                      <button
                        type="submit"
                        disabled={sending || (!draft.trim() && effectiveComposerMode !== "booking_card")}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-brand px-4 text-[12px] font-semibold text-white hover:bg-[#1d66a7] disabled:opacity-50"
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
            <div className="flex flex-1 items-center justify-center p-8 text-center text-[13px] text-ink-muted">
              Select a conversation thread to view messages.
            </div>
          )}
        </section>

        {/* Right Pane: Customer Context & Lifecycle */}
        {activeConv?.contact && (
          <aside className="hidden w-[292px] shrink-0 flex-col divide-y divide-hairline overflow-y-auto border-l border-hairline bg-surface xl:flex">
            <div className="p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Lifecycle & Deal
              </div>
              <div className="mt-2.5 space-y-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                    Stage
                  </label>
                  <select
                    value={activeConv.contact.lifecycle_stage}
                    onChange={(e) => handleStageChange(e.target.value as LifecycleStage)}
                    className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-[12px] font-medium text-ink outline-none focus:border-emerald-brand"
                  >
                    {Object.entries(STAGE_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                    <div className="text-[10px] font-medium text-ink-muted">Lead Score</div>
                    <div className="mt-0.5 font-mono text-[15px] font-semibold text-emerald-brand tabular-nums">
                      {activeConv.contact.lead_score}/100
                    </div>
                  </div>
                  <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                    <div className="text-[10px] font-medium text-ink-muted">Est. Deal</div>
                    <div className="mt-0.5 font-mono text-[15px] font-semibold text-ink tabular-nums">
                      ${activeConv.contact.deal_value.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                AI Extracted Context
              </div>
              <dl className="mt-2.5 space-y-2 text-[12px]">
                {Object.entries(activeConv.contact.custom_fields).length === 0 ? (
                  <p className="text-ink-muted">No fields captured yet.</p>
                ) : (
                  Object.entries(activeConv.contact.custom_fields).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-canvas px-2.5 py-2">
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
                Unified Identities
              </div>
              <div className="mt-2.5 space-y-1.5 font-mono text-[11px] text-ink-secondary">
                {activeConv.contact.phone && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">WhatsApp</span>
                    <span className="truncate text-ink">{activeConv.contact.phone}</span>
                  </div>
                )}
                {activeConv.contact.email && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">Email</span>
                    <span className="truncate text-ink">{activeConv.contact.email}</span>
                  </div>
                )}
                {activeConv.contact.instagram_handle && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">Instagram</span>
                    <span className="truncate text-ink">{activeConv.contact.instagram_handle}</span>
                  </div>
                )}
                {activeConv.contact.linkedin_handle && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">LinkedIn</span>
                    <span className="truncate text-ink">{activeConv.contact.linkedin_handle}</span>
                  </div>
                )}
              </div>

              {activeConv.contact.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {activeConv.contact.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-hairline bg-subtle px-2 py-0.5 text-[10px] font-medium text-ink-secondary"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </AppShell>
  );
}
