"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plug,
  RefreshCw,
  Send,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ChannelBadge } from "@/components/ChannelBadge";
import type { ChannelHealth, Integration, WorkspaceSettings } from "@/lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [channels, setChannels] = useState<ChannelHealth[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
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

  // Estimated Respond.io-style MAC cost vs MYCA Thread flat $49/mo
  const respondIoEstimated = Math.round(79 + Math.max(0, macContacts - 1000) * 0.045);
  const annualSavings = Math.max(0, (respondIoEstimated - 49) * 12);

  return (
    <AppShell
      title="Channels, Integrations & Transparent Billing"
      subtitle="1-click channel diagnostics, flat unlimited contacts, and $0/mo account pause"
    >
      <div className="space-y-6 p-4 lg:p-6">
        {/* Flat-Rate Billing & Anti-MAC Calculator */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-brand">
                  Zero-Surprise Billing
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                    settings?.account_paused
                      ? "bg-[#fef6e7] text-[#9a5510]"
                      : "bg-[#e9f3fc] text-emerald-brand"
                  }`}
                >
                  {settings?.account_paused ? "PAUSED ($0/mo)" : "ACTIVE ($49/mo)"}
                </span>
              </div>
              <h2 className="mt-2 font-display text-[18px] font-semibold text-ink">
                {settings?.plan_name || "Flat Growth (Unlimited Contacts)"}
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-secondary">
                Unlimited contacts, unlimited AI playbooks, native scheduling, and LinkedIn bridge
                included. Pause anytime at $0/mo — your threads and contacts stay safe.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
              <div className="text-[12px] text-ink-muted">
                {settings?.account_paused
                  ? "Billing frozen cleanly at $0/mo."
                  : "Next flat invoice: $49.00"}
              </div>
              <button
                type="button"
                onClick={handleTogglePause}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                  settings?.account_paused
                    ? "bg-emerald-brand text-white hover:bg-[#1d66a7]"
                    : "border border-[#f3dec0] bg-[#fef6e7] text-[#9a5510] hover:bg-[#fcedd3]"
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

          <div className="rounded-xl border border-hairline bg-surface p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[15px] font-semibold text-ink">
                  Monthly Active Contact (MAC) Spike Calculator
                </h2>
                <p className="text-[12px] text-ink-muted">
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
              className="mt-4 w-full accent-[#247bc7]"
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-hairline bg-canvas p-3">
                <div className="text-[11px] text-ink-muted">Typical MAC Platform</div>
                <div className="mt-1 font-mono text-[20px] font-semibold text-terracotta tabular-nums">
                  ~${respondIoEstimated}/mo
                </div>
              </div>
              <div className="rounded-lg border border-[#bddaf4] bg-[#e9f3fc] p-3">
                <div className="text-[11px] text-emerald-brand">MYCA Thread Flat</div>
                <div className="mt-1 font-mono text-[20px] font-semibold text-emerald-brand tabular-nums">
                  $49/mo
                </div>
              </div>
              <div className="rounded-lg border border-hairline bg-rail p-3 text-white">
                <div className="text-[11px] text-[#9eb8d2]">Estimated Yearly Savings</div>
                <div className="mt-1 font-mono text-[20px] font-semibold text-[#76bdf6] tabular-nums">
                  ${annualSavings.toLocaleString()}/yr
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Channel Health Monitor */}
        <section className="rounded-xl border border-hairline bg-surface">
          <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-brand" />
              <h2 className="font-display text-[15px] font-semibold text-ink">
                Channel Health & Auto-Reconnect Monitor
              </h2>
            </div>
            <span className="text-[11px] text-ink-muted">
              Prevents silent Graph API / SIP sync drops
            </span>
          </div>

          <div className="divide-y divide-hairline">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <ChannelBadge channel={ch.id} />
                  <div>
                    <div className="text-[13px] font-semibold text-ink">
                      {ch.name}{" "}
                      <span className="font-mono text-[11px] font-normal text-ink-muted">
                        ({ch.account_label})
                      </span>
                    </div>
                    <div className="text-[11.5px] text-ink-secondary">{ch.health_note}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                      ch.status === "connected"
                        ? "bg-[#e9f3fc] text-emerald-brand"
                        : "bg-[#fef6e7] text-[#9a5510]"
                    }`}
                  >
                    {ch.status} · {ch.latency_ms}ms
                  </span>
                  <button
                    type="button"
                    disabled={reconnectingId === ch.id}
                    onClick={() => handleReconnectChannel(ch.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 text-[11.5px] font-medium text-ink hover:bg-subtle"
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
        </section>

        {/* Stack Integrations & Webhook Tester */}
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-hairline bg-surface p-5 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Plug className="h-4 w-4 text-emerald-brand" />
              <h2 className="font-display text-[15px] font-semibold text-ink">
                CRM & Stack Connectors
              </h2>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {integrations.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-hairline bg-canvas p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                      <span>{item.name}</span>
                      {item.connected && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-brand" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-ink-muted">{item.config_summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleIntegration(item.id)}
                    className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      item.connected
                        ? "bg-[#e9f3fc] text-emerald-brand"
                        : "border border-hairline bg-surface text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {item.connected ? "Connected" : "Connect"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-surface p-5 lg:col-span-5">
            <h2 className="font-display text-[15px] font-semibold text-ink">
              Outbound Webhook & Meta API Endpoint
            </h2>
            <p className="mt-1 text-[12px] text-ink-muted">
              Incoming WhatsApp Cloud API endpoint:{" "}
              <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px]">
                /api/webhooks/whatsapp
              </code>
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Outbound Event Webhook URL
                </label>
                <input
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 font-mono text-[12px] outline-none focus:border-emerald-brand"
                />
              </div>

              <button
                type="button"
                onClick={handleTestWebhook}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#16385d]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Save & Ping Webhook</span>
              </button>

              {webhookTestResult && (
                <div className="rounded-lg border border-[#bddaf4] bg-[#e9f3fc] px-3 py-2 font-mono text-[11.5px] text-emerald-brand">
                  {webhookTestResult}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
