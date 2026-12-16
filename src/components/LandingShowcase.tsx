"use client";

import Link from "next/link";
import { useState } from "react";
import { Reveal } from "@/components/LandingAnimations";
import { ThreadLogo } from "@/components/ThreadLogo";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Globe2,
  Infinity as InfinityIcon,
  MessageCircle,
  PauseCircle,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

type ShowcaseTab = "Dashboard" | "Profiles" | "Funnels" | "Performance" | "Realtime";

const TABS: ShowcaseTab[] = [
  "Dashboard",
  "Profiles",
  "Funnels",
  "Performance",
  "Realtime",
];

const PRICING_TIERS = [
  { label: "10K", subtitle: "messages/mo", monthly: 29, realtime: 3 },
  { label: "50K", subtitle: "messages/mo", monthly: 49, realtime: 14 },
  { label: "250K", subtitle: "messages/mo", monthly: 79, realtime: 42 },
  { label: "Unlimited", subtitle: "contacts & msgs", monthly: 129, realtime: 96 },
];

const FAQ_ITEMS = [
  {
    q: "How does flat unlimited-contact pricing work?",
    a: "Unlike legacy WhatsApp CRMs that jump tiers every time your monthly active contacts (MACs) spike, MYCA Thread never charges per-contact overages. Store 500 or 50,000 contacts on the same predictable plan.",
  },
  {
    q: "Can I pause my account without losing message history?",
    a: "Yes. Seasonal businesses can pause anytime from Settings for $0/mo while preserving every contact profile, conversation thread, AI agent, and workflow.",
  },
  {
    q: "How do you handle the WhatsApp 24-hour messaging window?",
    a: "MYCA Thread tracks every conversation's 24-hour Meta customer care window live and automatically switches your composer to approved WhatsApp templates when a window expires.",
  },
  {
    q: "How fast is setup compared to Respond.io or Intercom?",
    a: "Under 5 minutes. Connect your WhatsApp Cloud API, Instagram DM, or LinkedIn bridge, pick one of the built-in AI playbooks, and start qualifying and booking leads immediately.",
  },
  {
    q: "Can I migrate contacts from HubSpot, Respond.io, or CSV?",
    a: "Yes. Import contacts directly and MYCA Thread automatically deduplicates matching phone numbers, emails, and social handles into unified cross-channel profiles.",
  },
  {
    q: "What is MYCA?",
    a: "MYCA is the independent parent holding company behind MYCA Thread. No VC pressure—we ship practical tools operators actually ask for.",
  },
];

