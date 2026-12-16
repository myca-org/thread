import { NextRequest, NextResponse } from "next/server";
import { getDb, parseMessage } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    conversationId: string;
    body: string;
    messageType?: "text" | "template" | "booking_card" | "note";
    senderName?: string;
    metadata?: Record<string, unknown>;
  };

  if (!body.conversationId || !body.body?.trim()) {
    return NextResponse.json({ error: "conversationId and body required" }, { status: 400 });
  }

  const conv = db
    .prepare("SELECT * FROM conversations WHERE id = ?")
    .get(body.conversationId);
  if (!conv) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const channel = String(conv.channel);
  const msgType = body.messageType ?? "text";

  // Enforce Meta 24-hour window guard on free-form WhatsApp/Instagram/Messenger replies
  if (
    (channel === "whatsapp" || channel === "instagram" || channel === "messenger") &&
    msgType === "text" &&
    conv.window_expires_at
  ) {
    const expiresAt = new Date(String(conv.window_expires_at)).getTime();
    if (Date.now() > expiresAt) {
      return NextResponse.json(
        {
          error:
            "24-hour Meta customer care window has expired. Switch to an Approved Template to reopen this thread.",
          code: "META_WINDOW_EXPIRED",
        },
        { status: 409 }
      );
    }
  }

  const now = new Date().toISOString();
  const msgId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const senderType = msgType === "note" ? "system" : "human_agent";
  const senderName = body.senderName || (msgType === "note" ? "Internal Note" : "Shelden R.");

  db.prepare(
    `INSERT INTO messages (id, conversation_id, sender_type, sender_name, channel, body, message_type, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    msgId,
    body.conversationId,
    senderType,
    senderName,
    channel,
    body.body.trim(),
    msgType,
    JSON.stringify(body.metadata || {}),
    now
  );

  if (msgType !== "note") {
    db.prepare(
      `UPDATE conversations
       SET last_message_preview = ?, last_message_at = ?, unread_count = 0, ai_handled = 0, assigned_to = ?
       WHERE id = ?`
    ).run(body.body.trim(), now, senderName, body.conversationId);
  }

  const created = db.prepare("SELECT * FROM messages WHERE id = ?").get(msgId);
  return NextResponse.json({ message: created ? parseMessage(created) : null });
}
