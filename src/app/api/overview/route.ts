import { NextResponse } from "next/server";
import { getDb, parseChannel, parseSettings, parseTemplate } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const settingsRow = db.prepare("SELECT * FROM workspace_settings WHERE id = 'default'").get();
  const channelRows = db.prepare("SELECT * FROM channels").all();
  const templateRows = db.prepare("SELECT * FROM whatsapp_templates").all();
  const openCountRow = db
    .prepare("SELECT COUNT(*) as c FROM conversations WHERE status = 'open'")
    .get() as { c: number };
  const unreadRow = db
    .prepare("SELECT COALESCE(SUM(unread_count), 0) as c FROM conversations WHERE status = 'open'")
    .get() as { c: number };
  const contactsRow = db.prepare("SELECT COUNT(*) as c FROM contacts").get() as { c: number };

  return NextResponse.json({
    settings: settingsRow ? parseSettings(settingsRow) : null,
    channels: channelRows.map(parseChannel),
    templates: templateRows.map(parseTemplate),
    counts: {
      open_conversations: openCountRow?.c ?? 0,
      unread_messages: unreadRow?.c ?? 0,
      total_contacts: contactsRow?.c ?? 0,
    },
  });
}
