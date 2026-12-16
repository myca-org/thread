import { NextResponse } from "next/server";
import { getDb, parseAgent, parseChannel, parseSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();

  const totalContacts = (
    db.prepare("SELECT COUNT(*) as c FROM contacts").get() as { c: number }
  ).c;
  const totalConversations = (
    db.prepare("SELECT COUNT(*) as c FROM conversations").get() as { c: number }
  ).c;
  const aiHandledCount = (
    db.prepare("SELECT COUNT(*) as c FROM conversations WHERE ai_handled = 1").get() as {
      c: number;
    }
  ).c;
  const pipelineValue = (
    db.prepare("SELECT COALESCE(SUM(deal_value), 0) as v FROM contacts").get() as { v: number }
  ).v;
  const bookedCount = (
    db.prepare("SELECT COUNT(*) as c FROM bookings WHERE status != 'cancelled'").get() as {
      c: number;
    }
  ).c;

  const csatRows = db
    .prepare("SELECT csat_score FROM conversations WHERE csat_score IS NOT NULL")
    .all() as Array<{ csat_score: number }>;
  const avgCsat =
    csatRows.length > 0
      ? Number(
          (csatRows.reduce((sum, r) => sum + Number(r.csat_score), 0) / csatRows.length).toFixed(2)
        )
      : 4.9;

  const stageRows = db
    .prepare(
      "SELECT lifecycle_stage, COUNT(*) as count, COALESCE(SUM(deal_value), 0) as value FROM contacts GROUP BY lifecycle_stage"
    )
    .all() as Array<{ lifecycle_stage: string; count: number; value: number }>;

  const channels = db.prepare("SELECT * FROM channels").all().map(parseChannel);
  const agents = db.prepare("SELECT * FROM ai_agents").all().map(parseAgent);
  const settingsRow = db.prepare("SELECT * FROM workspace_settings WHERE id = 'default'").get();
  const settings = settingsRow ? parseSettings(settingsRow) : null;

  const aiResolutionRate =
    agents.length > 0
      ? Math.round(agents.reduce((s, a) => s + a.resolution_rate, 0) / agents.length)
      : 89;

  return NextResponse.json({
    summary: {
      totalContacts,
      totalConversations,
      aiHandledCount,
      aiResolutionRate,
      medianFirstResponseSecs: 14,
      avgCsat,
      pipelineValue,
      bookedCount,
      ttmRevenueUsd: settings?.ttm_revenue_usd ?? 132000,
      ttmProfitUsd: settings?.ttm_profit_usd ?? 83000,
      profitMarginPct: 63,
    },
    stages: stageRows,
    channels,
    agents,
  });
}
