"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  Globe,
  MessageSquare,
  PauseCircle,
  PhoneCall,
  PlayCircle,
  Plug,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Tag,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge } from "@/components/ChannelBadge";
import type { ChannelHealth, Integration, WhatsAppTemplate, WorkspaceSettings } from "@/lib/types";

type SettingsSection =
  | "general"
  | "billing"
  | "users"
  | "teams"
  | "channels"
  | "integrations"
  | "growth_widgets"
  | "lifecycle"
  | "snippets"
  | "ai_assist"
  | "calls"
  | "data_import";

type CatalogTab = "all" | "business" | "calls" | "sms" | "email" | "live_chat";

interface SidebarGroup {
  title: string;
  items: Array<{
    id: SettingsSection;
    label: string;
    icon: typeof ClipboardList;
    badge?: string;
  }>;
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    title: "General settings",
    items: [
      { id: "general", label: "General info", icon: Building2 },
      { id: "billing", label: "Billing & MAC", icon: CreditCard },
    ],
  },
  {
    title: "User role settings",
    items: [
      { id: "users", label: "User settings", icon: UserPlus },
      { id: "teams", label: "Team settings", icon: Users },
    ],
  },
  {
    title: "Apps",
    items: [
      { id: "channels", label: "Channels", icon: ClipboardList },
      { id: "integrations", label: "Integrations", icon: Plug },
      { id: "growth_widgets", label: "Growth widgets", icon: QrCode },
    ],
  },
  {
    title: "Inbox settings",
    items: [
      { id: "lifecycle", label: "Lifecycle", icon: Tag },
      { id: "snippets", label: "Snippets", icon: FileText },
      { id: "ai_assist", label: "AI Assist", icon: Sparkles },
      { id: "calls", label: "Calls", icon: PhoneCall, badge: "new" },
    ],
  },
  {
    title: "Data settings",
    items: [{ id: "data_import", label: "Import & Export", icon: Upload }],
  },
];

interface CatalogCardItem {
  id: string;
  name: string;
  description: string;
  category: Exclude<CatalogTab, "all">;
  badge?: "Popular" | "Beta";
  mappedChannelId?: string;
  accentBg: string;
  accentFg: string;
}

