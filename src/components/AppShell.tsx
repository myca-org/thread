"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bot,
  CalendarClock,
  ChevronDown,
  GitBranch,
  Inbox,
  LayoutGrid,
  Menu,
  Moon,
  PauseCircle,
  Radio,
  Send,
  Settings,
  Sparkles,
  Sun,
  UserSquare2,
  X,
} from "lucide-react";
import type { ChannelHealth, ChannelType, WorkspaceSettings } from "@/lib/types";
import { ThreadLogo } from "@/components/ThreadLogo";
import { ROOT_SITE_URL } from "@/lib/urls";

function subscribeTheme(cb: () => void) {
  window.addEventListener("myca-theme-change", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("myca-theme-change", cb);
    window.removeEventListener("storage", cb);
  };
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerThemeSnapshot() {
  return false;
}

interface OverviewData {
  settings: WorkspaceSettings | null;
  channels: ChannelHealth[];
  counts: {
    open_conversations: number;
    unread_messages: number;
    total_contacts: number;
  };
}

interface NavItem {
  href: string;
  matchPaths?: string[];
  label: string;
  icon: typeof LayoutGrid;
  aiAccent?: boolean;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/contacts", label: "Contacts", icon: UserSquare2 },
  { href: "/ai-agents", label: "AI Agents", icon: Bot, aiAccent: true },
  { href: "/broadcasts", label: "Broadcasts", icon: Radio },
  { href: "/workflows", label: "Workflows", icon: GitBranch },
  {
    href: "/analytics",
    matchPaths: ["/analytics", "/reports"],
    label: "Reports",
    icon: BarChart3,
  },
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
  hideHeader = false,
}: {
  children: React.ReactNode;
  onSimulatedInbound?: (conversationId?: string) => void;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  hideHeader?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [simChannel, setSimChannel] = useState<ChannelType>("whatsapp");
  const [simName, setSimName] = useState("Nadia Kim");
  const [simPhone, setSimPhone] = useState("+1 415 555 0134");
  const [simMsg, setSimMsg] = useState(PRESET_SCENARIOS[0].message);
  const [simSending, setSimSending] = useState(false);
  const [simStatus, setSimStatus] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("myca-thread-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event("myca-theme-change"));
  };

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

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setWorkspaceMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const degradedChannels =
    overview?.channels.filter((c) => c.status !== "connected").length ?? 0;
  const unreadCount = overview?.counts.unread_messages ?? 0;

  const isNavActive = (item: NavItem) => {
    const paths = item.matchPaths ?? [item.href];
    return paths.some((p) => pathname === p || pathname?.startsWith(`${p}/`));
  };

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

  /* Slim Respond.io Platform Icon Rail */
  const slimRail = (
    <nav
      aria-label="Primary workspace navigation"
      className="relative z-30 flex h-full w-[54px] shrink-0 flex-col items-center justify-between border-r border-[#bdd7ff] bg-[#f0f6ff] py-3 select-none dark:border-[#233044] dark:bg-[#121822]"
    >
      <div className="flex w-full flex-col items-center">
        {/* Workspace Switcher Tile */}
        <div ref={menuRef} className="relative mb-4">
          <button
            type="button"
            onClick={() => setWorkspaceMenuOpen((v) => !v)}
            title="MYCA Thread Workspace"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#1a73ff] bg-white text-[13px] font-bold text-[#1a73ff] shadow-2xs transition-colors hover:bg-[#e5efff] dark:border-[#3b82f6] dark:bg-[#1a2436] dark:text-[#60a5fa] dark:hover:bg-[#23324a]"
          >
            M
          </button>

          {workspaceMenuOpen && (
            <div className="absolute top-0 left-12 z-50 w-64 rounded-xl border border-[#d5dbe3] bg-white p-2 shadow-xl dark:border-[#27303f] dark:bg-[#161b22]">
              <div className="flex items-center gap-2.5 rounded-lg bg-[#f7f9fc] px-2.5 py-2 dark:bg-[#1e2530]">
                <ThreadLogo variant="tile" className="h-7 w-7 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-[#282e35] dark:text-[#eef2f7]">
                    {overview?.settings?.workspace_name || "MYCA Thread"}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#616f80] dark:text-[#9aa7b8]">
                    <span>
                      {overview?.settings?.account_paused
                        ? "Paused · $0/mo"
                        : `Flat Growth · $${overview?.settings?.monthly_price_usd ?? 49}/mo`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-1.5 space-y-0.5 text-[12.5px]">
                <Link
                  href="/bookings"
                  onClick={() => setWorkspaceMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[#282e35] hover:bg-[#f2f4f7] dark:text-[#eef2f7] dark:hover:bg-[#1e2530]"
                >
                  <span className="flex items-center gap-2">
                    <CalendarClock className="h-3.5 w-3.5 text-[#1a73ff] dark:text-[#60a5fa]" />
                    Bookings & Calendar
                  </span>
                </Link>
                <Link
                  href="/settings?tab=billing"
                  onClick={() => setWorkspaceMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[#282e35] hover:bg-[#f2f4f7] dark:text-[#eef2f7] dark:hover:bg-[#1e2530]"
                >
                  <span className="flex items-center gap-2">
                    <PauseCircle className="h-3.5 w-3.5 text-[#616f80] dark:text-[#9aa7b8]" />
                    Plan & Billing
                  </span>
                  <span className="text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                    {overview?.counts.total_contacts ?? 9} / ∞
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#282e35] hover:bg-[#f2f4f7] dark:text-[#eef2f7] dark:hover:bg-[#1e2530]"
                >
                  <span className="flex items-center gap-2">
                    {isDark ? (
                      <Sun className="h-3.5 w-3.5 text-[#fbbf24]" />
                    ) : (
                      <Moon className="h-3.5 w-3.5 text-[#616f80]" />
                    )}
                    <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
                  </span>
                  <span className="rounded bg-[#eef4ff] px-1.5 py-0.5 text-[10px] font-semibold text-[#1a73ff] dark:bg-[#23324a] dark:text-[#60a5fa]">
                    {isDark ? "ON" : "OFF"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    setSimOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#1a73ff] hover:bg-[#eef4ff] dark:text-[#60a5fa] dark:hover:bg-[#1a2842]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Simulate Inbound Message</span>
                </button>
              </div>

              <div className="mt-1.5 border-t border-[#e2e7ee] pt-1.5 text-[12px] dark:border-[#27303f]">
                <Link
                  href="/"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[#616f80] hover:bg-[#f2f4f7] hover:text-[#282e35] dark:text-[#9aa7b8] dark:hover:bg-[#1e2530] dark:hover:text-[#eef2f7]"
                >
                  <span>Back to Landing</span>
                </Link>
                <a
                  href={ROOT_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[#616f80] hover:bg-[#f2f4f7] hover:text-[#282e35] dark:text-[#9aa7b8] dark:hover:bg-[#1e2530] dark:hover:text-[#eef2f7]"
                >
                  <span>MYCA Parent</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* 7 Core Respond.io Navigation Icons */}
        <div className="flex w-full flex-col items-center gap-1.5">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item);
            const showUnread = item.href === "/inbox" && unreadCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className="group relative flex h-9 w-full items-center justify-center"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-[8px] transition-all duration-150 ${
                    active
                      ? item.aiAccent
                        ? "bg-[#7370ff] text-white shadow-xs"
                        : "bg-[#1a73ff] text-white shadow-xs"
                      : "text-[#282e35] hover:bg-[#dceaff] hover:text-[#1a73ff] dark:text-[#c7d2e0] dark:hover:bg-[#1f2d42] dark:hover:text-[#60a5fa]"
                  }`}
                >
                  <Icon className="h-[19px] w-[19px] stroke-[1.85]" />
                </div>

                {showUnread && (
                  <span className="absolute top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff3b30] px-1 text-[9.5px] font-bold text-white tabular-nums ring-2 ring-[#f0f6ff] dark:ring-[#121822]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}

                <span className="pointer-events-none absolute left-[58px] z-50 hidden rounded-md bg-[#282e35] px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-white shadow-md group-hover:block dark:border dark:border-[#303a4a] dark:bg-[#1e2530]">
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Settings Gear */}
          <Link
            href="/settings"
            aria-label="Settings"
            className="group relative mt-0.5 flex h-9 w-full items-center justify-center"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-[8px] transition-all duration-150 ${
                pathname?.startsWith("/settings")
                  ? "bg-[#1a73ff] text-white shadow-xs"
                  : "text-[#282e35] hover:bg-[#dceaff] hover:text-[#1a73ff] dark:text-[#c7d2e0] dark:hover:bg-[#1f2d42] dark:hover:text-[#60a5fa]"
              }`}
            >
              <Settings className="h-[19px] w-[19px] stroke-[1.85]" />
            </div>
            {degradedChannels > 0 && (
              <span className="absolute top-1 right-2 h-2 w-2 rounded-full bg-[#fb8c00] ring-2 ring-[#f0f6ff] dark:ring-[#121822]" />
            )}
            <span className="pointer-events-none absolute left-[58px] z-50 hidden rounded-md bg-[#282e35] px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-white shadow-md group-hover:block dark:border dark:border-[#303a4a] dark:bg-[#1e2530]">
              Settings
            </span>
          </Link>
        </div>
      </div>

      {/* Bottom Utility Stack */}
      <div className="flex w-full flex-col items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="group relative flex h-9 w-full items-center justify-center"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#616f80] transition-colors hover:bg-[#dceaff] hover:text-[#1a73ff] dark:text-[#9aa7b8] dark:hover:bg-[#1f2d42] dark:hover:text-[#fbbf24]">
            {isDark ? (
              <Sun className="h-[18px] w-[18px] stroke-[1.85] text-[#fbbf24]" />
            ) : (
              <Moon className="h-[18px] w-[18px] stroke-[1.85]" />
            )}
          </div>
          <span className="pointer-events-none absolute left-[58px] z-50 hidden rounded-md bg-[#282e35] px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-white shadow-md group-hover:block dark:border dark:border-[#303a4a] dark:bg-[#1e2530]">
            {isDark ? "Light mode" : "Dark mode"}
          </span>
        </button>

        <Link
          href="/bookings"
          aria-label="Bookings"
          className="group relative flex h-9 w-full items-center justify-center"
        >
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-[8px] transition-all duration-150 ${
              pathname?.startsWith("/bookings")
                ? "bg-[#1a73ff] text-white shadow-xs"
                : "text-[#616f80] hover:bg-[#dceaff] hover:text-[#1a73ff] dark:text-[#9aa7b8] dark:hover:bg-[#1f2d42] dark:hover:text-[#60a5fa]"
            }`}
          >
            <CalendarClock className="h-[18px] w-[18px] stroke-[1.85]" />
          </div>
          <span className="pointer-events-none absolute left-[58px] z-50 hidden rounded-md bg-[#282e35] px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-white shadow-md group-hover:block dark:border dark:border-[#303a4a] dark:bg-[#1e2530]">
            Bookings
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setSimOpen(true)}
          aria-label="Simulate Inbound / Notifications"
          className="group relative flex h-9 w-full items-center justify-center"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] text-[#282e35] transition-colors hover:bg-[#dceaff] hover:text-[#1a73ff] dark:text-[#c7d2e0] dark:hover:bg-[#1f2d42] dark:hover:text-[#60a5fa]">
            <Bell className="h-[18px] w-[18px] stroke-[1.85]" />
          </div>
          <span className="absolute top-0.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1a73ff] px-1 text-[9px] font-bold text-white ring-2 ring-[#f0f6ff] dark:ring-[#121822]">
            <Sparkles className="h-2.5 w-2.5" />
          </span>
          <span className="pointer-events-none absolute left-[58px] z-50 hidden rounded-md bg-[#282e35] px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap text-white shadow-md group-hover:block dark:border dark:border-[#303a4a] dark:bg-[#1e2530]">
            Inbound Simulator
          </span>
        </button>

        {/* User Avatar */}
        <button
          type="button"
          onClick={() => setWorkspaceMenuOpen((v) => !v)}
          title="Shelden R. · Workspace Owner"
          className="mt-1 flex h-8 w-8 items-center justify-center rounded-full border border-[#bdd7ff] bg-[#dceaff] text-[12px] font-semibold text-[#1a73ff] transition-transform hover:scale-105 dark:border-[#2e4363] dark:bg-[#1d2c44] dark:text-[#60a5fa]"
        >
          SR
        </button>
      </div>
    </nav>
  );

  /* Mobile Full Drawer */
  const mobileDrawer = (
    <div className="flex h-full flex-col justify-between border-r border-[#bdd7ff] bg-[#f0f6ff] p-3 text-[#282e35] dark:border-[#233044] dark:bg-[#121822] dark:text-[#eef2f7]">
      <div>
        <div className="flex items-center justify-between border-b border-[#bdd7ff] pb-3 dark:border-[#233044]">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <ThreadLogo variant="tile" className="h-8 w-8 shrink-0" />
            <div>
              <div className="text-[14px] font-semibold text-[#282e35] dark:text-[#eef2f7]">
                MYCA Thread
              </div>
              <div className="text-[11px] text-[#616f80] dark:text-[#9aa7b8]">Workspace</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1.5 text-[#616f80] hover:bg-[#dceaff] dark:text-[#9aa7b8] dark:hover:bg-[#1f2d42]"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-3 space-y-1">
          {[
            ...PRIMARY_NAV_ITEMS,
            { href: "/bookings", label: "Bookings", icon: CalendarClock },
            { href: "/settings", label: "Settings", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#1a73ff] text-white"
                    : "text-[#282e35] hover:bg-[#dceaff] dark:text-[#c7d2e0] dark:hover:bg-[#1f2d42]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.href === "/inbox" && unreadCount > 0 && (
                  <span className="rounded-full bg-[#ff3b30] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-lg border border-[#bdd7ff] bg-white px-3 py-2 text-[12.5px] font-medium text-[#282e35] dark:border-[#233044] dark:bg-[#161b22] dark:text-[#eef2f7]"
        >
          <span className="flex items-center gap-2">
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-[#fbbf24]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#616f80]" />
            )}
            <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
          </span>
          <span className="text-[11px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
            {isDark ? "ON" : "OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            setSimOpen(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1a73ff] px-3 py-2 text-[12.5px] font-semibold text-white"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Simulate Inbound</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f7f9fc] text-[#282e35] dark:bg-[#0e1117] dark:text-[#eef2f7]">
      {/* Desktop Slim Icon Rail */}
      <div className="hidden h-full lg:block">{slimRail}</div>

      {/* Mobile Rail Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[240px] shrink-0">{mobileDrawer}</div>
          <button
            type="button"
            className="flex-1 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close overlay"
          />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {!hideHeader ? (
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#e2e7ee] bg-white px-4 lg:px-5 dark:border-[#27303f] dark:bg-[#161b22]">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg border border-[#e2e7ee] p-1.5 text-[#616f80] hover:bg-[#f2f4f7] lg:hidden dark:border-[#27303f] dark:text-[#9aa7b8] dark:hover:bg-[#1e2530]"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center gap-2.5">
                <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#282e35] dark:text-[#eef2f7]">
                  {title || "MYCA Thread"}
                </h1>
                {subtitle && (
                  <span className="hidden truncate border-l border-[#e2e7ee] pl-2.5 text-[12px] text-[#616f80] md:inline dark:border-[#27303f] dark:text-[#9aa7b8]">
                    {subtitle}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {actions}
              <Link
                href="/settings?tab=channels"
                className={`hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-medium sm:inline-flex ${
                  degradedChannels > 0
                    ? "border-[#ffd8a8] bg-[#fff4e5] text-[#d97706] dark:border-[#523916] dark:bg-[#33240f] dark:text-[#fbbf24]"
                    : "border-[#bdd7ff] bg-[#eef4ff] text-[#1a73ff] dark:border-[#243d66] dark:bg-[#172845] dark:text-[#60a5fa]"
                }`}
              >
                <Activity className="h-3 w-3" />
                <span>
                  {degradedChannels > 0
                    ? `${degradedChannels} Channel Check`
                    : "Channels Connected"}
                </span>
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                className="inline-flex items-center justify-center rounded-md border border-[#e2e7ee] bg-white p-1.5 text-[#616f80] hover:bg-[#f2f4f7] lg:hidden dark:border-[#27303f] dark:bg-[#1e2530] dark:text-[#9aa7b8]"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-[#fbbf24]" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setSimOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e7ee] bg-white px-2.5 py-1 text-[12px] font-medium text-[#282e35] hover:bg-[#f2f4f7] dark:border-[#27303f] dark:bg-[#1e2530] dark:text-[#eef2f7] dark:hover:bg-[#27303f]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#1a73ff] dark:text-[#60a5fa]" />
                <span className="hidden sm:inline">Simulate</span>
                <ChevronDown className="h-3 w-3 text-[#8a95a5] sm:hidden" />
              </button>
            </div>
          </header>
        ) : (
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#e2e7ee] bg-white px-3 lg:hidden dark:border-[#27303f] dark:bg-[#161b22]">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#e2e7ee] px-2.5 py-1 text-[12.5px] font-medium text-[#282e35] dark:border-[#27303f] dark:text-[#eef2f7]"
            >
              <Menu className="h-4 w-4" />
              <span>{title || "Menu"}</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                className="rounded-md border border-[#e2e7ee] p-1.5 text-[#616f80] dark:border-[#27303f] dark:text-[#9aa7b8]"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-[#fbbf24]" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setSimOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#eef4ff] px-2.5 py-1 text-[12px] font-medium text-[#1a73ff] dark:bg-[#1a2842] dark:text-[#60a5fa]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Simulate</span>
              </button>
            </div>
          </div>
        )}

        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
      </div>

      {/* Inbound Message Simulator Slide-Over */}
      {simOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#e2e7ee] bg-white dark:border-[#27303f] dark:bg-[#161b22]">
            <div className="flex items-center justify-between border-b border-[#e2e7ee] px-5 py-4 dark:border-[#27303f]">
              <div>
                <h2 className="text-[15px] font-semibold text-[#282e35] dark:text-[#eef2f7]">
                  Inbound Channel Simulator
                </h2>
                <p className="text-[12px] text-[#616f80] dark:text-[#9aa7b8]">
                  Test AI Agents, 24h Meta timers, and Workflows with a live inbound message.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimOpen(false)}
                className="rounded-md p-1.5 text-[#616f80] hover:bg-[#f2f4f7] hover:text-[#282e35] dark:text-[#9aa7b8] dark:hover:bg-[#1e2530] dark:hover:text-[#eef2f7]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSimulate} className="flex flex-1 flex-col gap-4 overflow-auto p-5">
              <div>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#616f80] dark:text-[#9aa7b8]">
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
                      className="rounded-md border border-[#e2e7ee] bg-[#f7f9fc] px-2.5 py-1 text-[11.5px] font-medium text-[#282e35] hover:border-[#1a73ff] hover:text-[#1a73ff] dark:border-[#27303f] dark:bg-[#1e2530] dark:text-[#eef2f7] dark:hover:border-[#3b82f6] dark:hover:text-[#60a5fa]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#616f80] dark:text-[#9aa7b8]">
                    Channel
                  </label>
                  <select
                    value={simChannel}
                    onChange={(e) => setSimChannel(e.target.value as ChannelType)}
                    className="w-full rounded-lg border border-[#e2e7ee] bg-white px-3 py-2 text-[13px] text-[#282e35] outline-none focus:border-[#1a73ff] dark:border-[#27303f] dark:bg-[#0e1117] dark:text-[#eef2f7]"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="instagram">Instagram DM</option>
                    <option value="linkedin">LinkedIn Messaging</option>
                    <option value="messenger">Facebook Messenger</option>
                    <option value="email">Email</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#616f80] dark:text-[#9aa7b8]">
                    Phone / Handle
                  </label>
                  <input
                    value={simPhone}
                    onChange={(e) => setSimPhone(e.target.value)}
                    className="w-full rounded-lg border border-[#e2e7ee] bg-white px-3 py-2 font-mono text-[12px] text-[#282e35] outline-none focus:border-[#1a73ff] dark:border-[#27303f] dark:bg-[#0e1117] dark:text-[#eef2f7]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#616f80] dark:text-[#9aa7b8]">
                  Contact Name
                </label>
                <input
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e7ee] bg-white px-3 py-2 text-[13px] text-[#282e35] outline-none focus:border-[#1a73ff] dark:border-[#27303f] dark:bg-[#0e1117] dark:text-[#eef2f7]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#616f80] dark:text-[#9aa7b8]">
                  Customer Message
                </label>
                <textarea
                  rows={4}
                  value={simMsg}
                  onChange={(e) => setSimMsg(e.target.value)}
                  className="w-full rounded-lg border border-[#e2e7ee] bg-white px-3 py-2 text-[13px] text-[#282e35] outline-none focus:border-[#1a73ff] dark:border-[#27303f] dark:bg-[#0e1117] dark:text-[#eef2f7]"
                />
              </div>

              {simStatus && (
                <div className="rounded-lg border border-[#bdd7ff] bg-[#eef4ff] px-3 py-2 text-[12px] font-medium text-[#1a73ff] dark:border-[#243d66] dark:bg-[#172845] dark:text-[#60a5fa]">
                  {simStatus}
                </div>
              )}

              <div className="mt-auto flex items-center justify-end gap-2 border-t border-[#e2e7ee] pt-4 dark:border-[#27303f]">
                <button
                  type="button"
                  onClick={() => setSimOpen(false)}
                  className="rounded-lg border border-[#e2e7ee] px-3.5 py-2 text-[12px] font-medium text-[#616f80] hover:bg-[#f2f4f7] dark:border-[#27303f] dark:text-[#9aa7b8] dark:hover:bg-[#1e2530]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={simSending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a73ff] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#005ce6] disabled:opacity-60"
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
