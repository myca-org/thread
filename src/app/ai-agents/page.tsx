"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Bot,
  Check,
  PhoneCall,
  Play,
  Plus,
  ShieldAlert,
  Sliders,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { AIAgent, PlaybookType } from "@/lib/types";
import type { AIResponseResult } from "@/lib/ai-engine";

type AgentTab = "config" | "knowledge" | "actions" | "test";

const PLAYBOOK_PRESETS: Array<{
  type: PlaybookType;
  label: string;
  defaultName: string;
  tone: string;
  welcome: string;
  kb: string;
}> = [
  {
    type: "lead_qualifier",
    label: "Lead Qualifier",
    defaultName: "Nova · Instant Lead Qualifier",
    tone: "Crisp, consultative, fast",
    welcome: "Hey! What monthly WhatsApp contact volume and CRM stack are you running today?",
    kb: "Flat $49/mo unlimited contacts. Zero MAC overages. Connects WhatsApp, IG, LinkedIn, Email, HubSpot & Salesforce.",
  },
  {
    type: "appointment_booker",
    label: "Appointment Booker",
    defaultName: "Atlas · WhatsApp Demo Booker",
    tone: "Helpful, direct",
    welcome: "Want me to drop a 30-min calendar card right here on WhatsApp?",
    kb: "Mon-Fri 9:00 AM - 5:30 PM EST slots. Native Google Calendar sync with automatic 24h WhatsApp reminders.",
  },
  {
    type: "support_triage",
    label: "Support Triage",
    defaultName: "Sage · 24h Support Concierge",
    tone: "Calm, empathetic, technical",
    welcome: "Tell me what happened and I'll resolve it or escalate with full context.",
    kb: "Channel reconnect diagnostics run in 1 click. Accounts pause at $0/mo anytime.",
  },
  {
    type: "cart_recovery",
    label: "Follow-Up Nudge",
    defaultName: "Pulse · Stale Lead Recovery",
    tone: "Friendly, concise",
    welcome: "Quick follow-up — want us to migrate your existing contacts free this week?",
    kb: "Includes free 14-day white-glove migration from Respond.io or Wati.",
  },
];