const CHANNEL_CATALOG: CatalogCardItem[] = [
  {
    id: "wa_platform",
    name: "WhatsApp Business Platform (API)",
    description:
      "Connect WhatsApp Business API via Meta to enable seamless customer engagement and support.",
    category: "business",
    badge: "Popular",
    mappedChannelId: "whatsapp",
    accentBg: "bg-[#e7f4ee] dark:bg-[#113124]",
    accentFg: "text-[#0d7a5a] dark:text-[#4ade80]",
  },
  {
    id: "instagram",
    name: "Instagram",
    description:
      "Connect Instagram to reply to private DMs, story replies, and build strong brand connections.",
    category: "business",
    badge: "Popular",
    mappedChannelId: "instagram",
    accentBg: "bg-[#fbeff4] dark:bg-[#361829]",
    accentFg: "text-[#9f2d5e] dark:text-[#f472b6]",
  },
  {
    id: "messenger",
    name: "Facebook Messenger",
    description:
      "Connect Facebook Messenger to engage with your customers on the world's largest social media platform.",
    category: "business",
    mappedChannelId: "messenger",
    accentBg: "bg-[#edf3fc] dark:bg-[#172845]",
    accentFg: "text-[#2557a7] dark:text-[#60a5fa]",
  },
  {
    id: "linkedin",
    name: "LinkedIn Messaging",
    description:
      "Sync B2B founder & executive LinkedIn threads directly alongside WhatsApp and email.",
    category: "business",
    badge: "Popular",
    mappedChannelId: "linkedin",
    accentBg: "bg-[#eef4fa] dark:bg-[#172840]",
    accentFg: "text-[#1d4e89] dark:text-[#60a5fa]",
  },
  {
    id: "tiktok",
    name: "TikTok Business Messaging",
    description:
      "Connect TikTok Business Messaging to engage with a whole new audience from TikTok.",
    category: "business",
    badge: "Beta",
    accentBg: "bg-subtle",
    accentFg: "text-ink",
  },
  {
    id: "telnyx_voip",
    name: "VoIP & WhatsApp Calls",
    description:
      "Handle inbound & outbound VoIP calls and WhatsApp API voice calls directly in your Inbox.",
    category: "calls",
    badge: "Popular",
    mappedChannelId: "voip",
    accentBg: "bg-[#fff4e5] dark:bg-[#33240f]",
    accentFg: "text-[#b45309]",
  },
  {
    id: "twilio_sms",
    name: "Twilio SMS",
    description:
      "Connect Twilio SMS numbers for high-deliverability appointment reminders and fallback messaging.",
    category: "sms",
    accentBg: "bg-[#ffebee] dark:bg-[#36191b]",
    accentFg: "text-[#c62828] dark:text-[#fca5a5]",
  },
  {
    id: "gmail_email",
    name: "Google Workspace & Email",
    description:
      "Sync Gmail, Outlook, or custom SMTP threads into unified customer timelines.",
    category: "email",
    mappedChannelId: "email",
    accentBg: "bg-[#f2efe8]",
    accentFg: "text-[#495952]",
  },
  {
    id: "website_chat",
    name: "Website Live Chat",
    description:
      "Embed a lightweight live chat widget on your site that hands off seamlessly to WhatsApp.",
    category: "live_chat",
    accentBg: "bg-[#eef4ff] dark:bg-[#1a2842]",
    accentFg: "text-[#1a73ff] dark:text-[#60a5fa]",
  },
  {
    id: "custom_channel",
    name: "Custom Channel (Webhook)",
    description:
      "Connect any proprietary app or messaging channel via MYCA Thread inbound/outbound webhooks.",
    category: "live_chat",
    accentBg: "bg-[#f0f0ff] dark:bg-[#212040]",
    accentFg: "text-[#7370ff] dark:text-[#a5a3ff]",
  },
];

const CATALOG_TABS: Array<{ id: CatalogTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "business", label: "Business Messaging" },
  { id: "calls", label: "Calls" },
  { id: "sms", label: "SMS" },
  { id: "email", label: "Email" },
  { id: "live_chat", label: "Live Chat" },
];

