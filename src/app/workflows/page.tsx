"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, GitBranch, Plus, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Workflow } from "@/lib/types";

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const [name, setName] = useState("");
  const [trigger, setTrigger] =
    useState<Workflow["trigger_type"]>("inbound_message");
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

  return (
    <AppShell
      title="Workflows & Routing"
      subtitle="Clean 3-step automations (Trigger → Condition → Action) with zero spaghetti charts"
      actions={
        <button
          type="button"
          onClick={() => setShowBuilder((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-brand px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Automation</span>
        </button>
      }
    >
      <div className="space-y-4 p-4 lg:p-6">
        {showBuilder && (
          <form
            onSubmit={handleCreate}
            className="grid gap-3 rounded-xl border border-hairline bg-surface p-4 md:grid-cols-2 lg:grid-cols-5"
          >
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rule name *"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
            />
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as Workflow["trigger_type"])}
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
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
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
            />
            <input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="Action (e.g. Assign Maya AI)"
              className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-brand px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1d66a7]"
            >
              Deploy Rule
            </button>
          </form>
        )}

        <div className="space-y-3">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="rounded-xl border border-hairline bg-surface p-4 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-emerald-brand" />
                    <h2 className="font-display text-[15px] font-semibold text-ink">
                      {wf.name}
                    </h2>
                    <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10px] text-ink-muted tabular-nums">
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
                      ? "bg-[#e9f3fc] text-emerald-brand ring-1 ring-[#bddaf4]"
                      : "bg-subtle text-ink-muted"
                  }`}
                >
                  {wf.active ? "ACTIVE" : "PAUSED"}
                </button>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                {wf.steps.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="rounded-lg border border-hairline bg-canvas px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-brand">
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
      </div>
    </AppShell>
  );
}
