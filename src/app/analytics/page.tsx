"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge } from "@/components/ChannelBadge";
import type { AIAgent, ChannelHealth } from "@/lib/types";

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

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch("/api/analytics", { cache: "no-store" })
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <AppShell
      title="Performance & Revenue Analytics"
      subtitle="Team response speed, AI deflection, pipeline conversion, and unit economics"
    >
      <div className="space-y-6 p-4 lg:p-6">
        {data ? (
          <>
            {/* Asymmetric Hero Strip */}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="flex flex-col justify-between rounded-xl border border-hairline bg-rail p-5 text-white lg:col-span-5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8dc2f0]">
                    Platform Economics · TTM
                  </div>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="font-mono text-[32px] font-semibold tabular-nums">
                      ${(data.summary.ttmRevenueUsd / 1000).toFixed(0)}k
                    </span>
                    <span className="text-[13px] text-[#b4c8de]">TTM Revenue</span>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#8ba5c0]">TTM PROFIT</div>
                    <div className="text-[18px] font-semibold text-[#76bdf6]">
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
                <div className="rounded-xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium text-ink-muted">Median FRT</div>
                  <div className="mt-2 font-mono text-[26px] font-semibold text-ink tabular-nums">
                    {data.summary.medianFirstResponseSecs}s
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-brand">AI-assisted instant</div>
                </div>
                <div className="rounded-xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium text-ink-muted">AI Resolution</div>
                  <div className="mt-2 font-mono text-[26px] font-semibold text-emerald-brand tabular-nums">
                    {data.summary.aiResolutionRate}%
                  </div>
                  <div className="mt-1 text-[11px] text-ink-muted">Without human handoff</div>
                </div>
                <div className="rounded-xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium text-ink-muted">CSAT Score</div>
                  <div className="mt-2 font-mono text-[26px] font-semibold text-ink tabular-nums">
                    {data.summary.avgCsat}/5
                  </div>
                  <div className="mt-1 text-[11px] text-ink-muted">Post-chat surveys</div>
                </div>
                <div className="rounded-xl border border-hairline bg-surface p-4">
                  <div className="text-[11px] font-medium text-ink-muted">Active Pipeline</div>
                  <div className="mt-2 font-mono text-[26px] font-semibold text-ink tabular-nums">
                    ${(data.summary.pipelineValue / 1000).toFixed(1)}k
                  </div>
                  <div className="mt-1 text-[11px] text-ink-muted">
                    {data.summary.bookedCount} booked calls
                  </div>
                </div>
              </div>
            </div>

            {/* Funnel & Channel Breakdown */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-hairline bg-surface p-5">
                <h2 className="font-display text-[15px] font-semibold text-ink">
                  Lifecycle Conversion & Value
                </h2>
                <div className="mt-4 space-y-3">
                  {data.stages.map((s) => {
                    const pct = Math.min(
                      100,
                      Math.round((s.count / Math.max(1, data.summary.totalContacts)) * 100)
                    );
                    return (
                      <div key={s.lifecycle_stage} className="space-y-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-medium capitalize text-ink">
                            {s.lifecycle_stage.replace("_", " ")}
                          </span>
                          <span className="font-mono text-ink-secondary tabular-nums">
                            {s.count} contacts · ${s.value.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-emerald-brand"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-hairline bg-surface p-5">
                <h2 className="font-display text-[15px] font-semibold text-ink">
                  Channel Throughput Today
                </h2>
                <div className="mt-4 divide-y divide-hairline">
                  {data.channels.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between py-2.5 text-[12.5px]"
                    >
                      <div className="flex items-center gap-2.5">
                        <ChannelBadge channel={ch.id} />
                        <span className="text-ink-muted">{ch.account_label}</span>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-[12px] tabular-nums">
                        <span className="font-semibold text-ink">{ch.messages_today} msgs</span>
                        <span className="text-ink-muted">{ch.latency_ms}ms</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="p-8 text-center text-[13px] text-ink-muted">Loading analytics...</div>
        )}
      </div>
    </AppShell>
  );
}
