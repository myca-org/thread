import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bot,
  Briefcase,
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  Gauge,
  Globe2,
  Heart,
  Inbox,
  Layers,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smile,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import {
  ComparisonCheck,
  FaqSection,
  PricingSection,
  ShowcaseFrame,
} from "@/components/LandingShowcase";
import { ROOT_SITE_URL } from "@/lib/urls";
import { Reveal } from "@/components/LandingAnimations";
import { ThreadLogo } from "@/components/ThreadLogo";

const COMPARISON_ROWS: Array<{
  label: string;
  icon: typeof ShieldCheck;
  myca: "yes" | "partial" | "no";
  respond: "yes" | "partial" | "no";
  intercom: "yes" | "partial" | "no";
  hubspot: "yes" | "partial" | "no";
}> = [
  {
    label: "Unlimited contacts (no MAC tax)",
    icon: Users,
    myca: "yes",
    respond: "no",
    intercom: "no",
    hubspot: "partial",
  },
  {
    label: "Pause at $0/mo anytime",
    icon: ShieldCheck,
    myca: "yes",
    respond: "no",
    intercom: "no",
    hubspot: "no",
  },
  {
    label: "Revenue attribution",
    icon: BarChart3,
    myca: "yes",
    respond: "no",
    intercom: "partial",
    hubspot: "yes",
  },
  {
    label: "Realtime omnichannel inbox",
    icon: Inbox,
    myca: "yes",
    respond: "yes",
    intercom: "partial",
    hubspot: "partial",
  },
  {
    label: "Cross-channel deduplication",
    icon: UserCheck,
    myca: "yes",
    respond: "partial",
    intercom: "no",
    hubspot: "partial",
  },
  {
    label: "5-minute AI lead qualification",
    icon: Bot,
    myca: "yes",
    respond: "partial",
    intercom: "yes",
    hubspot: "no",
  },
  {
    label: "Performance & SLA insights",
    icon: Gauge,
    myca: "yes",
    respond: "partial",
    intercom: "partial",
    hubspot: "no",
  },
  {
    label: "Experience Score rating",
    icon: Sparkles,
    myca: "yes",
    respond: "no",
    intercom: "no",
    hubspot: "no",
  },
  {
    label: "WhatsApp 24h window guard",
    icon: Clock,
    myca: "yes",
    respond: "yes",
    intercom: "no",
    hubspot: "no",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#111216] selection:bg-[#d2e7fa] selection:text-[#111216]">
      {/* Floating Dark Pill Header matching Visitors.now */}
      <header className="sticky top-4 z-50 flex justify-center px-4">
        <nav className="flex items-center gap-5 rounded-full bg-[#111114] px-3.5 py-2 text-[13px] font-medium text-white shadow-[0_14px_34px_-10px_rgba(0,0,0,0.45)] sm:gap-7 sm:px-4">
          <Link href="/" className="flex items-center gap-2 pl-1" aria-label="MYCA Thread Home">
            <ThreadLogo className="h-7 w-7 text-[#e9f3fc]" />
          </Link>

          <div className="hidden items-center gap-6 text-[#d4d4d8] sm:flex">
            <a href="#features" className="transition-colors hover:text-white">
              Features
            </a>
            <a href="#pricing" className="transition-colors hover:text-white">
              Pricing
            </a>
            <a href="#faq" className="transition-colors hover:text-white">
              FAQ
            </a>
            <a href={ROOT_SITE_URL} className="transition-colors hover:text-white">
              MYCA
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-[#d4d4d8] transition-colors hover:text-white"
            >
              Dashboard
            </Link>
            <Link
              href="/inbox"
              className="rounded-full bg-[#247bc7] px-4 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#1d66a7]"
            >
              Open App
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-[920px] px-4 pt-16 text-center sm:px-6 sm:pt-20">
        <a
          href={ROOT_SITE_URL}
          className="animate-hero-enter inline-flex items-center gap-2 rounded-full border border-[#ededf0] bg-[#fafafa] px-2.5 py-1 text-[12px] font-medium text-[#247bc7] transition-colors hover:bg-[#f4f4f6]"
        >
          <span className="rounded-full bg-[#247bc7] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
            NEW
          </span>
          <span className="text-[#1b609d]">Built by MYCA · Flat $49/mo</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#247bc7]" />
        </a>

        <h1
          className="animate-hero-enter mx-auto mt-7 max-w-[14ch] text-[44px] leading-[1.03] font-bold tracking-[-0.04em] text-[#111216] sm:text-[64px]"
          style={{ animationDelay: "70ms" }}
        >
          Revenue-first messaging CRM
        </h1>

        <p
          className="animate-hero-enter mx-auto mt-5 max-w-[46ch] text-[16.5px] leading-[1.55] text-[#6b7280] sm:text-[18px]"
          style={{ animationDelay: "140ms" }}
        >
          See every lead in realtime and witness the moment they book and become
          a customer.
        </p>

        <div
          className="animate-hero-enter mt-8 flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "210ms" }}
        >
          <Link
            href="/dashboard"
            className="rounded-full bg-[#247bc7] px-6 py-2.5 text-[14px] font-medium text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-[#1d66a7]"
          >
            Start 14 day free trial
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full bg-[#f4f4f6] px-6 py-2.5 text-[14px] font-medium text-[#27272a] transition-all hover:-translate-y-0.5 hover:bg-[#eaecef]"
          >
            See demo
          </Link>
        </div>

        {/* Monochrome Partner / Channel Logo Strip */}
        <div
          className="animate-hero-enter mx-auto mt-14 flex max-w-[700px] flex-wrap items-center justify-center gap-x-9 gap-y-4 text-[#a1a1aa]"
          style={{ animationDelay: "280ms" }}
        >
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-tight">
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </span>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-tight">
            <Briefcase className="h-4 w-4" /> LinkedIn
          </span>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-tight">
            <Globe2 className="h-4 w-4" /> Instagram
          </span>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-tight">
            <Mail className="h-4 w-4" /> Shared Email
          </span>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-tight">
            <CalendarClock className="h-4 w-4" /> Calendar
          </span>
        </div>
      </section>

      {/* Gradient-Framed Interactive Dashboard Preview */}
      <ShowcaseFrame />

      {/* 3-Column Micro Benefits (Page 3) */}
      <section className="mx-auto max-w-[980px] px-4 pt-20 pb-8 sm:px-6">
        <div className="grid gap-10 text-center sm:grid-cols-3">
          <Reveal delayMs={0}>
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf3fc] text-[#247bc7]">
              <Gauge className="h-4 w-4" />
            </div>
            <p className="mx-auto mt-4 max-w-[28ch] text-[14px] leading-relaxed text-[#71717a]">
              <strong className="font-semibold text-[#111216]">5-minute setup.</strong>{" "}
              One WhatsApp &amp; DM bridge. No confusing tag managers or build steps.
            </p>
          </Reveal>

          <Reveal delayMs={90}>
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf3fc] text-[#247bc7]">
              <Clock className="h-4 w-4" />
            </div>
            <p className="mx-auto mt-4 max-w-[28ch] text-[14px] leading-relaxed text-[#71717a]">
              <strong className="font-semibold text-[#111216]">Flat pricing.</strong>{" "}
              Unlimited contacts at $49/mo. Pause anytime at $0/mo with full history.
            </p>
          </Reveal>

          <Reveal delayMs={180}>
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf3fc] text-[#247bc7]">
              <Heart className="h-4 w-4" />
            </div>
            <p className="mx-auto mt-4 max-w-[28ch] text-[14px] leading-relaxed text-[#71717a]">
              <strong className="font-semibold text-[#111216]">Independent.</strong>{" "}
              Built under MYCA. We ship what operators ask for, not what investors want.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Features Bento Grid (Pages 3, 4, 5) */}
      <section id="features" className="mx-auto max-w-[1040px] px-4 py-20 sm:px-6">
        <Reveal>
        <div className="text-center">
          <span className="inline-flex rounded-full bg-[#f4f4f6] px-3 py-1 text-[12px] font-medium text-[#71717a]">
            Features
          </span>
          <h2 className="mx-auto mt-4 max-w-[18ch] text-[36px] leading-[1.1] font-bold tracking-[-0.03em] text-[#111216] sm:text-[44px]">
            Everything you need to understand your leads
          </h2>
          <p className="mx-auto mt-3 max-w-[48ch] text-[15.5px] leading-relaxed text-[#71717a]">
            From realtime omnichannel threads to pipeline attribution, get the
            full picture of how messaging drives revenue.
          </p>
        </div>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {/* Card 1: Revenue attribution */}
          <Reveal delayMs={0} className="h-full">
          <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#ededf0] bg-[#fafafa] p-7 transition-transform duration-300 hover:-translate-y-1">
            <div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eaf8ee] text-[#16a34a]">
                <BarChart3 className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-[22px] font-semibold tracking-tight text-[#16a34a]">
                Revenue attribution
              </h3>
              <p className="mt-1 text-[21px] leading-snug font-semibold tracking-tight text-[#111216]">
                See which of your channels bring in your most revenue.
              </p>
              <ul className="mt-5 space-y-2 text-[13.5px] text-[#52525b]">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#16a34a]" /> Pipeline updates in real-time
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#16a34a]" /> Native calendar &amp; booking sync
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#16a34a]" /> Per-contact deal attribution
                </li>
              </ul>
              <Link
                href="/dashboard"
                className="mt-5 inline-flex items-center gap-1 rounded-full border border-[#e4e4e7] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#111216] hover:bg-[#f4f4f6]"
              >
                <span>Learn more</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-7 space-y-2 rounded-2xl border border-[#ededf0] bg-white p-4">
              {[
                { name: "WhatsApp", val: "$12,800", pct: 95 },
                { name: "LinkedIn", val: "$8,400", pct: 74 },
                { name: "Instagram", val: "$4,250", pct: 48 },
                { name: "Direct Email", val: "$2,950", pct: 35 },
                { name: "Messenger", val: "$1,000", pct: 22 },
              ].map((ch) => (
                <div
                  key={ch.name}
                  className="relative flex items-center justify-between overflow-hidden rounded-lg bg-[#f9fafb] px-3 py-2 text-[12.5px]"
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-[#dcfce7]"
                    style={{ width: `${ch.pct}%` }}
                  />
                  <span className="relative z-10 font-medium text-[#111216]">
                    {ch.name}
                  </span>
                  <span className="relative z-10 font-semibold text-[#111216] tabular-nums">
                    {ch.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
          </Reveal>

          {/* Card 2: Realtime tracking */}
          <Reveal delayMs={90} className="h-full">
          <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#ededf0] bg-[#fafafa] p-7 transition-transform duration-300 hover:-translate-y-1">
            <div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f2ff] text-[#2563eb]">
                <Globe2 className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-[22px] font-semibold tracking-tight text-[#2563eb]">
                Realtime tracking
              </h3>
              <p className="mt-1 text-[21px] leading-snug font-semibold tracking-tight text-[#111216]">
                Watch leads arrive and message across channels as it happens.
              </p>
              <ul className="mt-5 space-y-2 text-[13.5px] text-[#52525b]">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#2563eb]" /> Live active thread count
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#2563eb]" /> Unified 6-channel inbox
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#2563eb]" /> Inbound simulator &amp; webhooks
                </li>
              </ul>
              <Link
                href="/inbox"
                className="mt-5 inline-flex items-center gap-1 rounded-full border border-[#e4e4e7] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#111216] hover:bg-[#f4f4f6]"
              >
                <span>Learn more</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="relative mt-7 h-56 overflow-hidden rounded-2xl border border-[#e4e8f0] bg-[#d8efff]">
              <svg viewBox="0 0 420 220" className="h-full w-full">
                <path
                  d="M25 55 C85 20, 155 40, 195 75 C235 110, 185 160, 120 170 C55 180, 15 120, 25 55 Z"
                  fill="#eaf5d8"
                  stroke="#cfe5ad"
                />
                <path
                  d="M235 30 C305 18, 385 45, 398 98 C412 150, 360 192, 290 190 C235 188, 210 135, 225 85 Z"
                  fill="#eaf5d8"
                  stroke="#cfe5ad"
                />
              </svg>
              <div className="animate-float-slow absolute top-8 left-16 flex h-8 w-8 items-center justify-center rounded-full bg-[#247bc7] text-[11px] font-semibold text-white shadow">
                18
              </div>
              <div className="animate-float-slow absolute top-14 right-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#22c55e] text-[11px] font-semibold text-white shadow" style={{ animationDelay: "700ms" }}>
                24
              </div>
              <div className="animate-float-slow absolute right-12 bottom-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#f97316] text-[11px] font-semibold text-white shadow" style={{ animationDelay: "1400ms" }}>
                9
              </div>
              <div className="absolute bottom-4 left-6 flex items-center gap-1.5 rounded-full bg-[#111216] px-3 py-1 text-[12px] font-semibold text-white shadow">
                <Globe2 className="h-3.5 w-3.5 text-[#68afe8]" />
                <span>64</span>
              </div>
            </div>
          </div>
          </Reveal>

          {/* Card 3: Contact profiles */}
          <Reveal delayMs={0} className="h-full">
          <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#ededf0] bg-[#fafafa] p-7 transition-transform duration-300 hover:-translate-y-1">
            <div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#fceef6] text-[#db2777]">
                <Smile className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-[22px] font-semibold tracking-tight text-[#db2777]">
                Contact profiles
              </h3>
              <p className="mt-1 text-[21px] leading-snug font-semibold tracking-tight text-[#111216]">
                See the complete journey of every lead from start to finish.
              </p>
              <ul className="mt-5 space-y-2 text-[13.5px] text-[#52525b]">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#db2777]" /> Full cross-channel history
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#db2777]" /> 1-click duplicate merging
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#db2777]" /> Identify qualified &amp; booked buyers
                </li>
              </ul>
              <Link
                href="/contacts"
                className="mt-5 inline-flex items-center gap-1 rounded-full border border-[#e4e4e7] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#111216] hover:bg-[#f4f4f6]"
              >
                <span>Learn more</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-7 divide-y divide-[#f1f1f4] rounded-2xl border border-[#ededf0] bg-white px-4">
              {[
                { name: "Elena Rostova", src: "WhatsApp", val: "$3,600", t: "now", paid: true },
                { name: "Marcus Vance", src: "LinkedIn", val: "$5,400", t: "4m", paid: true },
                { name: "Sofia Lindqvist", src: "Instagram", val: "$2,850", t: "12m", paid: true },
                { name: "Devon Brooks", src: "Email", val: "$0", t: "1h", paid: false },
                { name: "Maya Patel", src: "WhatsApp", val: "$1,450", t: "3h", paid: true },
              ].map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between py-2.5 text-[12.5px]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f4f4f6] text-[10px] font-semibold text-[#111216]">
                      {row.name[0]}
                    </span>
                    <span className="font-medium text-[#111216]">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="rounded-md bg-[#f4f4f6] px-2 py-0.5 text-[11px] text-[#52525b]">
                      {row.src}
                    </span>
                    <span
                      className={`w-14 text-right font-semibold ${
                        row.paid ? "text-[#16a34a]" : "text-[#a1a1aa]"
                      }`}
                    >
                      {row.val}
                    </span>
                    <span className="w-7 text-right text-[11px] text-[#a1a1aa]">
                      {row.t}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </Reveal>

          {/* Card 4: Performance metrics */}
          <Reveal delayMs={90} className="h-full">
          <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#ededf0] bg-[#fafafa] p-7 transition-transform duration-300 hover:-translate-y-1">
            <div>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#fef7e6] text-[#d97706]">
                <Activity className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-[22px] font-semibold tracking-tight text-[#d97706]">
                Performance metrics
              </h3>
              <p className="mt-1 text-[21px] leading-snug font-semibold tracking-tight text-[#111216]">
                See how your AI agents and channels perform around the clock.
              </p>
              <ul className="mt-5 space-y-2 text-[13.5px] text-[#52525b]">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#d97706]" /> Sub-15s first response tracking
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#d97706]" /> Experience Score rating
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#d97706]" /> Per-channel health &amp; latency
                </li>
              </ul>
              <Link
                href="/analytics"
                className="mt-5 inline-flex items-center gap-1 rounded-full border border-[#e4e4e7] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#111216] hover:bg-[#f4f4f6]"
              >
                <span>Learn more</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-7 flex flex-col items-center justify-center rounded-2xl border border-[#ededf0] bg-white p-7 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-[6px] border-[#22c55e] text-[28px] font-bold text-[#111216] tabular-nums">
                98
              </div>
              <div className="mt-4 text-[16px] font-semibold text-[#111216]">
                Perfect Experience
              </div>
              <p className="mt-1 max-w-[30ch] text-[12.5px] text-[#71717a]">
                Every lead gets instant AI triage or seamless human handoff.
              </p>
              <div className="mt-4 flex items-center gap-4 text-[11px] font-medium text-[#71717a]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#ef4444]" /> 0-49
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#eab308]" /> 50-89
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#22c55e]" /> 90+
                </span>
              </div>
            </div>
          </div>
          </Reveal>
        </div>

        {/* Bottom 2 Horizontal Compact Cards (Page 5) */}
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <Reveal delayMs={0}>
          <div className="flex items-center justify-between gap-6 rounded-[20px] border border-[#ededf0] bg-[#fafafa] p-6 transition-transform duration-300 hover:-translate-y-0.5">
            <div>
              <h3 className="text-[16px] font-semibold text-[#111216]">
                Data ownership &amp; pause-anytime
              </h3>
              <p className="mt-1 max-w-[34ch] text-[13.5px] text-[#71717a]">
                Your SQLite workspace belongs to you. Freeze billing at $0/mo
                anytime without losing a single thread.
              </p>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#a1a1aa] shadow-xs">
              <Lock className="h-5 w-5" />
            </span>
          </div>
          </Reveal>

          <Reveal delayMs={90}>
          <div className="flex items-center justify-between gap-6 rounded-[20px] border border-[#ededf0] bg-[#fafafa] p-6 transition-transform duration-300 hover:-translate-y-0.5">
            <div>
              <h3 className="text-[16px] font-semibold text-[#111216]">
                Integrations
              </h3>
              <p className="mt-1 max-w-[34ch] text-[13.5px] text-[#71717a]">
                Connect WhatsApp, Instagram, LinkedIn, Google Calendar, and
                webhooks in one click.
              </p>
            </div>
            <div className="flex shrink-0 items-center -space-x-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#16a34a] text-[12px] font-bold text-white">
                WA
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#247bc7] text-[12px] font-bold text-white">
                AI
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#111216] text-[12px] font-bold text-white">
                CAL
              </span>
            </div>
          </div>
          </Reveal>
        </div>
      </section>

      {/* How It Works 3-Step Section (Page 6) */}
      <section className="mx-auto max-w-[1040px] px-4 py-20 sm:px-6">
        <Reveal>
        <div className="text-center">
          <span className="inline-flex rounded-full bg-[#f4f4f6] px-3 py-1 text-[12px] font-medium text-[#71717a]">
            How it works
          </span>
          <h2 className="mt-4 text-[36px] font-bold tracking-[-0.03em] text-[#111216] sm:text-[44px]">
            Get started in minutes
          </h2>
          <p className="mx-auto mt-3 max-w-[46ch] text-[15.5px] leading-relaxed text-[#71717a]">
            Setting things up takes less than 5 minutes. No complex workflow
            spaghetti or per-contact pricing traps.
          </p>
        </div>
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-3">
          {[
            {
              step: "01",
              title: "Connect channels.",
              desc: "Link WhatsApp Cloud API, Instagram DM, and LinkedIn in one shared inbox.",
              visual: (
                <div className="flex items-center justify-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs">
                    <MessageCircle className="h-5 w-5 text-[#16a34a]" />
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-xs">
                    <Briefcase className="h-5 w-5 text-[#2563eb]" />
                  </span>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#111216] text-white shadow-xs">
                    <Layers className="h-5 w-5" />
                  </span>
                </div>
              ),
            },
            {
              step: "02",
              title: "Enable AI agents.",
              desc: "Turn on 1-click qualification and booking playbooks with custom escalation guardrails.",
              visual: (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#247bc7] text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </div>
              ),
            },
            {
              step: "03",
              title: "See revenue.",
              desc: "Track which messaging sources, campaigns, and reps drive booked calls and closed deals.",
              visual: (
                <div className="w-full max-w-[210px] space-y-1.5 rounded-xl bg-white p-3 shadow-xs">
                  <div className="flex justify-between rounded bg-[#dcfce7] px-2.5 py-1 text-[11px] font-semibold text-[#166534]">
                    <span>WhatsApp</span>
                    <span>$4,230</span>
                  </div>
                  <div className="flex justify-between rounded bg-[#f4f4f6] px-2.5 py-1 text-[11px] font-medium text-[#3f3f46]">
                    <span>LinkedIn</span>
                    <span>$2,150</span>
                  </div>
                  <div className="flex justify-between rounded bg-[#f4f4f6] px-2.5 py-1 text-[11px] font-medium text-[#3f3f46]">
                    <span>Instagram</span>
                    <span>$980</span>
                  </div>
                </div>
              ),
            },
          ].map((card, idx) => (
            <Reveal key={card.step} delayMs={idx * 90}>
            <div className="h-full overflow-hidden rounded-[22px] border border-[#ededf0] bg-[#fafafa] transition-transform duration-300 hover:-translate-y-1">
              <div className="flex h-40 items-center justify-center border-b border-[#ededf0] bg-[#f4f4f6] px-6">
                {card.visual}
              </div>
              <div className="p-6 text-center">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#eaf3fc] text-[11.5px] font-semibold text-[#247bc7]">
                  {card.step}
                </span>
                <p className="mt-3 text-[14px] leading-relaxed text-[#71717a]">
                  <strong className="font-semibold text-[#111216]">
                    {card.title}
                  </strong>{" "}
                  {card.desc}
                </p>
              </div>
            </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Comparison Table (Pages 7-8) */}
      <section className="mx-auto max-w-[920px] px-4 py-20 sm:px-6">
        <Reveal>
        <div className="text-center">
          <span className="inline-flex rounded-full bg-[#f4f4f6] px-3 py-1 text-[12px] font-medium text-[#71717a]">
            Comparison
          </span>
          <h2 className="mt-4 text-[36px] font-bold tracking-[-0.03em] text-[#111216] sm:text-[44px]">
            How MYCA Thread compares
          </h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-[15.5px] leading-relaxed text-[#71717a]">
            See how MYCA Thread stacks up against legacy per-contact messaging
            tools.
          </p>
        </div>
        </Reveal>

        <Reveal delayMs={80}>
        <div className="mt-12 overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Header Row */}
            <div className="grid grid-cols-12 items-end text-center text-[13px] font-medium text-[#3f3f46]">
              <div className="col-span-5 pb-4 text-left" />
              <div className="col-span-2 rounded-t-2xl border-x border-t border-[#7ab7ec] bg-white pt-4 pb-3">
                <ThreadLogo variant="tile" className="mx-auto h-7 w-7" />
                <div className="mt-2 font-semibold text-[#111216]">
                  MYCA Thread
                </div>
              </div>
              <div className="col-span-2 pb-3">Respond.io</div>
              <div className="col-span-2 pb-3">Intercom</div>
              <div className="col-span-1 pb-3">HubSpot</div>
            </div>

            {/* Data Rows */}
            {COMPARISON_ROWS.map((row, idx) => {
              const Icon = row.icon;
              const isLast = idx === COMPARISON_ROWS.length - 1;
              return (
                <div
                  key={row.label}
                  className="grid grid-cols-12 items-center border-t border-[#ededf0] text-center"
                >
                  <div className="col-span-5 flex items-center gap-2.5 py-4 text-left text-[13.5px] font-medium text-[#27272a]">
                    <Icon className="h-4 w-4 shrink-0 text-[#a1a1aa]" />
                    <span>{row.label}</span>
                  </div>
                  <div
                    className={`col-span-2 flex items-center justify-center border-x border-[#7ab7ec] bg-white py-4 ${
                      isLast ? "rounded-b-2xl border-b" : ""
                    }`}
                  >
                    <ComparisonCheck state={row.myca} />
                  </div>
                  <div className="col-span-2 flex items-center justify-center py-4">
                    <ComparisonCheck state={row.respond} />
                  </div>
                  <div className="col-span-2 flex items-center justify-center py-4">
                    <ComparisonCheck state={row.intercom} />
                  </div>
                  <div className="col-span-1 flex items-center justify-center py-4">
                    <ComparisonCheck state={row.hubspot} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </Reveal>
      </section>

      {/* Interactive Pricing Section (Pages 8-9) */}
      <PricingSection />

      {/* Interactive FAQ Accordion (Pages 9-10) */}
      <FaqSection />

      {/* Bottom CTA Block (Pages 10-11) */}
      <section className="mx-auto max-w-[920px] px-4 pt-12 pb-20 sm:px-6">
        <Reveal>
        <div className="rounded-[28px] border border-[#ededf0] bg-[#fafafa] px-6 py-16 text-center">
          <h2 className="mx-auto max-w-[16ch] text-[34px] leading-[1.1] font-bold tracking-[-0.03em] text-[#111216] sm:text-[42px]">
            See what&apos;s driving your revenue
          </h2>
          <p className="mx-auto mt-4 max-w-[44ch] text-[15px] leading-relaxed text-[#71717a]">
            Start tracking your WhatsApp &amp; DM leads today and see which
            channels bring in the most booked pipeline.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-full bg-[#247bc7] px-6 py-2.5 text-[14px] font-medium text-white transition-all hover:-translate-y-0.5 hover:bg-[#1d66a7]"
            >
              Start 14 day free trial
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full bg-[#ededf0] px-6 py-2.5 text-[14px] font-medium text-[#27272a] transition-all hover:-translate-y-0.5 hover:bg-[#e2e2e7]"
            >
              See demo
            </Link>
          </div>
        </div>
        </Reveal>
      </section>

      {/* Footer (Page 11) */}
      <footer className="mx-auto max-w-[1040px] px-4 pt-6 pb-16 sm:px-6">
        <div className="grid gap-10 text-[13.5px] sm:grid-cols-12">
          <div className="sm:col-span-5">
            <p className="max-w-[34ch] leading-relaxed text-[#71717a]">
              Built under MYCA, MYCA Thread gives you fast, revenue-first
              messaging and CRM insights without per-contact taxes.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 text-[12.5px] font-medium text-[#52525b]">
              <span>All channels operational</span>
              <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
            </div>
            <div className="mt-5 text-[12.5px] text-[#a1a1aa]">
              &copy; 2026 MYCA
            </div>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <div className="font-semibold text-[#111216]">Product</div>
            <ul className="space-y-1.5 text-[#71717a]">
              <li>
                <Link href="/dashboard" className="hover:text-[#111216]">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/inbox" className="hover:text-[#111216]">
                  Shared Inbox
                </Link>
              </li>
              <li>
                <Link href="/contacts" className="hover:text-[#111216]">
                  Contacts
                </Link>
              </li>
              <li>
                <Link href="/ai-agents" className="hover:text-[#111216]">
                  AI Agents
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <div className="font-semibold text-[#111216]">Features</div>
            <ul className="space-y-1.5 text-[#71717a]">
              <li>
                <Link href="/analytics" className="hover:text-[#111216]">
                  Revenue
                </Link>
              </li>
              <li>
                <Link href="/workflows" className="hover:text-[#111216]">
                  Workflows
                </Link>
              </li>
              <li>
                <Link href="/bookings" className="hover:text-[#111216]">
                  Bookings
                </Link>
              </li>
              <li>
                <Link href="/broadcasts" className="hover:text-[#111216]">
                  Broadcasts
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 sm:col-span-3">
            <div className="font-semibold text-[#111216]">Parent Company</div>
            <ul className="space-y-1.5 text-[#71717a]">
              <li>
                <a href={ROOT_SITE_URL} className="hover:text-[#111216]">
                  MYCA Holding
                </a>
              </li>
              <li>
                <Link href="/settings" className="hover:text-[#111216]">
                  Channels &amp; Billing
                </Link>
              </li>
              <li>
                <a href="#pricing" className="hover:text-[#111216]">
                  Flat Pricing
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#111216]">
                  FAQ
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Pulsing Thread Logo Footer Graphic */}
      <div className="relative flex justify-center overflow-hidden pt-10">
        <div className="relative flex h-[210px] w-full max-w-[680px] items-end justify-center overflow-hidden sm:h-[250px]">
          <div className="animate-thread-pulse relative -bottom-40 sm:-bottom-48">
            <ThreadLogo className="h-[360px] w-[360px] text-[#247bc7] sm:h-[440px] sm:w-[440px]" />
          </div>
        </div>
        <div
          className="absolute right-0 bottom-0 left-0 h-2"
          style={{
            background:
              "linear-gradient(90deg, #9ac7f0 0%, #e7f2fc 50%, #247bc7 100%)",
          }}
        />
      </div>
    </div>
  );
}
