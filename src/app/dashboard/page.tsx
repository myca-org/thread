"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  MessageCircle,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge, formatRelativeTime } from "@/components/ChannelBadge";
import type { ChannelType, LifecycleStage } from "@/lib/types";
import { ROOT_SITE_URL } from "@/lib/urls";

type RangeKey = "today" | "7d" | "30d";

interface TimelinePoint {
  label: string;
  people: number;
  activity: number;
  revenue: number;
  channelEvent?: ChannelType;
}

interface DashboardData {
  range: RangeKey;
  workspace: {
    name: string;
    planName: string;
    monthlyPriceUsd: number;
    accountPaused: boolean;
  };
  kpis: {
    people: number;
    peopleDelta: string;
    revenue: number;
    revenueDelta: string;
    messages: number;
    messagesDelta: string;
    conversionRate: number;
    bookedCount: number;
    aiHandledPct: number;
    medianFrt: string;
  };
  timeline: TimelinePoint[];
  realtime: {
    activeLast30m: number;
    bars: number[];
  };
  experienceScore: {
    score: number;
    label: string;
    healthyChannels: number;
    totalChannels: number;
    avgCsat: number;
  };
  channelAttribution: Array<{
    id: ChannelType;
    name: string;
    status: string;
    latencyMs: number;
    messages: number;
    revenue: number;
    sharePct: number;
  }>;
  recentContacts: Array<{
    id: string;
    name: string;
    company: string | null;
    channel: ChannelType;
    conversationId: string | null;
    dealValue: number;
    lifecycleStage: LifecycleStage;
    leadScore: number;
    lastSeenAt: string;
  }>;
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  let path = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

function TimelineChart({ points }: { points: TimelinePoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 920;
  const height = 225;
  const padX = 24;
  const padTop = 30;
  const padBottom = 32;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxActivity = Math.max(1, ...points.map((p) => p.activity));
  const maxPeople = Math.max(1, ...points.map((p) => p.people));
  const maxY = Math.max(maxActivity, maxPeople * 1.45);
  const maxRev = Math.max(1, ...points.map((p) => p.revenue));

  const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW;

  const activityCoords = points.map((p, i) => ({
    x: padX + i * stepX,
    y: padTop + plotH - (p.activity / maxY) * (plotH * 0.88),
  }));

  const peopleCoords = points.map((p, i) => ({
    x: padX + i * stepX,
    y: padTop + plotH - ((p.people * 1.35) / maxY) * (plotH * 0.88),
  }));

  const activityPath = buildSmoothPath(activityCoords);
  const peoplePath = buildSmoothPath(peopleCoords);
  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;
  const activeCoord = hoverIdx !== null ? peopleCoords[hoverIdx] : null;

  return (
    <div className="relative mt-6 select-none">
      {activePoint && activeCoord && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-hairline bg-surface px-3 py-2 text-[11px] shadow-md"
          style={{
            left: `${Math.min(88, Math.max(12, (activeCoord.x / width) * 100))}%`,
          }}
        >
          <div className="font-semibold text-ink">{activePoint.label}</div>
          <div className="mt-1 flex items-center gap-3 tabular-nums text-ink-secondary">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1a73ff]" />
              {activePoint.people} contacts
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#cbd5e1]" />
              {activePoint.activity} msgs
            </span>
            {activePoint.revenue > 0 && (
              <span className="flex items-center gap-1 font-semibold text-[#1f8a4c] dark:text-[#4ade80]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                ${activePoint.revenue.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[205px] w-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <line
          x1={padX}
          y1={padTop + plotH}
          x2={width - padX}
          y2={padTop + plotH}
          className="stroke-[#eef1f5] dark:stroke-[#27303f]"
          strokeWidth="1"
        />

        {points.map((pt, i) => {
          if (!pt.channelEvent) return null;
          const x = padX + i * stepX;
          return (
            <g key={`marker-${pt.label}-${i}`}>
              <line
                x1={x}
                y1={18}
                x2={x}
                y2={padTop + plotH}
                className="stroke-[#e2e7ee] dark:stroke-[#27303f]"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle
                cx={x}
                cy={12}
                r={9.5}
                className="fill-[#f7f9fc] stroke-[#e2e7ee] dark:fill-[#161b22] dark:stroke-[#27303f]"
                strokeWidth="1"
              />
            </g>
          );
        })}

        <path
          d={activityPath}
          fill="none"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="animate-line-draw stroke-[#dfe5ee] dark:stroke-[#334155]"
        />

        <path
          d={peoplePath}
          fill="none"
          stroke="#1a73ff"
          strokeWidth="2.3"
          strokeLinecap="round"
          className="animate-line-draw"
          style={{ animationDelay: "120ms" }}
        />

        {points.map((pt, i) => {
          const x = padX + i * stepX;
          if (pt.revenue <= 0) {
            return (
              <circle
                key={`dot-${i}`}
                cx={x}
                cy={padTop + plotH + 8}
                r={1.6}
                fill="#cdd6e2"
              />
            );
          }
          const barH = Math.max(9, (pt.revenue / maxRev) * 38);
          return (
            <rect
              key={`rev-${i}`}
              x={x - 5.5}
              y={padTop + plotH - barH}
              width={11}
              height={barH}
              rx={5.5}
              fill="#22c55e"
            />
          );
        })}

        {hoverIdx !== null && activeCoord && (
          <g>
            <line
              x1={activeCoord.x}
              y1={padTop}
              x2={activeCoord.x}
              y2={padTop + plotH}
              stroke="#cbd5e1"
              strokeWidth="1"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r={4.5}
              fill="#1a73ff"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}

        {points.map((pt, i) => {
          const x = padX + i * stepX;
          const colW = Math.max(24, stepX);
          return (
            <rect
              key={`hit-${i}`}
              x={x - colW / 2}
              y={0}
              width={colW}
              height={height}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}

        {points.map((pt, i) => {
          const showLabel =
            points.length <= 8 || i === 0 || i === points.length - 1 || i % 2 === 0;
          if (!showLabel) return null;
          const x = padX + i * stepX;
          return (
            <text
              key={`lbl-${i}`}
              x={x}
              y={height - 6}
              textAnchor="middle"
              className="fill-[#8a95a5] text-[10px]"
            >
              {pt.label}
            </text>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-x-0 top-0 h-7">
        {points.map((pt, i) => {
          if (!pt.channelEvent) return null;
          const leftPct = ((padX + i * stepX) / width) * 100;
          return (
            <span
              key={`icon-${i}`}
              style={{ left: `${leftPct}%` }}
              className="absolute top-0.5 -translate-x-1/2"
              title={
                pt.channelEvent === "whatsapp" ? "WhatsApp spike" : "LinkedIn spike"
              }
            >
              {pt.channelEvent === "whatsapp" ? (
                <MessageCircle className="h-3 w-3 text-[#1f8a4c] dark:text-[#4ade80]" />
              ) : pt.channelEvent === "linkedin" ? (
                <Briefcase className="h-3 w-3 text-[#1a73ff] dark:text-[#60a5fa]" />
              ) : (
                <Zap className="h-3 w-3 text-[#fb8c00]" />
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function ExperienceRing({ score }: { score: number }) {
  const size = 56;
  const stroke = 4.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset =
    circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  const ringColor =
    score >= 90 ? "#22c55e" : score >= 70 ? "#fb8c00" : "#e53935";

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-[#e2e7ee] dark:stroke-[#27303f]"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[14px] font-semibold tabular-nums text-ink">
        {score}
      </span>
    </div>
  );
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function DashboardPage() {
  const [range, setRange] = useState<RangeKey>("today");
  const [data, setData] = useState<DashboardData | null>(null);

  const loadDashboard = useCallback(async (selectedRange: RangeKey) => {
    try {
      const res = await fetch(`/api/dashboard?range=${selectedRange}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData((await res.json()) as DashboardData);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard?range=${range}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: DashboardData | null) => {
        if (active && json) {
          setData(json);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [range]);

  const maxRealtimeBar = Math.max(1, ...(data?.realtime.bars ?? [1]));

  return (
    <AppShell
      title="Dashboard"
      hideHeader
      onSimulatedInbound={() => loadDashboard(range)}
    >
      <div className="flex h-full flex-col overflow-hidden bg-surface">
        {/* Respond.io Dashboard Header + Range Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 pt-3">
          <div className="flex items-center gap-6">
            <div className="pb-2.5">
              <h1 className="text-[16px] font-semibold text-ink">Dashboard</h1>
            </div>

            <div className="flex items-center gap-1" role="tablist">
              {(
                [
                  { key: "today", label: "Today" },
                  { key: "7d", label: "Last 7 days" },
                  { key: "30d", label: "Last 30 days" },
                ] as const
              ).map((opt) => {
                const active = range === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRange(opt.key)}
                    className={`relative px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                      active ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {opt.label}
                    {active && (
                      <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pb-2.5">
            <a
              href={ROOT_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-[6px] border border-hairline bg-canvas px-2.5 py-1 text-[12px] font-medium text-ink-secondary hover:text-ink sm:inline-flex"
            >
              <span>MYCA Holding</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <Link
              href="/inbox"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#005ce6]"
            >
              <span>Open Inbox</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-canvas p-5 lg:p-6">
          {data ? (
            <div className="mx-auto max-w-[1200px] space-y-5">
              {/* Main KPI & Timeline Card */}
              <section className="rounded-[10px] border border-hairline bg-surface p-5 lg:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[14px] font-semibold text-ink">
                    {data.workspace.name} · Conversation & Pipeline Pulse
                  </div>
                  <Link
                    href="/settings?tab=channels"
                    className="text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                  >
                    Channel Catalog →
                  </Link>
                </div>

                {/* Inline 6-KPI Strip */}
                <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-start lg:gap-11">
                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary">
                      <span>Contacts</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1a73ff]" />
                    </div>
                    <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-ink tabular-nums">
                      {data.kpis.people.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-medium text-[#1f8a4c] dark:text-[#4ade80]">
                      {data.kpis.peopleDelta}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary">
                      <span>Pipeline</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                    </div>
                    <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-ink tabular-nums">
                      ${data.kpis.revenue.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-medium text-[#1f8a4c] dark:text-[#4ade80]">
                      {data.kpis.revenueDelta}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary">
                      <span>Messages</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#cbd5e1]" />
                    </div>
                    <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-ink tabular-nums">
                      {data.kpis.messages.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-medium text-[#1f8a4c] dark:text-[#4ade80]">
                      {data.kpis.messagesDelta}
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] font-medium text-ink-secondary">Booked CR</div>
                    <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-ink tabular-nums">
                      {data.kpis.conversionRate}%
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {data.kpis.bookedCount} calls
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] font-medium text-ink-secondary">AI Handled</div>
                    <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#7370ff] dark:text-[#a5a3ff] tabular-nums">
                      {data.kpis.aiHandledPct}%
                    </div>
                    <div className="text-[11px] text-[#7370ff] dark:text-[#a5a3ff]">Auto-triaged</div>
                  </div>

                  <div>
                    <div className="text-[12px] font-medium text-ink-secondary">Median FRT</div>
                    <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-ink tabular-nums">
                      {data.kpis.medianFrt}
                    </div>
                    <div className="text-[11px] text-[#1f8a4c] dark:text-[#4ade80]">Instant</div>
                  </div>
                </div>

                <TimelineChart points={data.timeline} />
              </section>

              {/* 2x2 Bento Grid */}
              <section className="grid gap-5 lg:grid-cols-2">
                {/* Realtime 30m */}
                <div className="flex flex-col justify-between rounded-[10px] border border-hairline bg-surface p-5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-ink-secondary">
                      <span className="font-semibold text-ink tabular-nums">
                        {data.realtime.activeLast30m} active
                      </span>{" "}
                      in the last 30m
                    </span>
                    <Link
                      href="/inbox"
                      className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                    >
                      <span>Realtime</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-4 flex h-14 items-end gap-1.5 rounded-[8px] border border-hairline bg-canvas px-4 py-3">
                    {data.realtime.bars.map((val, idx) => {
                      const heightPct = Math.max(
                        18,
                        Math.round((val / maxRealtimeBar) * 100)
                      );
                      const isPeak = val >= maxRealtimeBar * 0.65;
                      return (
                        <div key={idx} className="flex flex-1 flex-col items-center gap-1">
                          <div
                            className={`w-full max-w-[9px] rounded-full transition-all ${
                              isPeak ? "bg-[#1a73ff]" : "bg-[#dbe2ec]"
                            }`}
                            style={{
                              height: `${Math.round(heightPct * 0.34)}px`,
                            }}
                          />
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isPeak ? "bg-[#22c55e]" : "bg-transparent"
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Experience Score */}
                <div className="flex flex-col justify-between rounded-[10px] border border-hairline bg-surface p-5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-ink">Experience Score</span>
                    <Link
                      href="/analytics"
                      className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                    >
                      <span>Reports</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-4 flex items-center gap-4 rounded-[8px] border border-hairline bg-canvas p-4">
                    <ExperienceRing score={data.experienceScore.score} />
                    <div>
                      <div className="text-[15px] font-semibold text-ink">
                        {data.experienceScore.label}
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-ink-secondary">
                        {data.experienceScore.healthyChannels}/
                        {data.experienceScore.totalChannels} channels healthy ·{" "}
                        {data.experienceScore.avgCsat}/5 CSAT
                      </p>
                    </div>
                  </div>
                </div>

                {/* Channel Revenue Attribution */}
                <div className="rounded-[10px] border border-hairline bg-surface p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[12px] font-medium text-ink-secondary">
                        Revenue by Channel
                      </div>
                      <div className="mt-1 flex items-baseline gap-2.5">
                        <span className="text-[22px] font-semibold tabular-nums text-ink">
                          ${data.kpis.revenue.toLocaleString()}
                        </span>
                        <span className="text-[11.5px] font-medium text-[#1f8a4c] dark:text-[#4ade80]">
                          {data.kpis.revenueDelta}
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/settings?tab=channels"
                      className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                    >
                      <span>Channels</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-4 space-y-2 rounded-[8px] border border-hairline bg-canvas p-3">
                    {data.channelAttribution.slice(0, 5).map((ch) => (
                      <div
                        key={ch.id}
                        className="relative flex items-center justify-between overflow-hidden rounded-[6px] bg-surface px-3 py-2 text-[12.5px]"
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-[#e7f7ec] dark:bg-[#113124]"
                          style={{ width: `${Math.max(8, ch.sharePct)}%` }}
                        />
                        <div className="relative z-10 flex items-center gap-2">
                          <ChannelBadge channel={ch.id} />
                          <span className="text-[11px] text-ink-secondary">
                            {ch.messages.toLocaleString()} msgs
                          </span>
                        </div>
                        <span className="relative z-10 font-semibold tabular-nums text-ink">
                          {ch.revenue > 0 ? `$${ch.revenue.toLocaleString()}` : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Contact Profiles */}
                <div className="rounded-[10px] border border-hairline bg-surface p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[12px] font-medium text-ink-secondary">
                        Recent Contact Profiles
                      </div>
                      <div className="mt-1 flex items-baseline gap-2.5">
                        <span className="text-[22px] font-semibold tabular-nums text-ink">
                          {data.kpis.people}
                        </span>
                        <span className="text-[11.5px] font-medium text-[#1a73ff] dark:text-[#60a5fa]">
                          {data.kpis.conversionRate}% booked CR
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/contacts"
                      className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                    >
                      <span>Contacts</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-4 divide-y divide-hairline rounded-[8px] border border-hairline bg-canvas px-3.5">
                    {data.recentContacts.slice(0, 5).map((contact) => (
                      <Link
                        key={contact.id}
                        href={contact.conversationId ? "/inbox" : "/contacts"}
                        className="flex items-center justify-between py-2.5 text-[12.5px] transition-colors hover:opacity-80"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#dceaff] dark:bg-[#1e3152] text-[10.5px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                            {getInitials(contact.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-ink">
                              {contact.name}
                            </div>
                            {contact.company && (
                              <div className="truncate text-[11px] text-ink-secondary">
                                {contact.company}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <ChannelBadge channel={contact.channel} compact />
                          <span
                            className={`w-16 text-right font-semibold tabular-nums ${
                              contact.dealValue > 0 ? "text-[#1f8a4c] dark:text-[#4ade80]" : "text-ink-muted"
                            }`}
                          >
                            ${contact.dealValue.toLocaleString()}
                          </span>
                          <span className="w-8 text-right text-[11px] text-ink-muted tabular-nums">
                            {formatRelativeTime(contact.lastSeenAt)}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          ) : (
            <div className="rounded-[10px] border border-hairline bg-surface p-10 text-center text-[13px] text-ink-secondary">
              Loading dashboard...
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
