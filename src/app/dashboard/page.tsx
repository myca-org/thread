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
import { ThreadLogo } from "@/components/ThreadLogo";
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
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-[#ededf0] bg-white px-3 py-2 text-[11px] shadow-md"
          style={{
            left: `${Math.min(88, Math.max(12, (activeCoord.x / width) * 100))}%`,
          }}
        >
          <div className="font-semibold text-[#111216]">{activePoint.label}</div>
          <div className="mt-1 flex items-center gap-3 tabular-nums text-[#52525b]">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#247bc7]" />
              {activePoint.people} contacts
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d4d4d8]" />
              {activePoint.activity} msgs
            </span>
            {activePoint.revenue > 0 && (
              <span className="flex items-center gap-1 font-semibold text-[#16a34a]">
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
          stroke="#f1f1f4"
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
                stroke="#e4e4e7"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle
                cx={x}
                cy={12}
                r={9.5}
                fill="#fafafa"
                stroke="#e4e4e7"
                strokeWidth="1"
              />
            </g>
          );
        })}

        <path
          d={activityPath}
          fill="none"
          stroke="#e4e4e7"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="animate-line-draw"
        />

        <path
          d={peoplePath}
          fill="none"
          stroke="#247bc7"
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
                fill="#d4d4d8"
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
              fill="#247bc7"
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
            points.length <= 8 ||
            i === 0 ||
            i === points.length - 1 ||
            i % 2 === 0;
          if (!showLabel) return null;
          const x = padX + i * stepX;
          return (
            <text
              key={`lbl-${i}`}
              x={x}
              y={height - 6}
              textAnchor="middle"
              className="fill-[#a1a1aa] text-[10px]"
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
                pt.channelEvent === "whatsapp"
                  ? "WhatsApp spike"
                  : "LinkedIn spike"
              }
            >
              {pt.channelEvent === "whatsapp" ? (
                <MessageCircle className="h-3 w-3 text-[#16a34a]" />
              ) : pt.channelEvent === "linkedin" ? (
                <Briefcase className="h-3 w-3 text-[#247bc7]" />
              ) : (
                <Zap className="h-3 w-3 text-[#eab308]" />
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
    score >= 90 ? "#22c55e" : score >= 70 ? "#eab308" : "#ef4444";

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ececf0"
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
      <span className="absolute text-[14px] font-semibold tabular-nums text-[#111216]">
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
      subtitle="Revenue-first overview of contacts, messaging activity, and AI resolution"
      onSimulatedInbound={() => loadDashboard(range)}
      actions={
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-full bg-[#f4f4f6] p-0.5 text-[11.5px] font-medium">
            {(
              [
                { key: "today", label: "Today" },
                { key: "7d", label: "7D" },
                { key: "30d", label: "30D" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`rounded-full px-3 py-1 transition-colors ${
                  range === opt.key
                    ? "bg-white font-semibold text-[#111216] shadow-xs"
                    : "text-[#71717a] hover:text-[#111216]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Link
            href="/inbox"
            className="hidden items-center gap-1 rounded-full bg-[#247bc7] px-3.5 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-[#1d66a7] sm:inline-flex"
          >
            <span>Open Inbox</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      <div className="mx-auto max-w-[1120px] space-y-5 p-4 lg:p-7">
        {data ? (
          <>
            {/* Main Clean White Overview Card matching Landing Aesthetic */}
            <section className="rounded-[22px] border border-[#ededf0] bg-white p-6 lg:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ThreadLogo variant="tile" className="h-6 w-6 shrink-0" />
                  <span className="text-[14px] font-semibold text-[#111216]">
                    {data.workspace.name}
                  </span>
                  <span className="rounded-full bg-[#f4f4f6] px-2.5 py-0.5 text-[11px] font-medium text-[#71717a]">
                    {range === "today"
                      ? "Today"
                      : range === "7d"
                      ? "Last 7 days"
                      : "Last 30 days"}
                  </span>
                </div>

                <a
                  href={ROOT_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#ededf0] bg-[#fafafa] px-3 py-1 text-[11.5px] font-medium text-[#52525b] transition-colors hover:bg-[#f4f4f6] hover:text-[#111216]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#247bc7]" />
                  <span>MYCA Parent</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>

              {/* Inline 6-KPI Strip */}
              <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-start lg:gap-11">
                <div>
                  <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#71717a]">
                    <span>Contacts</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#247bc7]" />
                  </div>
                  <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#111216] tabular-nums">
                    {data.kpis.people.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-medium text-[#16a34a]">
                    {data.kpis.peopleDelta}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#71717a]">
                    <span>Pipeline</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                  </div>
                  <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#111216] tabular-nums">
                    ${data.kpis.revenue.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-medium text-[#16a34a]">
                    {data.kpis.revenueDelta}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#71717a]">
                    <span>Messages</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#d4d4d8]" />
                  </div>
                  <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#111216] tabular-nums">
                    {data.kpis.messages.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-medium text-[#16a34a]">
                    {data.kpis.messagesDelta}
                  </div>
                </div>

                <div>
                  <div className="text-[11.5px] font-medium text-[#71717a]">
                    Booked CR
                  </div>
                  <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#111216] tabular-nums">
                    {data.kpis.conversionRate}%
                  </div>
                  <div className="text-[11px] text-[#a1a1aa]">
                    {data.kpis.bookedCount} calls
                  </div>
                </div>

                <div>
                  <div className="text-[11.5px] font-medium text-[#71717a]">
                    AI Handled
                  </div>
                  <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#111216] tabular-nums">
                    {data.kpis.aiHandledPct}%
                  </div>
                  <div className="text-[11px] text-[#247bc7]">Auto-triaged</div>
                </div>

                <div>
                  <div className="text-[11.5px] font-medium text-[#71717a]">
                    Median FRT
                  </div>
                  <div className="mt-0.5 text-[22px] font-semibold tracking-tight text-[#111216] tabular-nums">
                    {data.kpis.medianFrt}
                  </div>
                  <div className="text-[11px] text-[#16a34a]">Instant</div>
                </div>
              </div>

              <TimelineChart points={data.timeline} />
            </section>

            {/* 2x2 Bento Grid matching Landing Page Cards */}
            <section className="grid gap-5 lg:grid-cols-2">
              {/* Realtime 30m */}
              <div className="flex flex-col justify-between rounded-[22px] border border-[#ededf0] bg-white p-6">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#71717a]">
                    <span className="font-semibold text-[#111216] tabular-nums">
                      {data.realtime.activeLast30m} active
                    </span>{" "}
                    in the last 30m
                  </span>
                  <Link
                    href="/inbox"
                    className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#71717a] transition-colors hover:text-[#111216]"
                  >
                    <span>Realtime</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-5 flex h-14 items-end gap-1.5 rounded-xl border border-[#f1f1f4] bg-[#fafafa] px-4 py-3">
                  {data.realtime.bars.map((val, idx) => {
                    const heightPct = Math.max(
                      18,
                      Math.round((val / maxRealtimeBar) * 100)
                    );
                    const isPeak = val >= maxRealtimeBar * 0.65;
                    return (
                      <div
                        key={idx}
                        className="flex flex-1 flex-col items-center gap-1"
                      >
                        <div
                          className={`w-full max-w-[9px] rounded-full transition-all ${
                            isPeak ? "bg-[#247bc7]" : "bg-[#e4e4e7]"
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
              <div className="flex flex-col justify-between rounded-[22px] border border-[#ededf0] bg-white p-6">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#111216]">
                    Experience Score
                  </span>
                  <Link
                    href="/analytics"
                    className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#71717a] transition-colors hover:text-[#111216]"
                  >
                    <span>Performance</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 flex items-center gap-4 rounded-xl border border-[#f1f1f4] bg-[#fafafa] p-4">
                  <ExperienceRing score={data.experienceScore.score} />
                  <div>
                    <div className="text-[15px] font-semibold text-[#111216]">
                      {data.experienceScore.label}
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[#71717a]">
                      {data.experienceScore.healthyChannels}/
                      {data.experienceScore.totalChannels} channels healthy ·{" "}
                      {data.experienceScore.avgCsat}/5 CSAT
                    </p>
                  </div>
                </div>
              </div>

              {/* Channel Revenue Attribution */}
              <div className="rounded-[22px] border border-[#ededf0] bg-white p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[12px] font-medium text-[#71717a]">
                      Revenue by Channel
                    </div>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span className="text-[24px] font-semibold tabular-nums text-[#111216]">
                        ${data.kpis.revenue.toLocaleString()}
                      </span>
                      <span className="text-[11.5px] font-medium text-[#16a34a]">
                        {data.kpis.revenueDelta}
                      </span>
                    </div>
                  </div>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#71717a] transition-colors hover:text-[#111216]"
                  >
                    <span>Channels</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 space-y-2 rounded-2xl border border-[#f1f1f4] bg-[#fafafa] p-3">
                  {data.channelAttribution.slice(0, 5).map((ch) => (
                    <div
                      key={ch.id}
                      className="relative flex items-center justify-between overflow-hidden rounded-lg bg-white px-3 py-2 text-[12.5px]"
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-[#dcfce7]"
                        style={{ width: `${Math.max(8, ch.sharePct)}%` }}
                      />
                      <div className="relative z-10 flex items-center gap-2">
                        <ChannelBadge channel={ch.id} />
                        <span className="text-[11px] text-[#71717a]">
                          {ch.messages.toLocaleString()} msgs
                        </span>
                      </div>
                      <span className="relative z-10 font-semibold tabular-nums text-[#111216]">
                        {ch.revenue > 0 ? `$${ch.revenue.toLocaleString()}` : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Contact Profiles */}
              <div className="rounded-[22px] border border-[#ededf0] bg-white p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[12px] font-medium text-[#71717a]">
                      Recent Contact Profiles
                    </div>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span className="text-[24px] font-semibold tabular-nums text-[#111216]">
                        {data.kpis.people}
                      </span>
                      <span className="text-[11.5px] font-medium text-[#247bc7]">
                        {data.kpis.conversionRate}% booked CR
                      </span>
                    </div>
                  </div>
                  <Link
                    href="/contacts"
                    className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#71717a] transition-colors hover:text-[#111216]"
                  >
                    <span>Profiles</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 divide-y divide-[#f1f1f4] rounded-2xl border border-[#f1f1f4] bg-[#fafafa] px-4">
                  {data.recentContacts.slice(0, 5).map((contact) => (
                    <Link
                      key={contact.id}
                      href={contact.conversationId ? "/inbox" : "/contacts"}
                      className="flex items-center justify-between py-2.5 text-[12.5px] transition-colors hover:opacity-80"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eaf3fc] text-[10.5px] font-semibold text-[#1b609d]">
                          {getInitials(contact.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#111216]">
                            {contact.name}
                          </div>
                          {contact.company && (
                            <div className="truncate text-[11px] text-[#71717a]">
                              {contact.company}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <ChannelBadge channel={contact.channel} compact />
                        <span
                          className={`w-16 text-right font-semibold tabular-nums ${
                            contact.dealValue > 0
                              ? "text-[#16a34a]"
                              : "text-[#a1a1aa]"
                          }`}
                        >
                          ${contact.dealValue.toLocaleString()}
                        </span>
                        <span className="w-8 text-right text-[11px] text-[#a1a1aa] tabular-nums">
                          {formatRelativeTime(contact.lastSeenAt)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          </>
        ) : (
          <div className="rounded-[22px] border border-[#ededf0] bg-white p-10 text-center text-[13px] text-[#71717a]">
            Loading dashboard...
          </div>
        )}
      </div>
    </AppShell>
  );
}