export default function AIAgentsPage() {
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AgentTab>("config");
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const [kbDraft, setKbDraft] = useState("");
  const [welcomeDraft, setWelcomeDraft] = useState("");
  const [toneDraft, setToneDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [testInput, setTestInput] = useState(
    "We have 4,000 monthly WhatsApp contacts and want to book a demo."
  );
  const [testHistory, setTestHistory] = useState<
    Array<{ role: "user" | "agent"; text: string; meta?: AIResponseResult }>
  >([]);
  const [testing, setTesting] = useState(false);

  const loadAgents = useCallback(
    async (selectId?: string) => {
      const res = await fetch("/api/ai-agents", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { agents: AIAgent[] };
      setAgents(data.agents);
      const target =
        data.agents.find((a) => a.id === (selectId || selectedId)) || data.agents[0];
      if (target) {
        setSelectedId(target.id);
        setKbDraft(target.knowledge_base);
        setWelcomeDraft(target.welcome_message);
        setToneDraft(target.tone);
      }
    },
    [selectedId]
  );

  useEffect(() => {
    let active = true;
    fetch("/api/ai-agents", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { agents: AIAgent[] } | null) => {
        if (!active || !data) return;
        setAgents(data.agents);
        const target = data.agents[0];
        if (target) {
          setSelectedId(target.id);
          setKbDraft(target.knowledge_base);
          setWelcomeDraft(target.welcome_message);
          setToneDraft(target.tone);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selected = agents.find((a) => a.id === selectedId) ?? null;

  const handleSelect = (agent: AIAgent) => {
    setSelectedId(agent.id);
    setKbDraft(agent.knowledge_base);
    setWelcomeDraft(agent.welcome_message);
    setToneDraft(agent.tone);
    setTestHistory([]);
  };

  const handleDeployPreset = async (preset: (typeof PLAYBOOK_PRESETS)[number]) => {
    const res = await fetch("/api/ai-agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: preset.defaultName,
        playbook_type: preset.type,
        tone: preset.tone,
        welcome_message: preset.welcome,
        knowledge_base: preset.kb,
      }),
    });
    const data = (await res.json()) as { agent?: AIAgent };
    await loadAgents(data.agent?.id);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await fetch("/api/ai-agents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          tone: toneDraft,
          welcome_message: welcomeDraft,
          knowledge_base: kbDraft,
        }),
      });
      await loadAgents(selected.id);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (agent: AIAgent) => {
    await fetch("/api/ai-agents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: agent.id, active: !agent.active }),
    });
    await loadAgents(agent.id);
  };

  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !testInput.trim()) return;
    const msg = testInput.trim();
    setTestHistory((prev) => [...prev, { role: "user", text: msg }]);
    setTestInput("");
    setTesting(true);
    try {
      const res = await fetch("/api/ai-agents/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: selected.id, message: msg }),
      });
      const data = (await res.json()) as { result?: AIResponseResult };
      if (data.result) {
        setTestHistory((prev) => [
          ...prev,
          { role: "agent", text: data.result!.reply, meta: data.result },
        ]);
      }
    } finally {
      setTesting(false);
    }
  };

  return (
    <AppShell title="AI Agents" hideHeader>
      <div className="flex h-full w-full overflow-hidden bg-surface">
        {/* Left AI Agents Roster Sidebar (248px) */}
        <aside className="hidden w-[250px] shrink-0 flex-col border-r border-hairline bg-surface pt-3 md:flex">
          <div className="flex items-center justify-between px-4 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7370ff] dark:text-[#a5a3ff]" />
              <span className="text-[15px] font-semibold text-ink">AI Agents</span>
            </div>
            <span className="rounded-full bg-[#f0f0ff] dark:bg-[#212040] px-2 py-0.5 text-[11px] font-semibold text-[#7370ff] dark:text-[#a5a3ff] tabular-nums">
              {agents.length}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-2.5 pb-4">
            <div className="space-y-1">
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Your AI Teammates
              </div>
              {agents.map((agent) => {
                const isSelected = agent.id === selectedId;
                return (
                  <div
                    key={agent.id}
                    onClick={() => handleSelect(agent)}
                    className={`cursor-pointer rounded-[8px] border p-2.5 transition-colors ${
                      isSelected
                        ? "border-[#7370ff] bg-[#f0f0ff] dark:bg-[#212040]"
                        : "border-transparent hover:bg-canvas"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Bot
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? "text-[#7370ff] dark:text-[#a5a3ff]" : "text-ink-secondary"
                          }`}
                        />
                        <span className="truncate text-[13px] font-semibold text-ink">
                          {agent.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleActive(agent);
                        }}
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          agent.active
                            ? "bg-[#7370ff] text-white"
                            : "bg-subtle text-ink-muted"
                        }`}
                      >
                        {agent.active ? "ON" : "OFF"}
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-ink-secondary tabular-nums">
                      <span>{agent.resolution_rate}% resolved</span>
                      <span>{agent.conversations_handled} chats</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                1-Click Templates
              </div>
              {PLAYBOOK_PRESETS.map((preset) => (
                <button
                  key={preset.type}
                  type="button"
                  onClick={() => handleDeployPreset(preset)}
                  className="flex w-full items-center justify-between rounded-[6px] border border-hairline bg-canvas px-2.5 py-2 text-left transition-colors hover:border-[#7370ff] hover:bg-[#f0f0ff]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-semibold text-ink">
                      {preset.label}
                    </div>
                    <div className="truncate text-[11px] text-ink-secondary">{preset.tone}</div>
                  </div>
                  <Plus className="h-3.5 w-3.5 shrink-0 text-[#7370ff] dark:text-[#a5a3ff]" />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right AI Agent Studio */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface">
          {selected ? (
            <>
              {/* Agent Header + Respond.io Underline Tabs */}
              <div className="border-b border-hairline px-6 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff]">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h1 className="text-[16px] font-semibold text-ink">{selected.name}</h1>
                      <p className="text-[12px] text-ink-secondary">
                        Playbook: {selected.playbook_type.replace(/_/g, " ")} ·{" "}
                        {selected.resolution_rate}% resolution rate
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(selected)}
                      className={`rounded-[6px] border px-3 py-1.5 text-[12px] font-semibold ${
                        selected.active
                          ? "border-[#d3d2ff] dark:border-[#3a3875] bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff]"
                          : "border-hairline bg-surface text-ink-secondary"
                      }`}
                    >
                      {selected.active ? "Live on Channels" : "Draft Mode"}
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#7370ff] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#5e5be6]"
                    >
                      {savedToast ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <span>{saving ? "Saving..." : "Save & Publish"}</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Underline Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto" role="tablist">
                  {(
                    [
                      { id: "config", label: "Configuration", icon: Sliders },
                      { id: "knowledge", label: "Knowledge Sources", icon: BookOpen },
                      { id: "actions", label: "Actions & Calls", icon: ShieldAlert },
                      { id: "test", label: "Test AI Agent", icon: Sparkles },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative inline-flex items-center gap-1.5 px-3 pb-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                          active ? "text-[#7370ff] dark:text-[#a5a3ff]" : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                        {active && (
                          <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#7370ff]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content Body */}
              <div className="flex-1 overflow-y-auto bg-canvas p-6">
                {activeTab === "config" && (
                  <div className="mx-auto max-w-3xl space-y-4 rounded-[8px] border border-hairline bg-surface p-5">
                    <div>
                      <label className="mb-1 block text-[11.5px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Tone & Instructions
                      </label>
                      <input
                        value={toneDraft}
                        onChange={(e) => setToneDraft(e.target.value)}
                        className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#7370ff] focus:bg-surface"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11.5px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Welcome Greeting
                      </label>
                      <textarea
                        rows={3}
                        value={welcomeDraft}
                        onChange={(e) => setWelcomeDraft(e.target.value)}
                        className="w-full rounded-[6px] border border-hairline bg-canvas p-3 text-[13px] outline-none focus:border-[#7370ff] focus:bg-surface"
                      />
                    </div>

                    <div className="flex items-center justify-between rounded-[8px] border border-hairline bg-canvas p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]">
                          <PhoneCall className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-[13px] font-semibold text-ink">
                            Handle Inbound Calls (Voice & WhatsApp API)
                          </div>
                          <div className="text-[12px] text-ink-secondary">
                            Answer missed VoIP & WhatsApp calls automatically with AI voice triage.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVoiceEnabled((v) => !v)}
                        className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                          voiceEnabled
                            ? "bg-[#7370ff] text-white"
                            : "bg-subtle text-ink-secondary"
                        }`}
                      >
                        {voiceEnabled ? "Enabled" : "Disabled"}
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "knowledge" && (
                  <div className="mx-auto max-w-3xl space-y-4 rounded-[8px] border border-hairline bg-surface p-5">
                    <div>
                      <h2 className="text-[14.5px] font-semibold text-ink">
                        Knowledge Sources & Pricing Context
                      </h2>
                      <p className="mt-0.5 text-[12px] text-ink-secondary">
                        Your AI Agent grounds every answer in this knowledge base before sending.
                      </p>
                    </div>
                    <textarea
                      rows={9}
                      value={kbDraft}
                      onChange={(e) => setKbDraft(e.target.value)}
                      className="w-full rounded-[6px] border border-hairline bg-canvas p-3 text-[13px] leading-relaxed outline-none focus:border-[#7370ff] focus:bg-surface"
                    />
                  </div>
                )}

                {activeTab === "actions" && (
                  <div className="mx-auto max-w-3xl space-y-4">
                    <div className="rounded-[8px] border border-hairline bg-surface p-5">
                      <h2 className="text-[14.5px] font-semibold text-ink">
                        Automatic Lifecycle & Booking Actions
                      </h2>
                      <p className="mt-1 text-[12px] text-ink-secondary">
                        AI Agents automatically update contact Lifecycle stages and drop native
                        booking cards when buying intent is detected.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selected.qualification_fields.map((field) => (
                          <span
                            key={field}
                            className="rounded-md bg-[#f0f0ff] dark:bg-[#212040] px-2.5 py-1 text-[12px] font-medium text-[#7370ff] dark:text-[#a5a3ff]"
                          >
                            Extract: {field}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[8px] border border-hairline bg-surface p-5">
                      <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                        <ShieldAlert className="h-4 w-4 text-[#e53935] dark:text-[#f87171]" />
                        <span>Human Escalation Guardrails</span>
                      </div>
                      <ul className="mt-3 space-y-2 text-[12.5px] text-ink-secondary">
                        {selected.escalation_rules.map((rule) => (
                          <li
                            key={rule}
                            className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-ink"
                          >
                            {rule}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === "test" && (
                  <div className="mx-auto flex max-w-3xl flex-col rounded-[8px] border border-hairline bg-surface">
                    <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[#7370ff] dark:text-[#a5a3ff]" />
                        <span className="text-[14px] font-semibold text-ink">
                          Test {selected.name}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted">
                        Sandbox · Zero live send
                      </span>
                    </div>

                    <div className="min-h-[300px] max-h-[420px] flex-1 space-y-3 overflow-y-auto bg-canvas p-4">
                      {testHistory.length === 0 ? (
                        <div className="rounded-[8px] border border-dashed border-hairline bg-surface p-4 text-[12.5px] text-ink-secondary">
                          Test how <strong>{selected.name}</strong> qualifies leads, updates
                          Lifecycle stages, or escalates refund inquiries before publishing.
                        </div>
                      ) : (
                        testHistory.map((item, idx) => (
                          <div
                            key={idx}
                            className={`flex flex-col ${
                              item.role === "user" ? "items-end" : "items-start"
                            }`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                                item.role === "user"
                                  ? "bg-[#1a73ff] text-white"
                                  : "border border-[#d3d2ff] dark:border-[#3a3875] bg-[#f0f0ff] dark:bg-[#212040] text-ink"
                              }`}
                            >
                              <p>{item.text}</p>
                              {item.meta && (
                                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-black/10 pt-1.5 font-mono text-[10.5px]">
                                  <span className="text-[#7370ff] dark:text-[#a5a3ff]">
                                    Confidence: {item.meta.confidence}%
                                  </span>
                                  {item.meta.shouldEscalate && (
                                    <span className="rounded bg-[#ffebee] dark:bg-[#36191b] px-1.5 py-0.5 text-[#e53935] dark:text-[#f87171]">
                                      Handoff Triggered
                                    </span>
                                  )}
                                  {item.meta.suggestBookingCard && (
                                    <span className="rounded bg-surface px-1.5 py-0.5 text-[#1a73ff] dark:text-[#60a5fa]">
                                      + Booking Card
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form onSubmit={handleRunTest} className="border-t border-hairline p-3">
                      <div className="flex gap-2">
                        <input
                          value={testInput}
                          onChange={(e) => setTestInput(e.target.value)}
                          placeholder="Type a simulated customer message..."
                          className="flex-1 rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[12.5px] outline-none focus:border-[#7370ff] focus:bg-surface"
                        />
                        <button
                          type="submit"
                          disabled={testing}
                          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#7370ff] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#5e5be6]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>Test</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-[13px] text-ink-secondary">
              Loading AI Agents...
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
