import { NextRequest, NextResponse } from "next/server";
import { getDb, parseContact } from "@/lib/db";
import { findDuplicateGroups } from "@/lib/dedupe";
import type { LifecycleStage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM contacts ORDER BY datetime(last_seen_at) DESC").all();
  const contacts = rows.map(parseContact);
  const duplicates = findDuplicateGroups(contacts);

  return NextResponse.json({ contacts, duplicates });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    name: string;
    phone?: string;
    email?: string;
    company?: string;
    lifecycle_stage?: LifecycleStage;
    deal_value?: number;
    tags?: string[];
  };

  if (!body.name?.trim()) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const id = `c_${Date.now()}`;
  db.prepare(
    `INSERT INTO contacts (id, name, phone, email, whatsapp_id, company, lifecycle_stage, lead_score, deal_value, tags, custom_fields, assigned_to, last_seen_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.name.trim(),
    body.phone || null,
    body.email || null,
    body.phone ? body.phone.replace(/\D/g, "") : null,
    body.company || null,
    body.lifecycle_stage || "new_lead",
    70,
    Number(body.deal_value || 0),
    JSON.stringify(body.tags || []),
    JSON.stringify({ source: "Manual CRM Entry" }),
    "Shelden R.",
    now,
    now
  );

  const row = db.prepare("SELECT * FROM contacts WHERE id = ?").get(id);
  return NextResponse.json({ contact: row ? parseContact(row) : null });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    id: string;
    lifecycle_stage?: LifecycleStage;
    deal_value?: number;
    lead_score?: number;
    tags?: string[];
    assigned_to?: string | null;
  };

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  if (body.lifecycle_stage !== undefined) {
    updates.push("lifecycle_stage = ?");
    values.push(body.lifecycle_stage);
  }
  if (body.deal_value !== undefined) {
    updates.push("deal_value = ?");
    values.push(body.deal_value);
  }
  if (body.lead_score !== undefined) {
    updates.push("lead_score = ?");
    values.push(body.lead_score);
  }
  if (body.tags !== undefined) {
    updates.push("tags = ?");
    values.push(JSON.stringify(body.tags));
  }
  if (body.assigned_to !== undefined) {
    updates.push("assigned_to = ?");
    values.push(body.assigned_to);
  }

  if (updates.length > 0) {
    values.push(body.id);
    db.prepare(`UPDATE contacts SET ${updates.join(", ")} WHERE id = ?`).run(...values);
  }

  const row = db.prepare("SELECT * FROM contacts WHERE id = ?").get(body.id);
  return NextResponse.json({ contact: row ? parseContact(row) : null });
}
