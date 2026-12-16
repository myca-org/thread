"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bot,
  CalendarClock,
  GitBranch,
  Inbox,
  LayoutDashboard,
  Menu,
  PauseCircle,
  Radio,
  Send,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { ChannelHealth, ChannelType, WorkspaceSettings } from "@/lib/types";
import { ThreadLogo } from "@/components/ThreadLogo";
import { ROOT_SITE_URL } from "@/lib/urls";

interface OverviewData {
  settings: WorkspaceSettings | null;
  channels: ChannelHealth[];
  counts: {
    open_conversations: number;
    unread_messages: number;
    total_contacts: number;
  };
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Shared Inbox", icon: Inbox },
  { href: "/contacts", label: "Contacts & Pipeline", icon: Users },
  { href: "/ai-agents", label: "AI Agents", icon: Bot },
  { href: "/workflows", label: "Workflows", icon: GitBranch },
  { href: "/broadcasts", label: "Broadcasts", icon: Radio },
  { href: "/bookings", label: "Bookings", icon: CalendarClock },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Channels & Billing", icon: Settings },
];

const PRESET_SCENARIOS = [
  {
    label: "Pricing & MAC spike lead",
    channel: "whatsapp" as ChannelType,
    contactName: "Nadia Kim",
    phone: "+1 415 555 0134",
    message:
      "Hey! Respond.io just bumped us up a tier for 3,500 monthly contacts. How does your flat pricing work?",
  },
  {
    label: "Instant demo booking request",
    channel: "linkedin" as ChannelType,
    contactName: "Jordan Ellis",
    phone: "+1 646 555 0188",
    message: "Can we book a 30-min demo tomorrow to see WhatsApp + HubSpot sync?",
  },
  {
    label: "Escalation (refund keyword)",
    channel: "instagram" as ChannelType,
    contactName: "Priya Nair",
    phone: "+44 7700 900412",
    message: "We were billed twice by our previous CRM and need a refund clarity before switching.",
  },
];

