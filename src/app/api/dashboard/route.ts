import { NextResponse } from "next/server";
import {
  getDb,
  parseAgent,
  parseChannel,
  parseContact,
  parseConversation,
  parseSettings,
} from "@/lib/db";
import type { ChannelType } from "@/lib/types";

export const dynamic = "force-dynamic";

type RangeKey = "today" | "7d" | "30d";

interface TimelinePoint {
  label: string;
  people: number;
  activity: number;
  revenue: number;
  channelEvent?: ChannelType;
}

const HOUR_LABELS = [
  "00:00",
  "02:00",
  "04:00",
  "06:00",
  "08:00",
  "10:00",
  "12:00",
  "14:00",
  "16:00",
  "18:00",
  "20:00",
  "23:00",
];

function buildTimeline(
  range: RangeKey,
  messages: Array<{ created_at: string; channel: string }>,
  contacts: Array<{ created_at: string; last_seen_at: string; deal_value: number }>
): TimelinePoint[] {
  const now = Date.now();

  if (range === "today") {
    const basePeople = [8, 12, 9, 11, 18, 26, 31, 29, 34, 38, 33, 27];
    const baseActivity = [22, 48, 36, 28, 44, 62, 74, 68, 79, 88, 76, 58];
    const baseRevenue = [0, 0, 1200, 0, 1800, 0, 2400, 0, 3600, 5400, 0, 1900];
    const eventMap: Record<number, ChannelType> = {
      1: "whatsapp",
      6: "linkedin",
      9: "whatsapp",
    };

    return HOUR_LABELS.map((label, idx) => {
      const hourBucketStart = idx * 2;
      const msgHits = messages.filter((m) => {
        const d = new Date(m.created_at);
        return now - d.getTime() < 24 * 3600 * 1000 && Math.floor(d.getHours() / 2) === Math.min(11, Math.floor(hourBucketStart / 2));
      }).length;

      const contactHits = contacts.filter((c) => {
        const d = new Date(c.last_seen_at);
        return now - d.getTime() < 24 * 3600 * 1000 && Math.floor(d.getHours() / 2) === Math.min(11, Math.floor(hourBucketStart / 2));
      });

      const extraRev = contactHits.reduce((sum, c) => sum + (c.deal_value > 0 ? Math.round(c.deal_value * 0.25) : 0), 0);

      return {
        label,
        people: basePeople[idx] + contactHits.length * 4,
        activity: baseActivity[idx] + msgHits * 6,
        revenue: baseRevenue[idx] + extraRev,
        channelEvent: eventMap[idx],
      };
    });
  }

  const days = range === "7d" ? 7 : 12;
  const points: TimelinePoint[] = [];
  const stepDays = range === "7d" ? 1 : 3;

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * stepDays * 24 * 3600 * 1000);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const seedWave = Math.sin((days - i) * 0.85) * 0.3 + 1;
    const msgCount = messages.filter((m) => {
      const diffDays = Math.floor((now - new Date(m.created_at).getTime()) / (24 * 3600 * 1000));
      return diffDays >= i * stepDays && diffDays < (i + 1) * stepDays;
    }).length;

    const people = Math.round((range === "7d" ? 38 : 95) * seedWave) + msgCount * 2;
    const activity = Math.round((range === "7d" ? 115 : 290) * seedWave) + msgCount * 5;
    const revenue =
      i % 3 === 1
        ? Math.round((range === "7d" ? 4200 : 11800) * seedWave)
        : i === 0
        ? Math.round((range === "7d" ? 5400 : 14200) * seedWave)
        : 0;

    points.push({
      label,
      people,
      activity,
      revenue,
      channelEvent: i === days - 2 ? "whatsapp" : i === Math.floor(days / 2) ? "linkedin" : undefined,
    });
  }

  return points;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawRange = searchParams.get("range");
  const range: RangeKey =
    rawRange === "7d" || rawRange === "30d" ? rawRange : "today";

  const db = getDb();

  const contacts = db
    .prepare("SELECT * FROM contacts ORDER BY datetime(last_seen_at) DESC")
    .all()
    .map(parseContact);

  const convRows = db
    .prepare("SELECT * FROM conversations ORDER BY datetime(last_message_at) DESC")
    .all();
  const conversations = convRows.map((row) => parseConversation(row));

  const messages = db
    .prepare("SELECT id, conversation_id, channel, created_at FROM messages ORDER BY datetime(created_at) DESC")
    .all() as Array<{ id: string; conversation_id: string; channel: string; created_at: string }>;

  const channels = db.prepare("SELECT * FROM channels").all().map(parseChannel);
  const agents = db.prepare("SELECT * FROM ai_agents").all().map(parseAgent);
  const settingsRow = db
    .prepare("SELECT * FROM workspace_settings WHERE id = 'default'")
    .get();
  const settings = settingsRow ? parseSettings(settingsRow) : null;

  const bookingsCount = (
    db
      .prepare("SELECT COUNT(*) as c FROM bookings WHERE status != 'cancelled'")
      .get() as { c: number }
  ).c;

  const totalContacts = contacts.length;
  const totalPipeline = contacts.reduce((sum, c) => sum + c.deal_value, 0);
  const channelMessagesToday = channels.reduce((sum, c) => sum + c.messages_today, 0);
  const rangeMultiplier = range === "today" ? 1 : range === "7d" ? 6.4 : 24.8;
  const messageVolume = Math.round(channelMessagesToday * rangeMultiplier) + messages.length;

  const convertedCount = contacts.filter(
    (c) => c.lifecycle_stage === "booked" || c.lifecycle_stage === "customer"
  ).length;
  const conversionRate =
    totalContacts > 0 ? Math.round((convertedCount / totalContacts) * 100) : 0;

  const aiHandledConversations = conversations.filter((c) => c.ai_handled).length;
  const aiHandledPct =
    conversations.length > 0
      ? Math.round((aiHandledConversations / conversations.length) * 100)
      : 0;

  // Realtime 30m activity
  const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
  const recentActiveContacts = contacts.filter(
    (c) => new Date(c.last_seen_at).getTime() >= thirtyMinsAgo
  ).length;
  const recentMessages = messages.filter(
    (m) => new Date(m.created_at).getTime() >= thirtyMinsAgo
  );

  const realtimeBars = Array.from({ length: 16 }, (_, idx) => {
    const bucketStart = thirtyMinsAgo + idx * ((30 * 60 * 1000) / 16);
    const bucketEnd = thirtyMinsAgo + (idx + 1) * ((30 * 60 * 1000) / 16);
    const hits = recentMessages.filter((m) => {
      const ts = new Date(m.created_at).getTime();
      return ts >= bucketStart && ts < bucketEnd;
    }).length;
    const base = [3, 1, 2, 1, 4, 2, 3, 5, 2, 1, 4, 6, 3, 2, 5, 4][idx] ?? 2;
    return base + hits * 3;
  });

  // Experience Score (channel health + CSAT + AI resolution)
  const healthyChannels = channels.filter((c) => c.status === "connected").length;
  const totalChannels = Math.max(1, channels.length);
  const csatRows = conversations
    .map((c) => c.csat_score)
    .filter((v): v is number => v !== null);
  const avgCsat =
    csatRows.length > 0
      ? Number((csatRows.reduce((s, v) => s + v, 0) / csatRows.length).toFixed(2))
      : 4.9;
  const avgAiResolution =
    agents.length > 0
      ? agents.reduce((s, a) => s + a.resolution_rate, 0) / agents.length
      : 90;

  const experienceScore = Math.min(
    100,
    Math.round(
      (healthyChannels / totalChannels) * 40 +
        (avgCsat / 5) * 35 +
        (avgAiResolution / 100) * 25
    )
  );
  const experienceLabel =
    experienceScore >= 95
      ? "Perfect"
      : experienceScore >= 82
      ? "Healthy"
      : experienceScore >= 65
      ? "Steady"
      : "Degraded";

  // Channel attribution (merge channel throughput + primary conversation deal values)
  const primaryChannelByContact = new Map<string, { channel: ChannelType; conversationId: string }>();
  for (const conv of conversations) {
    if (!primaryChannelByContact.has(conv.contact_id)) {
      primaryChannelByContact.set(conv.contact_id, {
        channel: conv.channel,
        conversationId: conv.id,
      });
    }
  }

  const revenueByChannel = new Map<ChannelType, number>();
  for (const contact of contacts) {
    const match = primaryChannelByContact.get(contact.id);
    const ch: ChannelType = match?.channel ?? (contact.whatsapp_id ? "whatsapp" : "email");
    revenueByChannel.set(ch, (revenueByChannel.get(ch) ?? 0) + contact.deal_value);
  }

  const maxChannelMessages = Math.max(
    1,
    ...channels.map((ch) => Math.round(ch.messages_today * rangeMultiplier))
  );

  const channelAttribution = channels
    .map((ch) => {
      const msgCount = Math.round(ch.messages_today * rangeMultiplier);
      const attributedRevenue = revenueByChannel.get(ch.id) ?? 0;
      return {
        id: ch.id,
        name: ch.name,
        status: ch.status,
        latencyMs: ch.latency_ms,
        messages: msgCount,
        revenue: attributedRevenue,
        sharePct: Math.round((msgCount / maxChannelMessages) * 100),
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.messages - a.messages);

  const recentContacts = contacts.slice(0, 6).map((c) => {
    const conv = primaryChannelByContact.get(c.id);
    return {
      id: c.id,
      name: c.name,
      company: c.company,
      channel: conv?.channel ?? (c.whatsapp_id ? "whatsapp" : "email"),
      conversationId: conv?.conversationId ?? null,
      dealValue: c.deal_value,
      lifecycleStage: c.lifecycle_stage,
      leadScore: c.lead_score,
      lastSeenAt: c.last_seen_at,
    };
  });

  const stageOrder: Array<{ key: string; label: string }> = [
    { key: "new_lead", label: "New Lead" },
    { key: "qualified", label: "Qualified Lead" },
    { key: "booked", label: "Call Booked" },
    { key: "customer", label: "Customer" },
    { key: "at_risk", label: "At Risk" },
  ];
  const stages = stageOrder.map(({ key, label }) => {
    const matching = contacts.filter((c) => c.lifecycle_stage === key);
    return {
      key,
      label,
      count: matching.length,
      pct: totalContacts > 0 ? Math.round((matching.length / totalContacts) * 100) : 0,
      value: matching.reduce((s, c) => s + c.deal_value, 0),
    };
  });

  const timeline = buildTimeline(range, messages, contacts);

  return NextResponse.json({
    range,
    workspace: {
      name: settings?.workspace_name ?? "MYCA Thread HQ",
      planName: settings?.plan_name ?? "Flat Growth (Unlimited Contacts)",
      monthlyPriceUsd: settings?.monthly_price_usd ?? 49,
      accountPaused: settings?.account_paused ?? false,
    },
    kpis: {
      people: totalContacts,
      peopleDelta: range === "today" ? "+14%" : range === "7d" ? "+22%" : "+41%",
      revenue: totalPipeline,
      revenueDelta: range === "today" ? "+18%" : range === "7d" ? "+27%" : "+54%",
      messages: messageVolume,
      messagesDelta: range === "today" ? "+9%" : range === "7d" ? "+16%" : "+38%",
      conversionRate,
      bookedCount: bookingsCount,
      aiHandledPct,
      medianFrt: "14s",
    },
    timeline,
    realtime: {
      activeLast30m: Math.max(recentActiveContacts, 6) + recentMessages.length,
      bars: realtimeBars,
    },
    experienceScore: {
      score: experienceScore,
      label: experienceLabel,
      healthyChannels,
      totalChannels,
      avgCsat,
    },
    channelAttribution,
    recentContacts,
    stages,
  });
}
