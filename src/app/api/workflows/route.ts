import { NextRequest, NextResponse } from "next/server";
import { getDb, parseWorkflow } from "@/lib/db";
import type { WorkflowStep } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM workflows ORDER BY datetime(created_at) DESC").all();
  return NextResponse.json({ workflows: rows.map(parseWorkflow) });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    name: string;
    description: string;
    trigger_type: "inbound_message" | "window_expiring" | "stage_changed" | "conversation_closed";
    condition_summary: string;
    action_summary: string;
    steps?: WorkflowStep[];
  };

  if (!body.name?.trim()) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const id = `wf_${Date.now()}`;
  const steps: WorkflowStep[] = body.steps || [
    { type: "trigger", label: body.trigger_type.replace("_", " "), detail: "Real-time event" },
    { type: "condition", label: "Condition", detail: body.condition_summary || "Always" },
    { type: "action", label: "Action", detail: body.action_summary || "Assign & notify" },
  ];

  db.prepare(
    `INSERT INTO workflows (id, name, description, trigger_type, condition_summary, action_summary, steps_json, active, runs_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?)`
  ).run(
    id,
    body.name.trim(),
    body.description || "Custom plug-and-play automation",
    body.trigger_type || "inbound_message",
    body.condition_summary || "All inbound contacts",
    body.action_summary || "Tag & assign AI agent",
    JSON.stringify(steps),
    now
  );

  const row = db.prepare("SELECT * FROM workflows WHERE id = ?").get(id);
  return NextResponse.json({ workflow: row ? parseWorkflow(row) : null });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as { id: string; active?: boolean };

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  if (body.active !== undefined) {
    db.prepare("UPDATE workflows SET active = ? WHERE id = ?").run(body.active ? 1 : 0, body.id);
  }

  const row = db.prepare("SELECT * FROM workflows WHERE id = ?").get(body.id);
  return NextResponse.json({ workflow: row ? parseWorkflow(row) : null });
}
