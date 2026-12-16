import { NextRequest, NextResponse } from "next/server";
import { getDb, parseContact, parseConversation, parseMessage } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const db = getDb();
  const conversationId = req.nextUrl.searchParams.get("conversationId");

  const convRows = db
    .prepare("SELECT * FROM conversations ORDER BY datetime(last_message_at) DESC")
    .all();
  const contactRows = db.prepare("SELECT * FROM contacts").all();
  const contactMap = new Map(
    contactRows.map((row) => {
      const c = parseContact(row);
      return [c.id, c];
    })
  );

  const conversations = convRows.map((row) =>
    parseConversation(row, contactMap.get(String(row.contact_id)))
  );

  let messages = [] as ReturnType<typeof parseMessage>[];
  const targetId = conversationId || conversations[0]?.id;
  if (targetId) {
    const msgRows = db
      .prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY datetime(created_at) ASC")
      .all(targetId);
    messages = msgRows.map(parseMessage);
  }

  return NextResponse.json({ conversations, messages, activeConversationId: targetId ?? null });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    conversationId: string;
    status?: "open" | "snoozed" | "closed";
    ai_handled?: boolean;
    assigned_to?: string | null;
    unread_count?: number;
    handoff_reason?: string | null;
    csat_score?: number;
  };

  if (!body.conversationId) {
    return NextResponse.json({ error: "conversationId required" }, { status: 400 });
  }

  const existing = db
    .prepare("SELECT * FROM conversations WHERE id = ?")
    .get(body.conversationId);
  if (!existing) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  if (body.status !== undefined) {
    updates.push("status = ?");
    values.push(body.status);
  }
  if (body.ai_handled !== undefined) {
    updates.push("ai_handled = ?");
    values.push(body.ai_handled ? 1 : 0);
  }
  if (body.assigned_to !== undefined) {
    updates.push("assigned_to = ?");
    values.push(body.assigned_to);
  }
  if (body.unread_count !== undefined) {
    updates.push("unread_count = ?");
    values.push(body.unread_count);
  }
  if (body.handoff_reason !== undefined) {
    updates.push("handoff_reason = ?");
    values.push(body.handoff_reason);
  }
  if (body.csat_score !== undefined) {
    updates.push("csat_score = ?");
    values.push(body.csat_score);
  }

  if (updates.length > 0) {
    values.push(body.conversationId);
    db.prepare(`UPDATE conversations SET ${updates.join(", ")} WHERE id = ?`).run(...values);
  }

  // If closing conversation, fire CSAT workflow counter
  if (body.status === "closed") {
    db.prepare(
      "UPDATE workflows SET runs_count = runs_count + 1, last_run_at = ? WHERE id = 'wf_csat' AND active = 1"
    ).run(new Date().toISOString());
  }

  const updated = db
    .prepare("SELECT * FROM conversations WHERE id = ?")
    .get(body.conversationId);
  const contactRow = updated
    ? db.prepare("SELECT * FROM contacts WHERE id = ?").get(String(updated.contact_id))
    : undefined;

  return NextResponse.json({
    conversation: updated
      ? parseConversation(updated, contactRow ? parseContact(contactRow) : undefined)
      : null,
  });
}
