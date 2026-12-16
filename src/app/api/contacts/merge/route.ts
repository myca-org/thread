import { NextRequest, NextResponse } from "next/server";
import { getDb, parseContact } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    primaryId: string;
    duplicateIds: string[];
  };

  if (!body.primaryId || !Array.isArray(body.duplicateIds) || body.duplicateIds.length === 0) {
    return NextResponse.json({ error: "primaryId and duplicateIds required" }, { status: 400 });
  }

  const primaryRow = db.prepare("SELECT * FROM contacts WHERE id = ?").get(body.primaryId);
  if (!primaryRow) {
    return NextResponse.json({ error: "Primary contact not found" }, { status: 404 });
  }

  const primary = parseContact(primaryRow);
  const mergedTags = new Set(primary.tags.filter((t) => t !== "auto-detected-duplicate"));
  const mergedFields = { ...primary.custom_fields };
  let phone = primary.phone;
  let email = primary.email;
  let ig = primary.instagram_handle;
  let li = primary.linkedin_handle;
  let fb = primary.messenger_id;
  let wa = primary.whatsapp_id;

  for (const dupId of body.duplicateIds) {
    if (dupId === body.primaryId) continue;
    const dupRow = db.prepare("SELECT * FROM contacts WHERE id = ?").get(dupId);
    if (!dupRow) continue;
    const dup = parseContact(dupRow);

    phone = phone || dup.phone;
    email = email || dup.email;
    ig = ig || dup.instagram_handle;
    li = li || dup.linkedin_handle;
    fb = fb || dup.messenger_id;
    wa = wa || dup.whatsapp_id;

    dup.tags
      .filter((t) => t !== "auto-detected-duplicate")
      .forEach((t) => mergedTags.add(t));
    Object.assign(mergedFields, dup.custom_fields, primary.custom_fields);

    // Reassign conversations & bookings to primary contact
    db.prepare("UPDATE conversations SET contact_id = ? WHERE contact_id = ?").run(
      primary.id,
      dup.id
    );
    db.prepare("UPDATE bookings SET contact_id = ?, contact_name = ? WHERE contact_id = ?").run(
      primary.id,
      primary.name,
      dup.id
    );

    db.prepare("DELETE FROM contacts WHERE id = ?").run(dup.id);
  }

  db.prepare(
    `UPDATE contacts
     SET phone = ?, email = ?, whatsapp_id = ?, instagram_handle = ?, linkedin_handle = ?, messenger_id = ?, tags = ?, custom_fields = ?
     WHERE id = ?`
  ).run(
    phone,
    email,
    wa,
    ig,
    li,
    fb,
    JSON.stringify(Array.from(mergedTags)),
    JSON.stringify(mergedFields),
    primary.id
  );

  const updated = db.prepare("SELECT * FROM contacts WHERE id = ?").get(primary.id);
  return NextResponse.json({ merged: updated ? parseContact(updated) : null });
}
