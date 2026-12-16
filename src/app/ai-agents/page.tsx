"use client";

import { useCallback, useEffect, useState } from "react";
import { Bot, Check, Play, Plus, ShieldAlert, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { AIAgent, PlaybookType } from "@/lib/types";
import type { AIResponseResult } from "@/lib/ai-engine";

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
  const [kbDraft, setKbDraft] = useState("");
  const [welcomeDraft, setWelcomeDraft] = useState("");
  const [toneDraft, setToneDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  // Sandbox state
  const [testInput, setTestInput] = useState(
    "We have 4,000 monthly WhatsApp contacts and want to book a demo."
  );
  const [testHistory, setTestHistory] = useState<
    Array<{ role: "user" | "agent"; text: string; meta?: AIResponseResult }>
  >([]);
  const [testing, setTesting] = useState(false);

  const loadAgents = useCallback(async (selectId?: string) => {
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
  }, [selectedId]);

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
    <AppShell
      title="Plug-and-Play AI Agents"
      subtitle="Deploy in 5 minutes with pre-built playbooks and live sandbox testing"
    >
      <div className="space-y-5 p-4 lg:p-6">
        {/* 1-Click Playbook Templates */}
        <section className="rounded-xl border border-hairline bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[14px] font-semibold text-ink">
                1-Click Industry Playbooks
              </h2>
              <p className="text-[12px] text-ink-muted">
                Skip complex flowchart planning — launch a ready-to-run WhatsApp AI agent instantly.
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {PLAYBOOK_PRESETS.map((preset) => (
              <button
                key={preset.type}
                type="button"
                onClick={() => handleDeployPreset(preset)}
                className="flex items-center justify-between rounded-lg border border-hairline bg-canvas px-3.5 py-2.5 text-left transition-colors hover:border-emerald-brand hover:bg-[#edf5fd]"
              >
                <div>
                  <div className="text-[13px] font-semibold text-ink">{preset.label}</div>
                  <div className="text-[11px] text-ink-muted">{preset.tone}</div>
                </div>
                <Plus className="h-4 w-4 shrink-0 text-emerald-brand" />
              </button>
            ))}
          </div>
        </section>

        {/* Agent List + Editor + Live Sandbox */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Agent Roster */}
          <div className="space-y-2 lg:col-span-3">
            {agents.map((agent) => (
              <div
                key={agent.id}
                onClick={() => handleSelect(agent)}
                className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                  agent.id === selectedId
                    ? "border-emerald-brand bg-[#edf5fd]"
                    : "border-hairline bg-surface hover:bg-canvas"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 shrink-0 text-emerald-brand" />
                    <span className="font-display text-[13px] font-semibold text-ink">
                      {agent.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleActive(agent);
                    }}
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                      agent.active
                        ? "bg-emerald-brand text-white"
                        : "bg-subtle text-ink-muted"
                    }`}
                  >
                    {agent.active ? "ON" : "OFF"}
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums">
                  <span>{agent.resolution_rate}% resolved</span>
                  <span>{agent.conversations_handled} chats</span>
                </div>
              </div>
            ))}
          </div>

          {/* Center: Knowledge Base & Guardrails */}
          {selected && (
            <div className="space-y-4 rounded-xl border border-hairline bg-surface p-4 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <div>
                  <h3 className="font-display text-[15px] font-semibold text-ink">
                    {selected.name}
                  </h3>
                  <p className="text-[11px] text-ink-muted">
                    Playbook: {selected.playbook_type.replace("_", " ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-brand px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
                >
                  {savedToast ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <span>{saving ? "Saving..." : "Save Changes"}</span>
                  )}
                </button>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Tone & Persona
                </label>
                <input
                  value={toneDraft}
                  onChange={(e) => setToneDraft(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Welcome Opener
                </label>
                <input
                  value={welcomeDraft}
                  onChange={(e) => setWelcomeDraft(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Knowledge Base (Plain Text / FAQs / Pricing)
                </label>
                <textarea
                  rows={6}
                  value={kbDraft}
                  onChange={(e) => setKbDraft(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas p-3 text-[12.5px] leading-relaxed outline-none focus:border-emerald-brand"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <ShieldAlert className="h-3.5 w-3.5 text-terracotta" />
                  <span>Human Escalation Guardrails</span>
                </div>
                <ul className="space-y-1 text-[12px] text-ink-secondary">
                  {selected.escalation_rules.map((rule) => (
                    <li
                      key={rule}
                      className="rounded-md border border-hairline bg-canvas px-2.5 py-1.5"
                    >
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Right: Live Sandbox */}
          {selected && (
            <div className="flex flex-col rounded-xl border border-hairline bg-surface lg:col-span-4">
              <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-brand" />
                  <h3 className="font-display text-[14px] font-semibold text-ink">
                    Live Test Sandbox
                  </h3>
                </div>
                <span className="font-mono text-[10px] text-ink-muted">Zero live send</span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-canvas p-4 min-h-[280px] max-h-[420px]">
                {testHistory.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-hairline bg-surface p-4 text-[12px] text-ink-muted">
                    Test how <strong>{selected.name}</strong> handles pricing questions, demo booking,
                    or refund escalations before enabling it on live WhatsApp traffic.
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
                        className={`max-w-[90%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed ${
                          item.role === "user"
                            ? "bg-rail text-white"
                            : "border border-[#bddaf4] bg-[#e9f3fc] text-ink"
                        }`}
                      >
                        <p>{item.text}</p>
                        {item.meta && (
                          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-black/10 pt-1.5 font-mono text-[10px]">
                            <span className="text-emerald-brand">
                              Confidence: {item.meta.confidence}%
                            </span>
                            {item.meta.shouldEscalate && (
                              <span className="rounded bg-[#fdf0ea] px-1.5 py-0.5 text-terracotta">
                                Handoff Triggered
                              </span>
                            )}
                            {item.meta.suggestBookingCard && (
                              <span className="rounded bg-surface px-1.5 py-0.5 text-ink">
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
                    className="flex-1 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[12px] outline-none focus:border-emerald-brand"
                  />
                  <button
                    type="submit"
                    disabled={testing}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-brand px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Test</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
