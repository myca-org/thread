import { NextRequest, NextResponse } from "next/server";
import { getDb, parseBooking, parseContact } from "@/lib/db";
import type { ChannelType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const bookings = db
    .prepare("SELECT * FROM bookings ORDER BY datetime(scheduled_for) ASC")
    .all()
    .map(parseBooking);
  const contacts = db
    .prepare("SELECT * FROM contacts ORDER BY name ASC")
    .all()
    .map(parseContact);

  return NextResponse.json({ bookings, contacts });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    contactId: string;
    title: string;
    hostName?: string;
    scheduledFor: string;
    durationMins?: number;
    channel?: ChannelType;
    notes?: string;
  };

  if (!body.contactId || !body.title?.trim() || !body.scheduledFor) {
    return NextResponse.json(
      { error: "contactId, title, and scheduledFor are required" },
      { status: 400 }
    );
  }

  const contactRow = db.prepare("SELECT * FROM contacts WHERE id = ?").get(body.contactId);
  if (!contactRow) {
    return NextResponse.json({ error: "Contact not found" }, { status: 404 });
  }
  const contact = parseContact(contactRow);
  const now = new Date().toISOString();
  const id = `bk_${Date.now()}`;

  db.prepare(
    `INSERT INTO bookings (id, contact_id, contact_name, contact_phone, title, host_name, scheduled_for, duration_mins, status, channel, reminder_sent, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, 1, ?, ?)`
  ).run(
    id,
    contact.id,
    contact.name,
    contact.phone,
    body.title.trim(),
    body.hostName || "Shelden R.",
    body.scheduledFor,
    body.durationMins || 30,
    body.channel || "whatsapp",
    body.notes || "Booked via MYCA Thread native scheduler",
    now
  );

  // Move contact to 'booked' lifecycle stage automatically
  db.prepare("UPDATE contacts SET lifecycle_stage = 'booked' WHERE id = ?").run(contact.id);

  const row = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id);
  return NextResponse.json({ booking: row ? parseBooking(row) : null });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    id: string;
    status?: "confirmed" | "completed" | "cancelled";
    reminder_sent?: boolean;
  };

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  if (body.status) {
    db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(body.status, body.id);
  }
  if (body.reminder_sent !== undefined) {
    db.prepare("UPDATE bookings SET reminder_sent = ? WHERE id = ?").run(
      body.reminder_sent ? 1 : 0,
      body.id
    );
  }

  const row = db.prepare("SELECT * FROM bookings WHERE id = ?").get(body.id);
  return NextResponse.json({ booking: row ? parseBooking(row) : null });
}