export function ShowcaseFrame() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("Dashboard");

  return (
    <section
      className="relative mt-14 w-full overflow-hidden"
      style={{
        background:
          "radial-gradient(110% 95% at 18% 12%, #247bc7 0%, #5ca3e3 36%, #b6daf8 72%, #247bc7 100%)",
      }}
    >
      {/* Top Centered White Cutout with Inverted Curved Shoulders */}
      <div className="relative z-10 flex justify-center px-4">
        <div className="relative inline-flex flex-wrap items-center justify-center gap-1 rounded-b-[26px] bg-white px-4 pt-1 pb-3">
          {/* Left curved shoulder mask */}
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-0 -left-6 hidden h-6 w-6 sm:block"
            aria-hidden="true"
          >
            <path d="M 0 0 L 24 0 L 24 24 A 24 24 0 0 0 0 0 Z" fill="#ffffff" />
          </svg>
          {/* Right curved shoulder mask */}
          <svg
            viewBox="0 0 24 24"
            className="pointer-events-none absolute top-0 -right-6 hidden h-6 w-6 sm:block"
            aria-hidden="true"
          >
            <path d="M 0 0 L 24 0 A 24 24 0 0 0 0 24 L 0 0 Z" fill="#ffffff" />
          </svg>

          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#f3f4f7] text-[#111216] shadow-xs"
                    : "text-[#71717a] hover:text-[#111216]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Dashboard Window over Full-Width Blue Gradient */}
      <div className="mx-auto max-w-[1060px] px-4 pt-10 pb-20 sm:px-6 sm:pt-12 sm:pb-28 lg:pb-32">
        <div className="animate-hero-enter overflow-hidden rounded-[22px] border border-black/5 bg-white shadow-[0_26px_65px_-16px_rgba(15,34,56,0.28)]" style={{ animationDelay: "180ms" }}>
          {/* App Top Bar */}
          <div className="flex items-center justify-between border-b border-[#f1f1f4] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <ThreadLogo variant="tile" className="h-6 w-6 shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#111216]">
                MYCA Thread
              </span>
              <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5 text-[11px] font-medium text-[#71717a]">
                Today
              </span>
            </div>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 rounded-full border border-[#e4e4e7] bg-[#fafafa] px-3 py-1 text-[11.5px] font-medium text-[#111216] transition-colors hover:bg-[#f4f4f5]"
            >
              <span>Open live app</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="p-5 sm:p-7">
            {/* Inline 6-KPI Strip */}
            <div className="flex flex-wrap items-start gap-x-8 gap-y-4 sm:gap-x-10">
              <div>
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#71717a]">
                  <span>Contacts</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#247bc7]" />
                </div>
                <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111216] tabular-nums">
                  2,369
                </div>
                <div className="text-[10.5px] font-medium text-[#16a34a]">+14%</div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#71717a]">
                  <span>Pipeline</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                </div>
                <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111216] tabular-nums">
                  $29,400
                </div>
                <div className="text-[10.5px] font-medium text-[#16a34a]">+18%</div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#71717a]">
                  <span>Messages</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d4d4d8]" />
                </div>
                <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111216] tabular-nums">
                  9,102
                </div>
                <div className="text-[10.5px] font-medium text-[#16a34a]">+9%</div>
              </div>

              <div>
                <div className="text-[11.5px] font-medium text-[#71717a]">Booked CR</div>
                <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111216] tabular-nums">
                  33%
                </div>
                <div className="text-[10.5px] text-[#a1a1aa]">4 calls</div>
              </div>

              <div>
                <div className="text-[11.5px] font-medium text-[#71717a]">AI Handled</div>
                <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111216] tabular-nums">
                  89%
                </div>
                <div className="text-[10.5px] text-[#16a34a]">Auto-triaged</div>
              </div>

              <div>
                <div className="text-[11.5px] font-medium text-[#71717a]">Median FRT</div>
                <div className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#111216] tabular-nums">
                  14s
                </div>
                <div className="text-[10.5px] text-[#16a34a]">Instant</div>
              </div>
            </div>

            {/* Fixed-height Tab Panel so blue section never changes size */}
            <div className="mt-6 min-h-[345px] sm:h-[345px]">
              {activeTab === "Dashboard" && (
                <div key="Dashboard" className="animate-tab-enter flex h-full flex-col justify-between">
                  <div className="relative">
                    <svg viewBox="0 0 860 190" className="h-[175px] w-full overflow-visible">
                      <line
                        x1="12"
                        y1="158"
                        x2="848"
                        y2="158"
                        stroke="#f1f1f4"
                        strokeWidth="1"
                      />
                      {/* Dashed milestone lines */}
                      {[85, 510, 745].map((x, idx) => (
                        <g key={idx}>
                          <line
                            x1={x}
                            y1="18"
                            x2={x}
                            y2="158"
                            stroke="#e4e4e7"
                            strokeDasharray="3 3"
                          />
                          <circle
                            cx={x}
                            cy="12"
                            r="9"
                            fill="#fafafa"
                            stroke="#e4e4e7"
                          />
                        </g>
                      ))}
                      {/* Activity spline */}
                      <path
                        d="M 18 122 C 65 45, 110 38, 160 88 C 210 138, 275 82, 340 94 C 405 106, 465 55, 520 74 C 585 96, 650 56, 745 84 C 790 96, 825 90, 842 96"
                        fill="none"
                        stroke="#e4e4e7"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        className="animate-line-draw"
                      />
                      {/* People / Contacts spline */}
                      <path
                        d="M 18 142 C 95 130, 170 134, 255 128 C 345 122, 430 136, 520 124 C 605 112, 675 130, 745 118 C 795 110, 820 116, 842 118"
                        fill="none"
                        stroke="#247bc7"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        className="animate-line-draw"
                        style={{ animationDelay: "120ms" }}
                      />
                      {/* Green revenue pills on x-axis */}
                      <rect x="148" y="144" width="11" height="14" rx="5.5" fill="#22c55e" />
                      <rect x="462" y="146" width="11" height="12" rx="5.5" fill="#22c55e" />
                      <rect x="615" y="122" width="12" height="36" rx="6" fill="#22c55e" />
                      <rect x="740" y="136" width="11" height="22" rx="5.5" fill="#22c55e" />

                      {/* Baseline dots + times */}
                      {[60, 110, 210, 270, 330, 390, 540, 680].map((dx, i) => (
                        <circle key={i} cx={dx} cy="166" r="1.6" fill="#d4d4d8" />
                      ))}
                      <text x="18" y="182" className="fill-[#a1a1aa] text-[10px]">
                        00:00
                      </text>
                      <text x="730" y="182" className="fill-[#a1a1aa] text-[10px]">
                        20:00
                      </text>
                      <text x="822" y="182" className="fill-[#a1a1aa] text-[10px]">
                        23:00
                      </text>
                    </svg>
                    <MessageCircle className="pointer-events-none absolute top-1 left-[9.5%] h-3 w-3 text-[#16a34a]" />
                    <Briefcase className="pointer-events-none absolute top-1 left-[59%] h-3 w-3 text-[#2563eb]" />
                    <Zap className="pointer-events-none absolute top-1 left-[86.2%] h-3 w-3 text-[#eab308]" />
                  </div>

                  {/* Bottom 2x2 Mini Cards */}
                  <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#f1f1f4] bg-[#fafafa] p-4">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#111216]">
                          28 people{" "}
                          <span className="font-normal text-[#71717a]">in the last 30m</span>
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#71717a]">
                          Realtime <ChevronRight className="h-3 w-3" />
                        </span>
                      </div>
                      <div className="mt-4 flex h-10 items-end gap-1.5">
                        {[85, 35, 22, 45, 28, 30, 52, 68, 92, 40, 58, 32, 74, 48, 36].map(
                          (h, i) => (
                            <div key={i} className="flex flex-1 flex-col items-center gap-1">
                              <div
                                className={`w-full max-w-[7px] rounded-full ${
                                  h > 55 ? "bg-[#247bc7]" : "bg-[#e4e4e7]"
                                }`}
                                style={{ height: `${Math.round(h * 0.34)}px` }}
                              />
                              <span
                                className={`h-1 w-1 rounded-full ${
                                  h > 70 ? "bg-[#22c55e]" : "bg-transparent"
                                }`}
                              />
                            </div>
                          )
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#f1f1f4] bg-[#fafafa] p-4">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[#111216]">Experience Score</span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#71717a]">
                          Performance <ChevronRight className="h-3 w-3" />
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-3.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border-[3.5px] border-[#22c55e] text-[13px] font-semibold text-[#111216]">
                          98
                        </div>
                        <div>
                          <div className="text-[13px] font-semibold text-[#111216]">
                            Perfect
                          </div>
                          <div className="text-[11px] text-[#71717a]">
                            All messaging channels &amp; AI agents healthy.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "Profiles" && (
                <div key="Profiles" className="animate-tab-enter flex h-full flex-col justify-between">
                  <div className="divide-y divide-[#f1f1f4] rounded-xl border border-[#f1f1f4]">
                    {[
                      { name: "Elena Rostova", channel: "WhatsApp", amount: "$3,600", time: "4m" },
                      { name: "Marcus Vance", channel: "LinkedIn", amount: "$5,400", time: "12m" },
                      { name: "Sofia Lindqvist", channel: "Instagram", amount: "$2,850", time: "28m" },
                      { name: "Devon Brooks", channel: "Email", amount: "$1,900", time: "1h" },
                      { name: "Maya Patel", channel: "WhatsApp", amount: "$1,450", time: "2h" },
                    ].map((row) => (
                      <div
                        key={row.name}
                        className="flex items-center justify-between px-4 py-3 text-[13px]"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#eaf3fc] text-[11px] font-semibold text-[#1b609d]">
                            {row.name
                              .split(" ")
                              .map((p) => p[0])
                              .join("")}
                          </span>
                          <span className="font-medium text-[#111216]">{row.name}</span>
                          <span className="rounded-full bg-[#f4f4f5] px-2 py-0.5 text-[11px] text-[#52525b]">
                            {row.channel}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 tabular-nums">
                          <span className="font-semibold text-[#16a34a]">{row.amount}</span>
                          <span className="text-[11.5px] text-[#a1a1aa]">{row.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[#f1f1f4] bg-[#fafafa] px-4 py-3 text-[12px] text-[#71717a]">
                    <span>Cross-channel phone &amp; email deduplication active</span>
                    <Link href="/contacts" className="font-medium text-[#247bc7] hover:underline">
                      View all contacts →
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "Funnels" && (
                <div key="Funnels" className="animate-tab-enter flex h-full flex-col justify-between">
                  <div className="space-y-4 rounded-xl border border-[#f1f1f4] p-5">
                    {[
                      { stage: "Inbound DM / WhatsApp", count: 142, pct: 100 },
                      { stage: "AI Qualified Lead", count: 96, pct: 68 },
                      { stage: "Discovery Call Booked", count: 48, pct: 34 },
                      { stage: "Closed Won Pipeline", count: 29, pct: 20 },
                    ].map((step) => (
                      <div key={step.stage} className="space-y-1.5">
                        <div className="flex justify-between text-[13px]">
                          <span className="font-medium text-[#111216]">{step.stage}</span>
                          <span className="text-[#71717a] tabular-nums">
                            {step.count} leads ({step.pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-[#f4f4f5]">
                          <div
                            className="h-full rounded-full bg-[#247bc7] transition-all duration-700"
                            style={{ width: `${step.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[#f1f1f4] bg-[#fafafa] px-4 py-3 text-[12px] text-[#71717a]">
                    <span>20.4% overall inbound-to-customer conversion</span>
                    <Link href="/analytics" className="font-medium text-[#247bc7] hover:underline">
                      Explore funnels →
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "Performance" && (
                <div key="Performance" className="animate-tab-enter flex h-full flex-col justify-between">
                  <div className="grid gap-4 sm:grid-cols-3">
                    {[
                      { label: "Median First Response", val: "14s", note: "AI instant triage" },
                      { label: "CSAT Survey Avg", val: "4.92 / 5", note: "Across 180 threads" },
                      { label: "24h Window Saved", val: "100%", note: "Zero dropped threads" },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-[#f1f1f4] bg-[#fafafa] p-5"
                      >
                        <div className="text-[12px] text-[#71717a]">{item.label}</div>
                        <div className="mt-2 text-[26px] font-semibold text-[#111216] tabular-nums">
                          {item.val}
                        </div>
                        <div className="mt-1.5 text-[11.5px] text-[#16a34a]">{item.note}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[#f1f1f4] bg-[#fafafa] p-5">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border-[4px] border-[#22c55e] text-[16px] font-bold text-[#111216]">
                        98
                      </div>
                      <div>
                        <div className="text-[14px] font-semibold text-[#111216]">
                          Experience Score: Perfect
                        </div>
                        <div className="text-[12px] text-[#71717a]">
                          Sub-150ms webhook latency across WhatsApp, Instagram &amp; LinkedIn.
                        </div>
                      </div>
                    </div>
                    <Link href="/analytics" className="text-[12px] font-medium text-[#247bc7] hover:underline">
                      View SLA report →
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "Realtime" && (
                <div key="Realtime" className="animate-tab-enter flex h-full flex-col justify-between">
                  <div className="flex flex-col gap-3 rounded-xl border border-[#f1f1f4] bg-[#fafafa] p-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-[12px] font-medium text-[#16a34a]">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-[#22c55e]" />
                        Streaming live across 6 channels
                      </div>
                      <div className="mt-1 text-[18px] font-semibold text-[#111216]">
                        28 contacts active in the last 30 minutes
                      </div>
                      <p className="mt-1 text-[13px] text-[#71717a]">
                        Simulate an inbound WhatsApp or LinkedIn message inside the live app.
                      </p>
                    </div>
                    <Link
                      href="/inbox"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#247bc7] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1d66a7]"
                    >
                      <span>Open Shared Inbox</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {[
                      { ch: "WhatsApp", active: "16 live threads" },
                      { ch: "LinkedIn", active: "7 live threads" },
                      { ch: "Instagram", active: "5 live threads" },
                    ].map((c) => (
                      <div
                        key={c.ch}
                        className="rounded-xl border border-[#f1f1f4] bg-white p-4"
                      >
                        <div className="text-[12px] font-medium text-[#111216]">{c.ch}</div>
                        <div className="mt-1 text-[12px] text-[#247bc7]">{c.active}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PricingSection() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [tierIdx, setTierIdx] = useState(1);
  const tier = PRICING_TIERS[tierIdx];
  const price =
    billing === "yearly" ? Math.round(tier.monthly * 0.8) : tier.monthly;

  return (
    <section id="pricing" className="mx-auto max-w-[1040px] px-4 py-24 sm:px-6">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-[#f4f4f6] px-3 py-1 text-[12px] font-medium text-[#71717a]">
          Pricing
        </span>
        <h2 className="mt-4 text-[36px] font-bold tracking-[-0.03em] text-[#111216] sm:text-[44px]">
          Simplified pricing
        </h2>
        <p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] leading-relaxed text-[#71717a]">
          No confusing contact tiers. Pay one flat rate for unlimited contacts,
          everything included.
        </p>
      </div>

      {/* Split Pricing Card matching Pages 8-9 of idea.pdf */}
      <Reveal delayMs={80}>
      <div className="mt-12 overflow-hidden rounded-[24px] border border-[#ededf0] bg-[#fafafa]">
        <div className="grid lg:grid-cols-12">
          {/* Left Panel */}
          <div className="border-b border-[#ededf0] bg-white p-7 sm:p-9 lg:col-span-7 lg:border-r lg:border-b-0">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-semibold text-[#111216]">
                  Monthly messaging volume
                </div>
                <p className="mt-0.5 text-[12px] text-[#8a8a93]">
                  Unlimited contacts stored free. Only pay for active scale.
                </p>
              </div>

              <div className="inline-flex items-center rounded-full bg-[#f4f4f6] p-1 text-[12px] font-medium">
                <button
                  type="button"
                  onClick={() => setBilling("monthly")}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    billing === "monthly"
                      ? "bg-white text-[#111216] shadow-xs"
                      : "text-[#71717a]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBilling("yearly")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors ${
                    billing === "yearly"
                      ? "bg-white text-[#111216] shadow-xs"
                      : "text-[#71717a]"
                  }`}
                >
                  <span>Yearly</span>
                  <span className="rounded-full bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-semibold text-[#b45309]">
                    -20%
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-7 flex items-baseline gap-2">
              <span className="text-[44px] font-bold tracking-[-0.03em] text-[#247bc7] tabular-nums">
                {tier.label}
              </span>
              <span className="text-[16px] font-medium text-[#52525b]">
                for <span className="font-semibold text-[#111216]">${price}/mo</span>
              </span>
            </div>

            {/* Interactive Dot Tier Selector */}
            <div className="mt-4 flex items-center gap-4">
              {PRICING_TIERS.map((t, i) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setTierIdx(i)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-medium transition-all ${
                    i === tierIdx
                      ? "border-[#247bc7] bg-[#eaf3fc] text-[#1b609d]"
                      : "border-[#e4e4e7] bg-white text-[#71717a] hover:border-[#d4d4d8]"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      i === tierIdx ? "bg-[#247bc7]" : "bg-[#d4d4d8]"
                    }`}
                  />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-full bg-[#247bc7] px-6 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#1d66a7]"
              >
                Start 14 day free trial
              </Link>
              <span className="text-[12px] text-[#8a8a93]">
                Pause or cancel your plan at any given moment ($0/mo paused).
              </span>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-2.5 border-t border-[#f1f1f4] pt-6 text-[13px] text-[#3f3f46]">
              {[
                { icon: InfinityIcon, label: "Unlimited contacts" },
                { icon: Activity, label: "Realtime inbox & sync" },
                { icon: ShieldCheck, label: "24h WhatsApp guard" },
                { icon: BarChart3, label: "Revenue attribution" },
                { icon: Clock, label: "Forever thread history" },
                { icon: Sparkles, label: "5-min AI playbooks" },
                { icon: Users, label: "Unified contact profiles" },
                { icon: PauseCircle, label: "Pause anytime ($0/mo)" },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.label} className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#247bc7]" />
                    <span>{feat.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Simulated Realtime Panel */}
          <div className="relative flex flex-col justify-between bg-[#f6f8fb] p-7 sm:p-9 lg:col-span-5">
            <div className="text-center">
              <div className="text-[13px] text-[#71717a]">
                Simulated realtime for{" "}
                <span className="font-semibold text-[#247bc7]">{tier.label}</span>
              </div>
              <div className="mt-3 text-[52px] font-semibold tracking-tight text-[#111216] tabular-nums">
                {tier.realtime}
              </div>
              <div className="text-[12px] text-[#8a8a93]">threads/min</div>
            </div>

            {/* Clean stylized globe/map cluster matching Page 9 */}
            <div className="relative mt-6 h-48 overflow-hidden rounded-2xl border border-[#e4e8f0] bg-[#dff1ff]">
              <svg viewBox="0 0 360 190" className="h-full w-full">
                <path
                  d="M20 40 C70 20, 125 32, 165 60 C190 78, 175 112, 140 128 C95 148, 42 132, 22 92 Z"
                  fill="#eaf5d8"
                  stroke="#cfe5ad"
                />
                <path
                  d="M195 24 C255 14, 315 36, 338 78 C355 112, 325 162, 265 170 C215 176, 182 135, 190 95 Z"
                  fill="#eaf5d8"
                  stroke="#cfe5ad"
                />
              </svg>

              {/* Floating cluster pills */}
              <div className="animate-float-slow absolute top-6 left-12 flex h-7 w-7 items-center justify-center rounded-full bg-[#247bc7] text-[11px] font-semibold text-white shadow">
                {Math.max(1, Math.round(tier.realtime * 0.4))}
              </div>
              <div className="animate-float-slow absolute top-14 right-16 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-[#22c55e] to-[#60a5fa] text-[11px] font-semibold text-white shadow" style={{ animationDelay: "900ms" }}>
                {Math.max(2, Math.round(tier.realtime * 0.6))}
              </div>
              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#111216] px-3 py-1 text-[11.5px] font-semibold text-white shadow">
                <Globe2 className="h-3.5 w-3.5 text-[#68afe8]" />
                <span>{tier.realtime}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </Reveal>
    </section>
  );
}

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-[740px] px-4 py-20 sm:px-6">
      <Reveal>
      <div className="text-center">
        <span className="inline-flex rounded-full bg-[#f4f4f6] px-3 py-1 text-[12px] font-medium text-[#71717a]">
          FAQ
        </span>
        <h2 className="mt-4 text-[36px] font-bold tracking-[-0.03em] text-[#111216] sm:text-[42px]">
          Frequently
          <br />
          asked questions
        </h2>
        <p className="mx-auto mt-3 max-w-[44ch] text-[15px] text-[#71717a]">
          Quick answers to common questions about pricing, WhatsApp rules,
          setup, and MYCA.
        </p>
      </div>
      </Reveal>

      <Reveal delayMs={100}>
      <div className="mt-10 space-y-2.5">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.q}
              className="overflow-hidden rounded-xl border border-[#ededf0] bg-[#fafafa] transition-colors hover:bg-[#f4f4f6]"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-[14.5px] font-medium text-[#111216]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#71717a] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#ededf0] bg-white px-5 py-4 text-[13.5px] leading-relaxed text-[#52525b]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </Reveal>
    </section>
  );
}

export function ComparisonCheck({
  state,
}: {
  state: "yes" | "partial" | "no";
}) {
  if (state === "yes") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#b2d3f2] bg-[#eaf3fc] text-[#247bc7]">
        <Check className="h-3 w-3" strokeWidth={2.5} />
      </span>
    );
  }
  if (state === "partial") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#fde68a] bg-[#fffbeb] text-[12px] font-bold text-[#d97706]">
        −
      </span>
    );
  }
  return <span className="text-[14px] text-[#d4d4d8]">×</span>;
}