const SECTION_META: Record<SettingsSection, { title: string; subtitle: string }> = {
  channels: {
    title: "Channel Catalog",
    subtitle:
      "Manage your messaging channels, monitor live Graph API health, and discover new ones.",
  },
  general: {
    title: "General info",
    subtitle: "Workspace identity, flat-rate plan summary, and pause controls.",
  },
  billing: {
    title: "Billing & MAC Calculator",
    subtitle: "Transparent $49/mo flat pricing with unlimited contacts and $0/mo seasonal pause.",
  },
  users: {
    title: "User settings",
    subtitle: "Operators and AI teammates collaborating in your workspace.",
  },
  teams: {
    title: "Team settings",
    subtitle: "Department routing pools for Sales, Support, and Onboarding.",
  },
  integrations: {
    title: "Integrations",
    subtitle: "Connect HubSpot, Salesforce, Google Calendar, and outbound webhooks.",
  },
  growth_widgets: {
    title: "Growth widgets",
    subtitle: "WhatsApp click-to-chat links, QR codes, and website launcher widgets.",
  },
  lifecycle: {
    title: "Lifecycle",
    subtitle: "Track contacts from first interaction to booked call and recurring revenue.",
  },
  snippets: {
    title: "Snippets & Templates",
    subtitle: "Pre-approved Meta WhatsApp templates and instant team quick replies.",
  },
  ai_assist: {
    title: "AI Assist",
    subtitle: "Configure automatic lead qualification, handoff thresholds, and tone.",
  },
  calls: {
    title: "Calls",
    subtitle: "Inbound VoIP and WhatsApp API voice routing inside your unified thread.",
  },
  data_import: {
    title: "Import & Export",
    subtitle: "Migrate contacts from Respond.io, HubSpot, or CSV with automatic deduplication.",
  },
};

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab") as SettingsSection | null;
  const section: SettingsSection =
    rawTab && SECTION_META[rawTab] ? rawTab : "channels";

  const setSection = useCallback(
    (next: SettingsSection) => {
      router.replace(`/settings?tab=${next}`);
    },
    [router]
  );

  const [catalogTab, setCatalogTab] = useState<CatalogTab>("all");
  const [catalogSearch, setCatalogSearch] = useState("");

  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [channels, setChannels] = useState<ChannelHealth[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [macContacts, setMacContacts] = useState(5000);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookTestResult, setWebhookTestResult] = useState<string | null>(null);
  const [reconnectingId, setReconnectingId] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    const res = await fetch("/api/settings", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      settings: WorkspaceSettings;
      channels: ChannelHealth[];
      integrations: Integration[];
    };
    setSettings(data.settings);
    setChannels(data.channels);
    setIntegrations(data.integrations);
    setWebhookUrl(data.settings?.webhook_url || "");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            settings: WorkspaceSettings;
            channels: ChannelHealth[];
            integrations: Integration[];
          } | null
        ) => {
          if (!active || !data) return;
          setSettings(data.settings);
          setChannels(data.channels);
          setIntegrations(data.integrations);
          setWebhookUrl(data.settings?.webhook_url || "");
        }
      )
      .catch(() => {});

    fetch("/api/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { templates?: WhatsAppTemplate[] } | null) => {
        if (active && d?.templates) setTemplates(d.templates);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleTogglePause = async () => {
    if (!settings) return;
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_pause",
        account_paused: !settings.account_paused,
      }),
    });
    await loadSettings();
  };

  const handleReconnectChannel = async (channelId: string) => {
    setReconnectingId(channelId);
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reconnect_channel", channelId }),
      });
      await loadSettings();
    } finally {
      setReconnectingId(null);
    }
  };

  const handleToggleIntegration = async (integrationId: string) => {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_integration", integrationId }),
    });
    await loadSettings();
  };

  const handleTestWebhook = async () => {
    setWebhookTestResult(null);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_settings", webhook_url: webhookUrl }),
    });
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test_webhook" }),
    });
    const data = (await res.json()) as {
      webhookTest?: { status: number; latencyMs: number };
    };
    if (data.webhookTest) {
      setWebhookTestResult(
        `HTTP ${data.webhookTest.status} OK · ${data.webhookTest.latencyMs}ms`
      );
    }
    await loadSettings();
  };

  const respondIoEstimated = Math.round(79 + Math.max(0, macContacts - 1000) * 0.045);
  const annualSavings = Math.max(0, (respondIoEstimated - 49) * 12);

  const filteredCatalog = useMemo(() => {
    return CHANNEL_CATALOG.filter((item) => {
      if (catalogTab !== "all" && item.category !== catalogTab) return false;
      if (catalogSearch.trim()) {
        const q = catalogSearch.toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [catalogTab, catalogSearch]);

  const meta = SECTION_META[section];

  return (
    <AppShell title="Workspace Settings" hideHeader>
      <div className="flex h-full w-full overflow-hidden bg-surface">
        {/* Left Respond.io Workspace Settings Secondary Sidebar (215px) */}
        <aside className="hidden w-[215px] shrink-0 flex-col border-r border-hairline bg-surface pt-3 md:flex">
          <div className="px-4 pb-3">
            <span className="text-[15px] font-semibold text-ink">
              Workspace settings
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-2.5 pb-6">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.title} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[11.5px] font-semibold text-ink-secondary">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSection(item.id)}
                      className={`flex h-8 w-full items-center justify-between rounded-[6px] px-2.5 text-left text-[13px] transition-colors ${
                        active
                          ? "bg-[#eef4ff] dark:bg-[#1a2842] font-medium text-[#1a73ff] dark:text-[#60a5fa]"
                          : "text-ink-secondary hover:bg-subtle hover:text-ink"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-[#1a73ff] dark:text-[#60a5fa]" : "text-ink-secondary"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="rounded bg-[#eef4ff] dark:bg-[#1a2842] px-1.5 py-0.5 text-[10px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] uppercase">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* Right Respond.io Settings Content Pane */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface">
          {/* Mobile Section Selector */}
          <div className="flex items-center gap-2 overflow-x-auto border-b border-hairline px-4 py-2 md:hidden">
            {SIDEBAR_GROUPS.flatMap((g) => g.items).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium ${
                  section === item.id
                    ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                    : "bg-subtle text-ink-secondary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Sticky Top Setting Header (matches Respond.io .setting-layout) */}
          <div className="border-b border-hairline px-5 pt-3 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <Link
                    href="/dashboard"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-ink hover:bg-subtle"
                    title="Back to Dashboard"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <ClipboardList className="h-4 w-4 text-ink" />
                  <h1 className="text-[16px] font-semibold text-ink">{meta.title}</h1>
                </div>
                <p className="mt-0.5 pl-[38px] text-[12.5px] text-ink-secondary">{meta.subtitle}</p>
              </div>

              <div className="flex items-center gap-2 pl-[38px] sm:pl-0">
                <span
                  className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold ${
                    settings?.account_paused
                      ? "bg-[#fff4e5] dark:bg-[#33240f] text-[#b45309]"
                      : "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                  }`}
                >
                  {settings?.account_paused ? "PAUSED ($0/mo)" : "FLAT $49/mo · UNLIMITED"}
                </span>
              </div>
            </div>
          </div>

          {/* Channel Catalog Tabs Row (when on Channels section — exact Respond.io tabs!) */}
          {section === "channels" && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 pt-3">
              <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
                {CATALOG_TABS.map((tab) => {
                  const active = catalogTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCatalogTab(tab.id)}
                      className={`relative px-3.5 pb-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? "text-[#1a73ff] dark:text-[#60a5fa]"
                          : "text-ink-secondary hover:text-ink"
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative mb-2 w-full sm:w-60">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-ink-muted" />
                <input
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Search channels..."
                  className="w-full rounded-md border border-hairline bg-canvas py-1.5 pr-3 pl-8 text-[12.5px] text-ink outline-none focus:border-[#1a73ff] focus:bg-surface"
                />
              </div>
            </div>
          )}

          {/* Scrollable Main Section Body */}
          <div className="flex-1 overflow-y-auto p-6">
            {section === "channels" && (
              <div className="space-y-6">
                {/* Connected Channel Health Monitor */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-ink">
                      Connected Channels ({channels.length})
                    </h2>
                    <span className="text-[12px] text-ink-secondary">
                      Live Graph API & SIP heartbeat diagnostics
                    </span>
                  </div>
                  <div className="divide-y divide-hairline rounded-[8px] border border-hairline bg-surface">
                    {channels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <ChannelBadge channel={ch.id} />
                          <div>
                            <div className="text-[13px] font-semibold text-ink">
                              {ch.name}{" "}
                              <span className="font-mono text-[11px] font-normal text-ink-secondary">
                                ({ch.account_label})
                              </span>
                            </div>
                            <div className="text-[12px] text-ink-secondary">{ch.health_note}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                              ch.status === "connected"
                                ? "bg-[#e7f7ec] dark:bg-[#113124] text-[#1f8a4c] dark:text-[#4ade80]"
                                : "bg-[#fff4e5] dark:bg-[#33240f] text-[#d97706]"
                            }`}
                          >
                            {ch.status} · {ch.latency_ms}ms
                          </span>
                          <button
                            type="button"
                            disabled={reconnectingId === ch.id}
                            onClick={() => handleReconnectChannel(ch.id)}
                            className="inline-flex items-center gap-1.5 rounded-[6px] border border-hairline bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-subtle"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                reconnectingId === ch.id ? "animate-spin" : ""
                              }`}
                            />
                            <span>Run Diagnostic</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Respond.io Channel Catalog Grid */}
                <div>
                  <h2 className="mb-3 text-[14px] font-semibold text-ink">
                    {CATALOG_TABS.find((t) => t.id === catalogTab)?.label || "All Channels"}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredCatalog.map((item) => {
                      const liveChannel = item.mappedChannelId
                        ? channels.find((c) => c.id === item.mappedChannelId)
                        : undefined;
                      const connected = liveChannel?.status === "connected";

                      return (
                        <div
                          key={item.id}
                          className="relative flex flex-col justify-between rounded-[8px] border border-hairline bg-surface p-4 transition-colors hover:border-[#bdd7ff] dark:hover:border-[#3b598a]"
                        >
                          {item.badge && (
                            <span
                              className={`absolute top-3 right-3 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                item.badge === "Popular"
                                  ? "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                                  : "bg-[#f0f0ff] dark:bg-[#212040] text-[#7370ff] dark:text-[#a5a3ff]"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}

                          <div>
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-[8px] text-[13px] font-bold ${item.accentBg} ${item.accentFg}`}
                            >
                              {item.name.slice(0, 2).toUpperCase()}
                            </div>
                            <h3 className="mt-3 pr-14 text-[14px] font-semibold text-ink">
                              {item.name}
                            </h3>
                            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary">
                              {item.description}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between pt-2">
                            {liveChannel ? (
                              <>
                                <span
                                  className={`inline-flex items-center gap-1 text-[11.5px] font-medium ${
                                    connected ? "text-[#1f8a4c] dark:text-[#4ade80]" : "text-[#d97706]"
                                  }`}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {connected ? "Connected" : "Needs Check"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleReconnectChannel(liveChannel.id)}
                                  className="rounded-[6px] border border-[#1a73ff] bg-surface px-3 py-1 text-[12px] font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:bg-[#eef4ff] dark:hover:bg-[#1a2842]"
                                >
                                  {reconnectingId === liveChannel.id ? "Checking..." : "Manage"}
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="text-[11.5px] text-ink-muted">Ready to add</span>
                                <button
                                  type="button"
                                  onClick={() => setSection("integrations")}
                                  className="rounded-[6px] bg-[#1a73ff] px-3.5 py-1 text-[12px] font-medium text-white hover:bg-[#005ce6]"
                                >
                                  Connect
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {(section === "general" || section === "billing") && (
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="flex flex-col justify-between rounded-[8px] border border-hairline bg-surface p-5 lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1a73ff] dark:text-[#60a5fa]">
                        Zero-Surprise Billing
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                          settings?.account_paused
                            ? "bg-[#fff4e5] dark:bg-[#33240f] text-[#b45309]"
                            : "bg-[#eef4ff] dark:bg-[#1a2842] text-[#1a73ff] dark:text-[#60a5fa]"
                        }`}
                      >
                        {settings?.account_paused ? "PAUSED ($0/mo)" : "ACTIVE ($49/mo)"}
                      </span>
                    </div>
                    <h2 className="mt-2 text-[17px] font-semibold text-ink">
                      {settings?.plan_name || "Flat Growth (Unlimited Contacts)"}
                    </h2>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary">
                      Unlimited contacts, unlimited AI playbooks, native scheduling, and LinkedIn
                      bridge included. Pause anytime at $0/mo — your threads and contacts stay
                      safe.
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
                    <div className="text-[12px] text-ink-secondary">
                      {settings?.account_paused
                        ? "Billing frozen cleanly at $0/mo."
                        : "Next flat invoice: $49.00"}
                    </div>
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className={`inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                        settings?.account_paused
                          ? "bg-[#1a73ff] text-white hover:bg-[#005ce6]"
                          : "border border-[#ffd8a8] dark:border-[#523916] bg-[#fff4e5] dark:bg-[#33240f] text-[#b45309] hover:bg-[#ffe8cc]"
                      }`}
                    >
                      {settings?.account_paused ? (
                        <>
                          <PlayCircle className="h-4 w-4" />
                          <span>Resume Workspace</span>
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-4 w-4" />
                          <span>Pause Account ($0/mo)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="rounded-[8px] border border-hairline bg-surface p-5 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-semibold text-ink">
                        Monthly Active Contact (MAC) Spike Calculator
                      </h2>
                      <p className="text-[12px] text-ink-secondary">
                        See what a sudden inbound DM spike costs on MAC-based CRMs vs. MYCA Thread.
                      </p>
                    </div>
                    <span className="font-mono text-[14px] font-semibold text-ink tabular-nums">
                      {macContacts.toLocaleString()} contacts/mo
                    </span>
                  </div>

                  <input
                    type="range"
                    min={500}
                    max={25000}
                    step={500}
                    value={macContacts}
                    onChange={(e) => setMacContacts(Number(e.target.value))}
                    className="mt-4 w-full accent-[#1a73ff]"
                  />

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-[8px] border border-hairline bg-canvas p-3">
                      <div className="text-[11px] text-ink-secondary">Typical MAC Platform</div>
                      <div className="mt-1 font-mono text-[20px] font-semibold text-[#e53935] dark:text-[#f87171] tabular-nums">
                        ~${respondIoEstimated}/mo
                      </div>
                    </div>
                    <div className="rounded-[8px] border border-[#bdd7ff] dark:border-[#294066] bg-[#eef4ff] dark:bg-[#1a2842] p-3">
                      <div className="text-[11px] text-[#1a73ff] dark:text-[#60a5fa]">MYCA Thread Flat</div>
                      <div className="mt-1 font-mono text-[20px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
                        $49/mo
                      </div>
                    </div>
                    <div className="rounded-[8px] border border-hairline bg-[#282e35] p-3 text-white dark:bg-[#1b222d]">
                      <div className="text-[11px] text-[#aebbc9]">Estimated Yearly Savings</div>
                      <div className="mt-1 font-mono text-[20px] font-semibold text-[#75b8ff] tabular-nums">
                        ${annualSavings.toLocaleString()}/yr
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === "integrations" && (
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="rounded-[8px] border border-hairline bg-surface p-5 lg:col-span-7">
                  <div className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                    <h2 className="text-[15px] font-semibold text-ink">
                      CRM & Stack Connectors
                    </h2>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {integrations.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-[8px] border border-hairline bg-canvas p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                            <span>{item.name}</span>
                            {item.connected && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#1f8a4c] dark:text-[#4ade80]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[12px] text-ink-secondary">
                            {item.config_summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleIntegration(item.id)}
                          className={`shrink-0 rounded-[6px] px-2.5 py-1 text-[11.5px] font-semibold ${
                            item.connected
                              ? "bg-[#e7f7ec] dark:bg-[#113124] text-[#1f8a4c] dark:text-[#4ade80]"
                              : "border border-hairline bg-surface text-ink hover:bg-subtle"
                          }`}
                        >
                          {item.connected ? "Connected" : "Connect"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[8px] border border-hairline bg-surface p-5 lg:col-span-5">
                  <h2 className="text-[15px] font-semibold text-ink">
                    Outbound Webhook & Meta API Endpoint
                  </h2>
                  <p className="mt-1 text-[12px] text-ink-secondary">
                    Incoming WhatsApp Cloud API endpoint:{" "}
                    <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px]">
                      /api/webhooks/whatsapp
                    </code>
                  </p>

                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Outbound Event Webhook URL
                      </label>
                      <input
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-[#1a73ff] focus:bg-surface"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleTestWebhook}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#005ce6]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Save & Ping Webhook</span>
                    </button>

                    {webhookTestResult && (
                      <div className="rounded-[6px] border border-[#bdd7ff] dark:border-[#294066] bg-[#eef4ff] dark:bg-[#1a2842] px-3 py-2 font-mono text-[11.5px] text-[#1a73ff] dark:text-[#60a5fa]">
                        {webhookTestResult}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {section === "lifecycle" && (
              <div className="max-w-3xl space-y-3">
                {[
                  {
                    stage: "New Lead",
                    desc: "First inbound WhatsApp, Instagram, LinkedIn, or Live Chat inquiry.",
                    color: "bg-[#616f80]",
                  },
                  {
                    stage: "Qualified",
                    desc: "AI Agent captured budget, timeline, or contact volume intent.",
                    color: "bg-[#1a73ff]",
                  },
                  {
                    stage: "Booked",
                    desc: "Demo or discovery call scheduled via native booking card.",
                    color: "bg-[#7370ff]",
                  },
                  {
                    stage: "Customer",
                    desc: "Closed-won workspace active on Flat $49/mo plan.",
                    color: "bg-[#22c55e]",
                  },
                  {
                    stage: "At Risk",
                    desc: "Escalation keyword detected or CSAT drop flagged for human follow-up.",
                    color: "bg-[#e53935]",
                  },
                ].map((item) => (
                  <div
                    key={item.stage}
                    className="flex items-center justify-between rounded-[8px] border border-hairline bg-surface px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      <div>
                        <div className="text-[13.5px] font-semibold text-ink">
                          {item.stage}
                        </div>
                        <div className="text-[12px] text-ink-secondary">{item.desc}</div>
                      </div>
                    </div>
                    <span className="rounded-md bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
                      AI Auto-Update
                    </span>
                  </div>
                ))}
              </div>
            )}

            {section === "snippets" && (
              <div className="space-y-3">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-[8px] border border-hairline bg-surface p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[13.5px] font-semibold text-ink">
                          {tpl.name}
                        </span>
                        <span className="rounded bg-[#eef4ff] dark:bg-[#1a2842] px-2 py-0.5 text-[11px] font-medium text-[#1a73ff] dark:text-[#60a5fa]">
                          {tpl.category}
                        </span>
                      </div>
                      <span className="font-mono text-[11.5px] text-ink-secondary">
                        Meta fee: ${tpl.estimated_cost_usd.toFixed(3)}
                      </span>
                    </div>
                    <p className="mt-2 rounded-md bg-canvas p-2.5 text-[12.5px] text-ink-secondary">
                      {tpl.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {(section === "users" ||
              section === "teams" ||
              section === "growth_widgets" ||
              section === "ai_assist" ||
              section === "calls" ||
              section === "data_import") && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[8px] border border-hairline bg-surface p-5">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                    {section === "calls" ? (
                      <PhoneCall className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                    ) : section === "ai_assist" ? (
                      <Bot className="h-4 w-4 text-[#7370ff] dark:text-[#a5a3ff]" />
                    ) : section === "growth_widgets" ? (
                      <Globe className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                    ) : section === "data_import" ? (
                      <Download className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                    ) : (
                      <Activity className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                    )}
                    <span>{meta.title}</span>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-secondary">
                    {meta.subtitle}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      href={
                        section === "ai_assist"
                          ? "/ai-agents"
                          : section === "data_import"
                          ? "/contacts"
                          : "/inbox"
                      }
                      className="rounded-[6px] bg-[#1a73ff] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#005ce6]"
                    >
                      Open Module
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSection("channels")}
                      className="rounded-[6px] border border-hairline px-3.5 py-1.5 text-[12px] font-medium text-ink hover:bg-subtle"
                    >
                      Back to Channel Catalog
                    </button>
                  </div>
                </div>

                <div className="rounded-[8px] border border-hairline bg-canvas p-5">
                  <div className="text-[12px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Active Workspace Summary
                  </div>
                  <ul className="mt-3 space-y-2 text-[12.5px] text-ink">
                    <li className="flex items-center justify-between">
                      <span className="text-ink-secondary">Connected channels</span>
                      <span className="font-semibold">
                        {channels.filter((c) => c.status === "connected").length}/{channels.length}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-ink-secondary">Active integrations</span>
                      <span className="font-semibold">
                        {integrations.filter((i) => i.connected).length}/{integrations.length}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-ink-secondary">WhatsApp link</span>
                      <span className="flex items-center gap-1 font-mono text-[11.5px] text-[#1a73ff] dark:text-[#60a5fa]">
                        <MessageSquare className="h-3 w-3" />
                        wa.me/myca-thread
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Workspace Settings" hideHeader>
          <div className="p-8 text-center text-[13px] text-ink-secondary">Loading settings...</div>
        </AppShell>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
