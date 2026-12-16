import { NextRequest, NextResponse } from "next/server";
import { getDb, parseAgent } from "@/lib/db";
import type { PlaybookType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM ai_agents ORDER BY datetime(created_at) DESC").all();
  return NextResponse.json({ agents: rows.map(parseAgent) });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    name: string;
    playbook_type: PlaybookType;
    tone: string;
    welcome_message: string;
    knowledge_base: string;
    qualification_fields?: string[];
    escalation_rules?: string[];
  };

  if (!body.name?.trim()) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const id = `agent_${Date.now()}`;
  db.prepare(
    `INSERT INTO ai_agents (id, name, playbook_type, active, tone, welcome_message, knowledge_base, qualification_fields, escalation_rules, resolution_rate, conversations_handled, created_at)
     VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, 90, 0, ?)`
  ).run(
    id,
    body.name.trim(),
    body.playbook_type || "lead_qualifier",
    body.tone || "Warm, concise, helpful",
    body.welcome_message || "Hey! How can I help you today?",
    body.knowledge_base || "",
    JSON.stringify(body.qualification_fields || ["budget", "timeline"]),
    JSON.stringify(body.escalation_rules || ["Escalate when confidence < 75%"]),
    now
  );

  const row = db.prepare("SELECT * FROM ai_agents WHERE id = ?").get(id);
  return NextResponse.json({ agent: row ? parseAgent(row) : null });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    id: string;
    active?: boolean;
    tone?: string;
    welcome_message?: string;
    knowledge_base?: string;
    qualification_fields?: string[];
    escalation_rules?: string[];
  };

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  if (body.active !== undefined) {
    updates.push("active = ?");
    values.push(body.active ? 1 : 0);
  }
  if (body.tone !== undefined) {
    updates.push("tone = ?");
    values.push(body.tone);
  }
  if (body.welcome_message !== undefined) {
    updates.push("welcome_message = ?");
    values.push(body.welcome_message);
  }
  if (body.knowledge_base !== undefined) {
    updates.push("knowledge_base = ?");
    values.push(body.knowledge_base);
  }
  if (body.qualification_fields !== undefined) {
    updates.push("qualification_fields = ?");
    values.push(JSON.stringify(body.qualification_fields));
  }
  if (body.escalation_rules !== undefined) {
    updates.push("escalation_rules = ?");
    values.push(JSON.stringify(body.escalation_rules));
  }

  if (updates.length > 0) {
    values.push(body.id);
    db.prepare(`UPDATE ai_agents SET ${updates.join(", ")} WHERE id = ?`).run(...values);
  }

  const row = db.prepare("SELECT * FROM ai_agents WHERE id = ?").get(body.id);
  return NextResponse.json({ agent: row ? parseAgent(row) : null });
}
