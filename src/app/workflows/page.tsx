"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, GitBranch, Plus, Sparkles, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Workflow } from "@/lib/types";

type WorkflowTab = "all" | "templates";

const WORKFLOW_TEMPLATES: Array<{
  name: string;
  trigger: Workflow["trigger_type"];
  condition: string;
  action: string;
  description: string;
}> = [
  {
    name: "WhatsApp Lead Qualification + AI",
    trigger: "inbound_message",
    condition: "Channel = WhatsApp & Lifecycle = New Lead",
    action: "Assign Nova AI Agent & extract budget",
    description: "Greet new WhatsApp leads within 3 seconds and qualify automatically.",
  },
  {
    name: "24h Meta Window Auto-Nudge",
    trigger: "window_expiring",
    condition: "Window remaining < 2 hours",
    action: "Send Check-in Template or Notify Assignee",
    description: "Prevent silent 24h Meta window expiration on active sales threads.",
  },
  {
    name: "Booked Call Slack & HubSpot Sync",
    trigger: "stage_changed",
    condition: "Lifecycle moved to Booked",
    action: "Update HubSpot Deal + Send Calendar Reminder",
    description: "Sync booked appointments directly into CRM pipeline and notify team.",
  },
];

export default function WorkflowsPage() {
  const [tab, setTab] = useState<WorkflowTab>("all");
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState<Workflow["trigger_type"]>("inbound_message");
  const [condition, setCondition] = useState("");
  const [action, setAction] = useState("");

  const loadWorkflows = useCallback(async () => {
    const res = await fetch("/api/workflows", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { workflows: Workflow[] };
    setWorkflows(data.workflows);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/workflows", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { workflows: Workflow[] } | null) => {
        if (active && data) setWorkflows(data.workflows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (wf: Workflow) => {
    await fetch("/api/workflows", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: wf.id, active: !wf.active }),
    });
    await loadWorkflows();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: `${condition || "All matching contacts"} -> ${action || "Notify team"}`,
        trigger_type: trigger,
        condition_summary: condition || "All inbound contacts",
        action_summary: action || "Assign AI qualifier & tag",
      }),
    });
    setName("");
    setCondition("");
    setAction("");
    setShowBuilder(false);
    await loadWorkflows();
  };

  const handleUseTemplate = async (tpl: (typeof WORKFLOW_TEMPLATES)[number]) => {
    await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: tpl.name,
        description: tpl.description,
        trigger_type: tpl.trigger,
        condition_summary: tpl.condition,
        action_summary: tpl.action,
      }),
    });
    setTab("all");
    await loadWorkflows();
  };

  return (
    <AppShell title="Workflows" hideHeader>
      <div className="flex h-full flex-col overflow-hidden bg-surface">
        {/* Respond.io Workflows Header & Underline Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 pt-3">
          <div className="flex items-center gap-6">
            <div className="pb-2.5">
              <h1 className="text-[16px] font-semibold text-ink">Workflows</h1>
            </div>

            <div className="flex items-center gap-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "all"}
                onClick={() => setTab("all")}
                className={`relative px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                  tab === "all" ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary hover:text-ink"
                }`}
              >
                All Workflows ({workflows.length})
                {tab === "all" && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "templates"}
                onClick={() => setTab("templates")}
                className={`relative px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                  tab === "templates"
                    ? "text-[#1a73ff] dark:text-[#60a5fa]"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Workflow Templates
                {tab === "templates" && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                )}
              </button>
            </div>
          </div>

          <div className="pb-2.5">
            <button
              type="button"
              onClick={() => {
                setTab("all");
                setShowBuilder((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#005ce6]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Workflow</span>
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-canvas p-6">
          {showBuilder && tab === "all" && (
            <form
              onSubmit={handleCreate}
              className="grid gap-3 rounded-[8px] border border-hairline bg-surface p-4 md:grid-cols-2 lg:grid-cols-5"
            >
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Workflow name *"
                className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
              />
              <select
                value={trigger}
                onChange={(e) => setTrigger(e.target.value as Workflow["trigger_type"])}
                className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
              >
                <option value="inbound_message">On Inbound Message</option>
                <option value="window_expiring">24h Window Expiring</option>
                <option value="stage_changed">Lifecycle Stage Changed</option>
                <option value="conversation_closed">Thread Resolved</option>
              </select>
              <input
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder="Condition (e.g. Channel = WhatsApp)"
                className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
              />
              <input
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="Action (e.g. Assign Nova AI)"
                className="rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff]"
              />
              <button
                type="submit"
                className="rounded-[6px] bg-[#1a73ff] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#005ce6]"
              >
                Publish Workflow
              </button>
            </form>
          )}

          {tab === "all" ? (
            <div className="space-y-3">
              {workflows.map((wf) => (
                <div
                  key={wf.id}
                  className="rounded-[8px] border border-hairline bg-surface p-4 transition-colors hover:border-[#bdd7ff] dark:hover:border-[#3b598a]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <GitBranch className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                        <h2 className="text-[14.5px] font-semibold text-ink">{wf.name}</h2>
                        <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10.5px] text-ink-secondary tabular-nums">
                          {wf.runs_count} runs
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-ink-secondary">{wf.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggle(wf)}
                      className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                        wf.active
                          ? "bg-[#e7f7ec] dark:bg-[#113124] text-[#1f8a4c] dark:text-[#4ade80] ring-1 ring-[#b7e4c7]"
                          : "bg-subtle text-ink-muted"
                      }`}
                    >
                      {wf.active ? "PUBLISHED" : "PAUSED"}
                    </button>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    {wf.steps.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="rounded-[6px] border border-hairline bg-canvas px-3 py-2">
                          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#1a73ff] dark:text-[#60a5fa]">
                            <Zap className="h-3 w-3" />
                            <span>{step.label}</span>
                          </div>
                          <div className="mt-0.5 text-[12px] text-ink">{step.detail}</div>
                        </div>
                        {idx < wf.steps.length - 1 && (
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {WORKFLOW_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.name}
                  className="flex flex-col justify-between rounded-[8px] border border-hairline bg-surface p-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <Sparkles className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                      <span>{tpl.name}</span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary">
                      {tpl.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUseTemplate(tpl)}
                    className="mt-4 w-full rounded-[6px] border border-[#1a73ff] bg-surface py-1.5 text-[12px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] hover:bg-[#eef4ff] dark:hover:bg-[#1a2842]"
                  >
                    Use Template
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
