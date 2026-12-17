"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Plus, Radio, Send, Smartphone } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Broadcast, LifecycleStage, WhatsAppTemplate } from "@/lib/types";

type BroadcastTab = "broadcasts" | "templates";

export default function BroadcastsPage() {
  const [tab, setTab] = useState<BroadcastTab>("broadcasts");
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [stageCounts, setStageCounts] = useState<Record<string, number>>({});
  const [showBuilder, setShowBuilder] = useState(true);

  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState("tpl_checkin");
  const [targetStage, setTargetStage] = useState<LifecycleStage | "all">("qualified");
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/broadcasts", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      broadcasts: Broadcast[];
      templates: WhatsAppTemplate[];
      stageCounts: Record<string, number>;
    };
    setBroadcasts(data.broadcasts);
    setTemplates(data.templates);
    setStageCounts(data.stageCounts);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/broadcasts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            broadcasts: Broadcast[];
            templates: WhatsAppTemplate[];
            stageCounts: Record<string, number>;
          } | null
        ) => {
          if (!active || !data) return;
          setBroadcasts(data.broadcasts);
          setTemplates(data.templates);
          setStageCounts(data.stageCounts);
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedTpl = templates.find((t) => t.id === templateId);
  const recipientCount = Math.max(1, stageCounts[targetStage] ?? 1);
  const estMetaCost = (recipientCount * (selectedTpl?.estimated_cost_usd ?? 0.02)).toFixed(2);

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !templateId) return;
    setSending(true);
    try {
      await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, templateId, targetStage }),
      });
      setName("");
      await loadData();
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell title="Broadcasts" hideHeader>
      <div className="flex h-full flex-col overflow-hidden bg-surface">
        {/* Respond.io Broadcasts Header & Underline Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 pt-3">
          <div className="flex items-center gap-6">
            <div className="pb-2.5">
              <h1 className="text-[16px] font-semibold text-ink">Broadcasts</h1>
            </div>

            <div className="flex items-center gap-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "broadcasts"}
                onClick={() => setTab("broadcasts")}
                className={`relative px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                  tab === "broadcasts"
                    ? "text-[#1a73ff] dark:text-[#60a5fa]"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Broadcasts
                {tab === "broadcasts" && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "templates"}
                onClick={() => setTab("templates")}
                className={`relative px-3 pb-2.5 text-[13px] font-medium transition-colors ${
                  tab === "templates"
                    ? "text-[#1a73ff] dark:text-[#60a5fa]"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                WhatsApp Templates ({templates.length})
                {tab === "templates" && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#1a73ff]" />
                )}
              </button>
            </div>
          </div>

          <div className="pb-2.5">
            <button
              type="button"
              onClick={() => {
                setTab("broadcasts");
                setShowBuilder((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1a73ff] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#005ce6]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showBuilder ? "Hide Composer" : "New Broadcast"}</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-canvas p-6">
          {tab === "broadcasts" ? (
            <div className="grid gap-5 lg:grid-cols-12">
              {showBuilder && (
                <form
                  onSubmit={handleSendBroadcast}
                  className="space-y-4 rounded-[8px] border border-hairline bg-surface p-5 lg:col-span-5"
                >
                  <div>
                    <h2 className="text-[15px] font-semibold text-ink">
                      Launch Targeted Broadcast
                    </h2>
                    <p className="mt-0.5 text-[12px] text-ink-secondary">
                      Reach segmented Lifecycle audiences on WhatsApp with zero platform markup.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Broadcast Name
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Q1 Migration Follow-up"
                      className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-[#1a73ff] focus:bg-surface"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Audience Segment
                      </label>
                      <select
                        value={targetStage}
                        onChange={(e) =>
                          setTargetStage(e.target.value as LifecycleStage | "all")
                        }
                        className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[12.5px] outline-none focus:border-[#1a73ff]"
                      >
                        <option value="all">All Contacts ({stageCounts.all ?? 0})</option>
                        <option value="new_lead">New Leads ({stageCounts.new_lead ?? 0})</option>
                        <option value="qualified">Qualified ({stageCounts.qualified ?? 0})</option>
                        <option value="booked">Booked ({stageCounts.booked ?? 0})</option>
                        <option value="customer">Customers ({stageCounts.customer ?? 0})</option>
                        <option value="at_risk">At Risk ({stageCounts.at_risk ?? 0})</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Meta Template
                      </label>
                      <select
                        value={templateId}
                        onChange={(e) => setTemplateId(e.target.value)}
                        className="w-full rounded-[6px] border border-hairline bg-canvas px-3 py-2 text-[12.5px] outline-none focus:border-[#1a73ff]"
                      >
                        {templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* WhatsApp Mobile Preview */}
                  {selectedTpl && (
                    <div className="rounded-[8px] border border-hairline bg-[#ece5dd] p-3.5 dark:bg-[#111b21]">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-ink-secondary">
                        <span className="flex items-center gap-1">
                          <Smartphone className="h-3.5 w-3.5" />
                          WhatsApp Customer Preview
                        </span>
                        <span className="font-mono text-[#0d7a5a]">
                          ${selectedTpl.estimated_cost_usd.toFixed(3)} / msg
                        </span>
                      </div>
                      <div className="rounded-lg bg-surface p-3 text-[12.5px] leading-relaxed text-ink shadow-2xs">
                        {selectedTpl.body}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-[8px] border border-[#bdd7ff] dark:border-[#294066] bg-[#eef4ff] dark:bg-[#1a2842] px-3.5 py-2.5">
                    <div>
                      <div className="text-[11.5px] font-semibold text-[#1a73ff] dark:text-[#60a5fa]">
                        Estimated Meta Pass-Through Cost
                      </div>
                      <div className="font-mono text-[11px] text-ink-secondary tabular-nums">
                        {recipientCount} recipients · $0.00 MYCA surcharge
                      </div>
                    </div>
                    <div className="font-mono text-[18px] font-semibold text-[#1a73ff] dark:text-[#60a5fa] tabular-nums">
                      ${estMetaCost}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#1a73ff] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#005ce6]"
                  >
                    <Send className="h-4 w-4" />
                    <span>{sending ? "Sending Broadcast..." : "Send Broadcast Now"}</span>
                  </button>
                </form>
              )}

              <div className={showBuilder ? "lg:col-span-7" : "lg:col-span-12"}>
                <div className="overflow-hidden rounded-[8px] border border-hairline bg-surface">
                  <div className="border-b border-hairline px-4 py-3">
                    <h2 className="text-[14.5px] font-semibold text-ink">
                      Sent Broadcasts ({broadcasts.length})
                    </h2>
                  </div>

                  <div className="divide-y divide-hairline">
                    {broadcasts.map((bc) => {
                      const readRate =
                        bc.sent_count > 0
                          ? Math.round((bc.read_count / bc.sent_count) * 100)
                          : 0;
                      const replyRate =
                        bc.sent_count > 0
                          ? Math.round((bc.replied_count / bc.sent_count) * 100)
                          : 0;
                      return (
                        <div key={bc.id} className="p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Radio className="h-4 w-4 text-[#1a73ff] dark:text-[#60a5fa]" />
                              <span className="text-[14px] font-semibold text-ink">
                                {bc.name}
                              </span>
                              <span className="rounded bg-[#e7f7ec] dark:bg-[#113124] px-2 py-0.5 text-[10.5px] font-semibold text-[#1f8a4c] dark:text-[#4ade80]">
                                Completed
                              </span>
                            </div>
                            <span className="font-mono text-[12px] text-ink-secondary tabular-nums">
                              Meta fee: ${bc.estimated_meta_cost.toFixed(2)}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-4 gap-2 text-center font-mono text-[12px] tabular-nums">
                            <div className="rounded-[6px] bg-canvas p-2">
                              <div className="text-[10px] text-ink-muted">SENT</div>
                              <div className="font-semibold text-ink">{bc.sent_count}</div>
                            </div>
                            <div className="rounded-[6px] bg-canvas p-2">
                              <div className="text-[10px] text-ink-muted">DELIVERED</div>
                              <div className="font-semibold text-ink">
                                {bc.delivered_count}
                              </div>
                            </div>
                            <div className="rounded-[6px] bg-canvas p-2">
                              <div className="text-[10px] text-ink-muted">READ RATE</div>
                              <div className="font-semibold text-[#1a73ff] dark:text-[#60a5fa]">{readRate}%</div>
                            </div>
                            <div className="rounded-[6px] bg-canvas p-2">
                              <div className="text-[10px] text-ink-muted">REPLIED</div>
                              <div className="font-semibold text-[#1f8a4c] dark:text-[#4ade80]">{replyRate}%</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between rounded-[8px] border border-hairline bg-surface p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-semibold text-ink">
                        {tpl.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#e7f7ec] dark:bg-[#113124] px-2 py-0.5 text-[10.5px] font-medium text-[#1f8a4c] dark:text-[#4ade80]">
                        <CheckCircle2 className="h-3 w-3" />
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-2.5 rounded-[6px] bg-canvas p-3 text-[12px] leading-relaxed text-ink-secondary">
                      {tpl.body}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11.5px]">
                    <span className="font-mono text-ink-muted">
                      ${tpl.estimated_cost_usd.toFixed(3)}/msg
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateId(tpl.id);
                        setTab("broadcasts");
                        setShowBuilder(true);
                      }}
                      className="font-medium text-[#1a73ff] dark:text-[#60a5fa] hover:underline"
                    >
                      Use Template →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
