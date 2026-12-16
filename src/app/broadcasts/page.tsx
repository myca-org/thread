"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Radio, Send } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { Broadcast, LifecycleStage, WhatsAppTemplate } from "@/lib/types";

export default function BroadcastsPage() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [stageCounts, setStageCounts] = useState<Record<string, number>>({});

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
    <AppShell
      title="WhatsApp Broadcasts & Templates"
      subtitle="Transparent Meta pass-through cost preview before sending — zero platform markup"
    >
      <div className="space-y-6 p-4 lg:p-6">
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Campaign Builder */}
          <form
            onSubmit={handleSendBroadcast}
            className="space-y-4 rounded-xl border border-hairline bg-surface p-5 lg:col-span-5"
          >
            <div>
              <h2 className="font-display text-[15px] font-semibold text-ink">
                Launch Targeted Broadcast
              </h2>
              <p className="text-[12px] text-ink-muted">
                Send Meta-approved WhatsApp templates segmented by CRM lifecycle stage.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Campaign Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. January Migration Follow-up"
                className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Audience Segment
                </label>
                <select
                  value={targetStage}
                  onChange={(e) => setTargetStage(e.target.value as LifecycleStage | "all")}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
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
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Meta Template
                </label>
                <select
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] outline-none focus:border-emerald-brand"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedTpl && (
              <div className="rounded-lg border border-hairline bg-canvas p-3 text-[12px] text-ink-secondary">
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-ink">
                  <span>Template Preview</span>
                  <span className="font-mono text-emerald-brand">
                    ${selectedTpl.estimated_cost_usd.toFixed(3)} / msg
                  </span>
                </div>
                <p>{selectedTpl.body}</p>
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border border-[#bddaf4] bg-[#e9f3fc] px-3.5 py-2.5">
              <div>
                <div className="text-[11px] font-medium text-[#247bc7]">
                  Estimated Meta Pass-Through Cost
                </div>
                <div className="font-mono text-[11px] text-[#1b609d] tabular-nums">
                  {recipientCount} recipients · $0.00 MYCA surcharge
                </div>
              </div>
              <div className="font-mono text-[18px] font-semibold text-[#247bc7] tabular-nums">
                ${estMetaCost}
              </div>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-brand px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1d66a7]"
            >
              <Send className="h-4 w-4" />
              <span>{sending ? "Sending Broadcast..." : "Send Broadcast Now"}</span>
            </button>
          </form>

          {/* Past Campaigns & Templates */}
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-xl border border-hairline bg-surface">
              <div className="border-b border-hairline px-4 py-3">
                <h2 className="font-display text-[15px] font-semibold text-ink">
                  Campaign Performance
                </h2>
              </div>
              <div className="divide-y divide-hairline">
                {broadcasts.map((bc) => {
                  const readRate =
                    bc.sent_count > 0 ? Math.round((bc.read_count / bc.sent_count) * 100) : 0;
                  const replyRate =
                    bc.sent_count > 0 ? Math.round((bc.replied_count / bc.sent_count) * 100) : 0;
                  return (
                    <div key={bc.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Radio className="h-4 w-4 text-emerald-brand" />
                          <span className="font-semibold text-[14px] text-ink">{bc.name}</span>
                        </div>
                        <span className="font-mono text-[12px] text-ink-secondary tabular-nums">
                          Meta fee: ${bc.estimated_meta_cost.toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-4 gap-2 text-center font-mono text-[12px] tabular-nums">
                        <div className="rounded-lg bg-canvas p-2">
                          <div className="text-[10px] text-ink-muted">SENT</div>
                          <div className="font-semibold text-ink">{bc.sent_count}</div>
                        </div>
                        <div className="rounded-lg bg-canvas p-2">
                          <div className="text-[10px] text-ink-muted">DELIVERED</div>
                          <div className="font-semibold text-ink">{bc.delivered_count}</div>
                        </div>
                        <div className="rounded-lg bg-canvas p-2">
                          <div className="text-[10px] text-ink-muted">READ RATE</div>
                          <div className="font-semibold text-emerald-brand">{readRate}%</div>
                        </div>
                        <div className="rounded-lg bg-canvas p-2">
                          <div className="text-[10px] text-ink-muted">REPLIED</div>
                          <div className="font-semibold text-ink">{replyRate}%</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-hairline bg-surface p-4">
              <h3 className="font-display text-[14px] font-semibold text-ink">
                Approved Meta Templates Library
              </h3>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="rounded-lg border border-hairline bg-canvas p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-ink">
                        {tpl.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-brand">
                        <CheckCircle2 className="h-3 w-3" />
                        {tpl.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-secondary">
                      {tpl.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
