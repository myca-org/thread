import { NextRequest, NextResponse } from "next/server";
import { generateAIAgentReply } from "@/lib/ai-engine";
import {
  getDb,
  parseAgent,
  parseContact,
  parseConversation,
  parseMessage,
  parseSettings,
} from "@/lib/db";
import type { ChannelType } from "@/lib/types";

export async function POST(req: NextRequest) {
  const db = getDb();
  const payload = (await req.json()) as {
    conversationId?: string;
    channel?: ChannelType;
    contactName?: string;
    phone?: string;
    email?: string;
    message: string;
  };

  if (!payload.message?.trim()) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const channel: ChannelType = payload.channel || "whatsapp";
  const text = payload.message.trim();

  let conversationRow = payload.conversationId
    ? db.prepare("SELECT * FROM conversations WHERE id = ?").get(payload.conversationId)
    : undefined;

  let contactRow = conversationRow
    ? db.prepare("SELECT * FROM contacts WHERE id = ?").get(String(conversationRow.contact_id))
    : undefined;

  if (!contactRow && (payload.phone || payload.email)) {
    if (payload.phone) {
      contactRow = db.prepare("SELECT * FROM contacts WHERE phone = ?").get(payload.phone);
    }
    if (!contactRow && payload.email) {
      contactRow = db.prepare("SELECT * FROM contacts WHERE email = ?").get(payload.email);
    }
  }

  // Create contact if brand new
  if (!contactRow) {
    const newContactId = `c_${Date.now()}`;
    const name = payload.contactName?.trim() || "New WhatsApp Lead";
    db.prepare(
      `INSERT INTO contacts (id, name, phone, email, whatsapp_id, instagram_handle, linkedin_handle, company, lifecycle_stage, lead_score, deal_value, tags, custom_fields, assigned_to, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newContactId,
      name,
      payload.phone || "+1 415 555 0199",
      payload.email || null,
      channel === "whatsapp" ? (payload.phone || "14155550199").replace(/\D/g, "") : null,
      channel === "instagram" ? `@${name.toLowerCase().replace(/\s+/g, ".")}` : null,
      channel === "linkedin" ? `linkedin.com/in/${name.toLowerCase().replace(/\s+/g, "-")}` : null,
      "Inbound Prospect",
      "new_lead",
      72,
      2400,
      JSON.stringify([`${channel}-inbound`]),
      JSON.stringify({ source: `Simulated ${channel}` }),
      "Maya (AI)",
      now,
      now
    );
    contactRow = db.prepare("SELECT * FROM contacts WHERE id = ?").get(newContactId);
  }

  const contact = parseContact(contactRow!);

  // Find or create conversation for this contact + channel
  if (!conversationRow) {
    conversationRow = db
      .prepare("SELECT * FROM conversations WHERE contact_id = ? AND channel = ?")
      .get(contact.id, channel);
  }

  const windowExpires =
    channel === "whatsapp" || channel === "instagram" || channel === "messenger"
      ? new Date(Date.now() + 24 * 3600 * 1000).toISOString()
      : null;

  if (!conversationRow) {
    const newConvId = `conv_${Date.now()}`;
    db.prepare(
      `INSERT INTO conversations (id, contact_id, channel, status, ai_handled, ai_agent_id, ai_confidence, assigned_to, unread_count, window_expires_at, last_message_preview, last_message_at, created_at)
       VALUES (?, ?, ?, 'open', 1, 'agent_qual', 92, 'Maya (AI)', 1, ?, ?, ?, ?)`
    ).run(newConvId, contact.id, channel, windowExpires, text, now, now);
    conversationRow = db.prepare("SELECT * FROM conversations WHERE id = ?").get(newConvId);
  } else {
    db.prepare(
      `UPDATE conversations
       SET status = 'open', unread_count = unread_count + 1, window_expires_at = COALESCE(?, window_expires_at), last_message_preview = ?, last_message_at = ?
       WHERE id = ?`
    ).run(windowExpires, text, now, String(conversationRow.id));
  }

  const conversationId = String(conversationRow!.id);

  // Insert inbound customer message
  const inboundMsgId = `m_${Date.now()}_in`;
  db.prepare(
    `INSERT INTO messages (id, conversation_id, sender_type, sender_name, channel, body, message_type, metadata, created_at)
     VALUES (?, ?, 'contact', ?, ?, ?, 'text', '{}', ?)`
  ).run(inboundMsgId, conversationId, contact.name, channel, text, now);

  // Update contact last_seen_at
  db.prepare("UPDATE contacts SET last_seen_at = ? WHERE id = ?").run(now, contact.id);

  // Check active workflows
  const triggeredWorkflows: string[] = [];
  if (/(migrate|respond|4,|pricing|flat)/i.test(text)) {
    const res = db
      .prepare(
        "UPDATE workflows SET runs_count = runs_count + 1, last_run_at = ? WHERE id = 'wf_vip' AND active = 1"
      )
      .run(now);
    if (Number(res.changes) > 0) triggeredWorkflows.push("VIP & Migration Lead Fast-Track");
  }

  // Run AI Agent if conversation is ai_handled
  const freshConv = db.prepare("SELECT * FROM conversations WHERE id = ?").get(conversationId)!;
  let aiReplyMsg = null;

  if (Boolean(freshConv.ai_handled)) {
    const agentRow =
      db.prepare("SELECT * FROM ai_agents WHERE id = ?").get(String(freshConv.ai_agent_id || "agent_qual")) ||
      db.prepare("SELECT * FROM ai_agents WHERE active = 1 LIMIT 1").get();
    const settingsRow = db.prepare("SELECT * FROM workspace_settings WHERE id = 'default'").get();
    const settings = settingsRow ? parseSettings(settingsRow) : null;

    if (agentRow) {
      const agent = parseAgent(agentRow);
      const aiResult = await generateAIAgentReply({
        agent,
        contact,
        inboundText: text,
        provider: settings?.ai_provider || "built_in",
      });

      // Merge extracted fields
      if (Object.keys(aiResult.extractedFields).length > 0) {
        const mergedFields = { ...contact.custom_fields, ...aiResult.extractedFields };
        const nextStage = aiResult.suggestedStage || contact.lifecycle_stage;
        db.prepare("UPDATE contacts SET custom_fields = ?, lifecycle_stage = ? WHERE id = ?").run(
          JSON.stringify(mergedFields),
          nextStage,
          contact.id
        );
      }

      const aiTime = new Date(Date.now() + 800).toISOString();
      const aiMsgId = `m_${Date.now()}_ai`;
      const msgType = aiResult.suggestBookingCard ? "booking_card" : "text";
      const metadata = aiResult.suggestBookingCard
        ? {
            confidence: aiResult.confidence,
            slot: "Tomorrow 10:30 AM EST",
            duration: "30 min",
            host: "Shelden R.",
          }
        : { confidence: aiResult.confidence };

      db.prepare(
        `INSERT INTO messages (id, conversation_id, sender_type, sender_name, channel, body, message_type, metadata, created_at)
         VALUES (?, ?, 'ai_agent', ?, ?, ?, ?, ?, ?)`
      ).run(
        aiMsgId,
        conversationId,
        agent.name.split("·")[0].trim() + " (AI)",
        channel,
        aiResult.reply,
        msgType,
        JSON.stringify(metadata),
        aiTime
      );

      if (aiResult.shouldEscalate) {
        db.prepare(
          `INSERT INTO messages (id, conversation_id, sender_type, sender_name, channel, body, message_type, metadata, created_at)
           VALUES (?, ?, 'system', 'MYCA Router', ?, ?, 'note', '{}', ?)`
        ).run(
          `m_${Date.now()}_sys`,
          conversationId,
          channel,
          `Escalated to Shelden R. — ${aiResult.handoffReason}`,
          new Date(Date.now() + 900).toISOString()
        );

        db.prepare(
          `UPDATE conversations
           SET ai_handled = 0, ai_confidence = ?, handoff_reason = ?, assigned_to = 'Shelden R.', last_message_preview = ?, last_message_at = ?
           WHERE id = ?`
        ).run(aiResult.confidence, aiResult.handoffReason, aiResult.reply, aiTime, conversationId);
      } else {
        db.prepare(
          `UPDATE conversations
           SET ai_confidence = ?, last_message_preview = ?, last_message_at = ?, unread_count = 0
           WHERE id = ?`
        ).run(aiResult.confidence, aiResult.reply, aiTime, conversationId);
      }

      db.prepare(
        "UPDATE ai_agents SET conversations_handled = conversations_handled + 1 WHERE id = ?"
      ).run(agent.id);

      const createdAi = db.prepare("SELECT * FROM messages WHERE id = ?").get(aiMsgId);
      aiReplyMsg = createdAi ? parseMessage(createdAi) : null;
    }
  }

  db.prepare(
    "UPDATE channels SET messages_today = messages_today + 1, last_sync_at = ? WHERE id = ?"
  ).run(now, channel);

  const updatedConvRow = db.prepare("SELECT * FROM conversations WHERE id = ?").get(conversationId)!;
  const updatedContactRow = db
    .prepare("SELECT * FROM contacts WHERE id = ?")
    .get(String(updatedConvRow.contact_id))!;

  return NextResponse.json({
    conversation: parseConversation(updatedConvRow, parseContact(updatedContactRow)),
    aiReply: aiReplyMsg,
    triggeredWorkflows,
  });
}