export function AppShell({
  children,
  onSimulatedInbound,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  onSimulatedInbound?: (conversationId?: string) => void;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [simChannel, setSimChannel] = useState<ChannelType>("whatsapp");
  const [simName, setSimName] = useState("Nadia Kim");
  const [simPhone, setSimPhone] = useState("+1 415 555 0134");
  const [simMsg, setSimMsg] = useState(PRESET_SCENARIOS[0].message);
  const [simSending, setSimSending] = useState(false);
  const [simStatus, setSimStatus] = useState<string | null>(null);

  const loadOverview = async () => {
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as OverviewData;
        setOverview(data);
      }
    } catch {
      // Ignore transient network errors
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OverviewData | null) => {
        if (active && data) setOverview(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const degradedChannels =
    overview?.channels.filter((c) => c.status !== "connected").length ?? 0;

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simMsg.trim()) return;
    setSimSending(true);
    setSimStatus(null);
    try {
      const res = await fetch("/api/simulate/inbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: simChannel,
          contactName: simName,
          phone: simPhone,
          message: simMsg,
        }),
      });
      const data = (await res.json()) as {
        conversation?: { id: string };
        aiReply?: { sender_name: string } | null;
        triggeredWorkflows?: string[];
      };
      if (res.ok) {
        setSimStatus(
          `Delivered on ${simChannel}${
            data.aiReply ? ` · ${data.aiReply.sender_name} replied automatically` : ""
          }`
        );
        await loadOverview();
        if (onSimulatedInbound) {
          onSimulatedInbound(data.conversation?.id);
        } else {
          router.push("/inbox");
        }
      }
    } finally {
      setSimSending(false);
    }
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#ededf0] bg-white text-[#111216]">
      <div>
        <div className="flex items-center justify-between border-b border-[#f1f1f4] px-4 py-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <ThreadLogo variant="tile" className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-[14.5px] font-semibold tracking-tight text-[#111216]">
                MYCA Thread
              </div>
              <div className="text-[11px] text-[#71717a]">Revenue-first CRM</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-full p-1.5 text-[#71717a] hover:bg-[#f4f4f6] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-3.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            const badge =
              item.href === "/inbox" && (overview?.counts.unread_messages ?? 0) > 0
                ? overview?.counts.unread_messages
                : item.href === "/settings" && degradedChannels > 0
                ? `${degradedChannels}!`
                : null;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center justify-between rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#eaf3fc] font-semibold text-[#247bc7]"
                    : "text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#111216]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#247bc7]" : "text-[#71717a]"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      item.href === "/settings"
                        ? "bg-[#c25626] text-white"
                        : "bg-[#247bc7] text-white"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-[#f1f1f4] p-3">
        <button
          type="button"
          onClick={() => setSimOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#247bc7] px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#1d66a7]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Simulate Inbound</span>
        </button>

        <Link
          href="/settings"
          className="block rounded-2xl border border-[#ededf0] bg-[#fafafa] px-3.5 py-2.5 transition-colors hover:bg-[#f4f4f6]"
        >
          <div className="flex items-center justify-between text-[11.5px] font-medium text-[#111216]">
            <span>{overview?.settings?.account_paused ? "Account Paused" : "Flat Growth Plan"}</span>
            {overview?.settings?.account_paused ? (
              <PauseCircle className="h-3.5 w-3.5 text-[#d97706]" />
            ) : (
              <span className="font-semibold text-[#247bc7] tabular-nums">
                ${overview?.settings?.monthly_price_usd ?? 49}/mo
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-[#71717a] tabular-nums">
            {overview?.settings?.account_paused
              ? "$0/mo while paused · History saved"
              : `${overview?.counts.total_contacts ?? 9} / ∞ contacts · No MAC fees`}
          </div>
        </Link>

        <div className="flex items-center justify-between gap-2 px-1">
          <Link
            href="/"
            className="rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[#71717a] transition-colors hover:bg-[#f4f4f6] hover:text-[#111216]"
          >
            Landing
          </Link>
          <a
            href={ROOT_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-end gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[#71717a] transition-colors hover:bg-[#f4f4f6] hover:text-[#111216]"
          >
            <span className="flex items-center gap-1.5">
              <svg viewBox="0 0 350 190" fill="none" className="h-3 w-auto shrink-0" aria-hidden="true">
                <g transform="translate(-46 -92)" fill="currentColor">
                  <path d="M 88,162 L 46,248 L 64,282 L 110,282 L 136,232 C 122,202 106,178 88,162 Z" />
                  <path d="M 122,92 L 88,162 C 145,188 180,235 190,282 L 236,282 L 264,232 C 245,165 188,118 122,92 Z" />
                  <path d="M 254,92 L 220,162 C 277,188 312,235 322,282 L 368,282 L 396,232 C 377,165 320,118 254,92 Z" />
                </g>
              </svg>
              <span>MYCA Holding</span>
            </span>
            <ArrowUpRight className="h-3 w-3 opacity-75" />
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-canvas">
      {/* Desktop Rail */}
      <aside className="hidden w-[228px] shrink-0 lg:block">{navContent}</aside>

      {/* Mobile Rail Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[240px] shrink-0">{navContent}</div>
          <button
            type="button"
            className="flex-1 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close overlay"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#ededf0] bg-white px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-full border border-[#ededf0] p-1.5 text-[#52525b] hover:bg-[#f4f4f6] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[15.5px] font-semibold tracking-tight text-[#111216]">
                {title || "MYCA Thread"}
              </h1>
              {subtitle && (
                <p className="truncate text-[12px] text-[#71717a]">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {actions}
            <Link
              href="/settings"
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium sm:inline-flex ${
                degradedChannels > 0
                  ? "border-[#fde68a] bg-[#fffbeb] text-[#b45309]"
                  : "border-[#d2e7fa] bg-[#eaf3fc] text-[#247bc7]"
              }`}
            >
              <Activity className="h-3 w-3" />
              <span>
                {degradedChannels > 0
                  ? `${degradedChannels} Channel Check`
                  : "All Channels Healthy"}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSimOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ededf0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111216] hover:bg-[#f4f4f6] lg:hidden"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#247bc7]" />
              <span>Simulate</span>
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
      </div>

      {/* Inbound Message Simulator Slide-Over */}
      {simOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/25">
          <div className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-surface">
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <div>
                <h2 className="font-display text-[16px] font-semibold text-ink">
                  Inbound Channel Simulator
                </h2>
                <p className="text-[12px] text-ink-muted">
                  Inject a live customer message to test AI agents, 24h timers, and workflows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimOpen(false)}
                className="rounded-md p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSimulate} className="flex flex-1 flex-col gap-4 overflow-auto p-5">
              <div>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Quick Scenarios
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_SCENARIOS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setSimChannel(preset.channel);
                        setSimName(preset.contactName);
                        setSimPhone(preset.phone);
                        setSimMsg(preset.message);
                      }}
                      className="rounded-md border border-hairline bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:border-emerald-brand hover:text-ink"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-ink-secondary">
                    Channel
                  </label>
                  <select
                    value={simChannel}
                    onChange={(e) => setSimChannel(e.target.value as ChannelType)}
                    className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] text-ink outline-none focus:border-emerald-brand"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="instagram">Instagram DM</option>
                    <option value="linkedin">LinkedIn Messaging</option>
                    <option value="messenger">Facebook Messenger</option>
                    <option value="email">Email</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-ink-secondary">
                    Phone / Handle
                  </label>
                  <input
                    value={simPhone}
                    onChange={(e) => setSimPhone(e.target.value)}
                    className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] text-ink outline-none focus:border-emerald-brand"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-ink-secondary">
                  Contact Name
                </label>
                <input
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] text-ink outline-none focus:border-emerald-brand"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-ink-secondary">
                  Customer Message
                </label>
                <textarea
                  rows={4}
                  value={simMsg}
                  onChange={(e) => setSimMsg(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] text-ink outline-none focus:border-emerald-brand"
                />
              </div>

              {simStatus && (
                <div className="rounded-lg border border-[#bddaf4] bg-[#e9f3fc] px-3 py-2 text-[12px] font-medium text-[#247bc7]">
                  {simStatus}
                </div>
              )}

              <div className="mt-auto flex items-center justify-end gap-2 border-t border-hairline pt-4">
                <button
                  type="button"
                  onClick={() => setSimOpen(false)}
                  className="rounded-lg border border-hairline px-3.5 py-2 text-[12px] font-medium text-ink-secondary hover:bg-subtle"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={simSending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-brand px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1d66a7] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{simSending ? "Delivering..." : "Deliver Inbound Message"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
