"use client";

import { useEffect, useState } from "react";
import { BarChart3, Bot, GitBranch, MessageSquare, Radio, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge } from "@/components/ChannelBadge";
import type { AIAgent, ChannelHealth } from "@/lib/types";

type ReportTab = "overview" | "lifecycle" | "agents" | "channels";

interface AnalyticsData {
  summary: {
    totalContacts: number;
    totalConversations: number;
    aiHandledCount: number;
    aiResolutionRate: number;
    medianFirstResponseSecs: number;
    avgCsat: number;
    pipelineValue: number;
    bookedCount: number;
    ttmRevenueUsd: number;
    ttmProfitUsd: number;
    profitMarginPct: number;
  };
  stages: Array<{ lifecycle_stage: string; count: number; value: number }>;
  channels: ChannelHealth[];
  agents: AIAgent[];
}

const REPORT_NAV: Array<{ id: ReportTab; label: string; icon: typeof BarChart3 }> = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "lifecycle", label: "Lifecycle Trends", icon: TrendingUp },
  { id: "agents", label: "AI & Agents", icon: Bot },
  { id: "channels", label: "Channels & SLA", icon: Radio },
];

export default function AnalyticsPage() {
  const [tab, setTab] = useState<ReportTab>("overview");
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <AppShell title="Reports" hideHeader>
      <div className="flex h-full w-full overflow-hidden bg-surface">
        {/* Left Respond.io Reports Sub-Sidebar (205px) */}
        <aside className="hidden w-[205px] shrink-0 flex-col border-r border-hairline bg-surface pt-3 md:flex">
          <div className="px-4 pb-3">
            <span className="text-[15px] font-semibold text-ink">Reports</span>
          </div>

          <div className="space-y-0.5 px-2.5">
            {REPORT_NAV.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex h-8 w-full items-center gap-2 rounded-[6px] px-2.5 text-[13px] transition-colors ${
                    active
                      ? "bg-[#eef4ff] dark:bg-[#1a2842] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Reports Content */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 pt-3">
            <div className="flex items-center gap-6">
              <div className="pb-2.5">
                <h1 className="text-[16px] font-semibold text-ink">
                  {REPORT_NAV.find((r) => r.id === tab)?.label}
                </h1>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
                {REPORT_NAV.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(item.id)}
                      className={`relative px-3 pb-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        active ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary hover:text-ink"
                      }`}
                    >
                      {item.label}
                      {active && (
                        <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto bg-canvas p-6">
            {data ? (
              <>
                {(tab === "overview" || tab === "lifecycle") && (
                  <>
                    {/* Top Metric Strip */}
                    <div className="grid gap-4 lg:grid-cols-12">
                      <div className="flex flex-col justify-between rounded-[8px] border border-hairline bg-[#282e35] p-5 text-white lg:col-span-5 dark:bg-[#1b222d]">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8dc2f0]">
                            Platform Economics · TTM
                          </div>
                          <div className="mt-2 flex items-baseline gap-3">
                            <span className="font-mono text-[30px] font-semibold tabular-nums">
                              ${(data.summary.ttmRevenueUsd / 1000).toFixed(0)}k
                            </span>
                            <span className="text-[13px] text-[#b4c8de]">TTM Revenue</span>
                          </div>
                        </div>
                        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 font-mono tabular-nums">
                          <div>
                            <div className="text-[10px] text-[#8ba5c0]">TTM PROFIT</div>
                            <div className="text-[18px] font-semibold text-[#75b8ff]">
                              ${(data.summary.ttmProfitUsd / 1000).toFixed(0)}k
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-[#8ba5c0]">PROFIT MARGIN</div>
                            <div className="text-[18px] font-semibold text-white">
                              {data.summary.profitMarginPct}%
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
                        <div className="rounded-[8px] border border-hairline bg-surface p-4">
                          <div className="text-[11.5px] font-medium text-ink-secondary">Median FRT</div>
                          <div className="mt-2 font-mono text-[24px] font-semibold text-ink tabular-nums">
                            {data.summary.medianFirstResponseSecs}s
                          </div>
                          <div className="mt-1 text-[11px] text-[#1a73ff] dark:text-[#60a5fa]">AI-assisted</div>
                        </div>
                        <div className="rounded-[8px] border border-hairline bg-surface p-4">
                          <div className="text-[11.5px] font-medium text-ink-secondary">
                            AI Resolution
                          </div>
                          <div className="mt-2 font-mono text-[24px] font-semibold text-[#7370ff] dark:text-[#a5a3ff] tabular-nums">
                            {data.summary.aiResolutionRate}%
                          </div>
                          <div className="mt-1 text-[11px] text-ink-secondary">Zero handoff</div>
                        </div>
                        <div className="rounded-[8px] border border-hairline bg-surface p-4">
                          <div className="text-[11.5px] font-medium text-ink-secondary">CSAT Score</div>
                          <div className="mt-2 font-mono text-[24px] font-semibold text-ink tabular-nums">
                            {data.summary.avgCsat}/5
                          </div>
                          <div className="mt-1 text-[11px] text-ink-secondary">Post-chat</div>
                        </div>
                        <div className="rounded-[8px] border border-hairline bg-surface p-4">
                          <div className="text-[11.5px] font-medium text-ink-secondary">
                            Active Pipeline
                          </div>
                          <div className="mt-2 font-mono text-[24px] font-semibold text-[#1f8a4c] dark:text-[#4ade80] tabular-nums">
                            ${(data.summary.pipelineValue / 1000).toFixed(1)}k
                          </div>
                          <div className="mt-1 text-[11px] text-ink-secondary">
                            {data.summary.bookedCount} booked calls
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Lifecycle Funnel */}
                    <div className="rounded-[8px] border border-hairline bg-surface p-5">
                      <div className="flex items-center gap-2">
                        <GitBranch className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                        <h2 className="text-[15px] font-semibold text-ink">
                          Lifecycle Conversion & Deal Value
                        </h2>
                      </div>
                      <div className="mt-4 space-y-3">
                        {data.stages.map((s) => {
                          const pct = Math.min(
                            100,
                            Math.round((s.count / Math.max(1, data.summary.totalContacts)) * 100)
                          );
                          return (
                            <div key={s.lifecycle_stage} className="space-y-1">
                              <div className="flex items-center justify-between text-[12.5px]">
                                <span className="font-medium capitalize text-ink">
                                  {s.lifecycle_stage.replace("_", " ")}
                                </span>
                                <span className="font-mono text-ink-secondary tabular-nums">
                                  {s.count} contacts · ${s.value.toLocaleString()}
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                                <div
                                  className="h-full rounded-full bg-[#1a73ff]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {(tab === "overview" || tab === "agents") && (
                  <div className="rounded-[8px] border border-hairline bg-surface p-5">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-[#7370ff] dark:text-[#a5a3ff]" />
                      <h2 className="text-[15px] font-semibold text-ink">
                        AI Agent Performance
                      </h2>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                      {data.agents.map((ag) => (
                        <div
                          key={ag.id}
                          className="rounded-[8px] border border-hairline bg-canvas p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[13.5px] font-semibold text-ink">
                              {ag.name}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                ag.active
                                  ? "bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff]"
                                  : "bg-subtle text-ink-secondary"
                              }`}
                            >
                              {ag.active ? "Active" : "Paused"}
                            </span>
                          </div>
                          <div className="mt-3 flex items-center justify-between font-mono text-[12px] text-ink-secondary tabular-nums">
                            <span>{ag.resolution_rate}% resolution</span>
                            <span>{ag.conversations_handled} chats</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(tab === "overview" || tab === "channels") && (
                  <div className="rounded-[8px] border border-hairline bg-surface p-5">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                      <h2 className="text-[15px] font-semibold text-ink">
                        Channel Throughput & Latency Today
                      </h2>
                    </div>
                    <div className="mt-4 divide-y divide-hairline">
                      {data.channels.map((ch) => (
                        <div
                          key={ch.id}
                          className="flex items-center justify-between py-2.5 text-[12.5px]"
                        >
                          <div className="flex items-center gap-2.5">
                            <ChannelBadge channel={ch.id} />
                            <span className="text-ink-secondary">{ch.account_label}</span>
                          </div>
                          <div className="flex items-center gap-4 font-mono text-[12px] tabular-nums">
                            <span className="font-semibold text-ink">
                              {ch.messages_today} msgs
                            </span>
                            <span className="text-ink-secondary">{ch.latency_ms}ms</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-[8px] border border-hairline bg-surface p-8 text-center text-[13px] text-ink-secondary">
                Loading reports...
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
