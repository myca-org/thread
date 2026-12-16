import { NextRequest, NextResponse } from "next/server";
import { getDb, parseBroadcast, parseTemplate } from "@/lib/db";
import type { LifecycleStage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const broadcasts = db
    .prepare("SELECT * FROM broadcasts ORDER BY datetime(created_at) DESC")
    .all()
    .map(parseBroadcast);
  const templates = db
    .prepare("SELECT * FROM whatsapp_templates ORDER BY name ASC")
    .all()
    .map(parseTemplate);

  const stageCountsRows = db
    .prepare("SELECT lifecycle_stage, COUNT(*) as c FROM contacts GROUP BY lifecycle_stage")
    .all() as Array<{ lifecycle_stage: string; c: number }>;
  const stageCounts: Record<string, number> = { all: 0 };
  for (const r of stageCountsRows) {
    stageCounts[r.lifecycle_stage] = Number(r.c);
    stageCounts.all += Number(r.c);
  }

  return NextResponse.json({ broadcasts, templates, stageCounts });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    name: string;
    templateId: string;
    targetStage: LifecycleStage | "all";
  };

  if (!body.name?.trim() || !body.templateId) {
    return NextResponse.json({ error: "name and templateId required" }, { status: 400 });
  }

  const tplRow = db
    .prepare("SELECT * FROM whatsapp_templates WHERE id = ?")
    .get(body.templateId);
  if (!tplRow) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }
  const tpl = parseTemplate(tplRow);

  const countRow =
    body.targetStage === "all"
      ? (db.prepare("SELECT COUNT(*) as c FROM contacts").get() as { c: number })
      : (db
          .prepare("SELECT COUNT(*) as c FROM contacts WHERE lifecycle_stage = ?")
          .get(body.targetStage) as { c: number });

  const recipientCount = Math.max(1, Number(countRow?.c ?? 1));
  const estCost = Number((recipientCount * tpl.estimated_cost_usd).toFixed(2));
  const delivered = Math.max(1, Math.round(recipientCount * 0.98));
  const read = Math.max(1, Math.round(delivered * 0.84));
  const replied = Math.max(0, Math.round(read * 0.24));
  const now = new Date().toISOString();
  const id = `bc_${Date.now()}`;

  db.prepare(
    `INSERT INTO broadcasts (id, name, template_id, target_stage, recipient_count, estimated_meta_cost, sent_count, delivered_count, read_count, replied_count, status, sent_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', ?, ?)`
  ).run(
    id,
    body.name.trim(),
    body.templateId,
    body.targetStage,
    recipientCount,
    estCost,
    recipientCount,
    delivered,
    read,
    replied,
    now,
    now
  );

  const row = db.prepare("SELECT * FROM broadcasts WHERE id = ?").get(id);
  return NextResponse.json({ broadcast: row ? parseBroadcast(row) : null });
}
