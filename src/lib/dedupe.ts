import type { Contact, DuplicateGroup } from "./types";

function normalizePhone(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 ? digits : null;
}

export function findDuplicateGroups(contacts: Contact[]): DuplicateGroup[] {
  const byKey = new Map<string, { reason: string; items: Contact[] }>();

  // Group by email first, then phone
  const assigned = new Set<string>();

  const emailMap = new Map<string, Contact[]>();
  for (const c of contacts) {
    if (c.email) {
      const k = c.email.trim().toLowerCase();
      emailMap.set(k, [...(emailMap.get(k) || []), c]);
    }
  }

  for (const [email, list] of emailMap.entries()) {
    if (list.length > 1) {
      byKey.set(`email:${email}`, {
        reason: `Shared email (${email})`,
        items: list,
      });
      list.forEach((c) => assigned.add(c.id));
    }
  }

  const phoneMap = new Map<string, Contact[]>();
  for (const c of contacts) {
    if (assigned.has(c.id)) continue;
    const norm = normalizePhone(c.phone);
    if (norm) {
      phoneMap.set(norm, [...(phoneMap.get(norm) || []), c]);
    }
  }

  for (const [phone, list] of phoneMap.entries()) {
    if (list.length > 1) {
      byKey.set(`phone:${phone}`, {
        reason: `Shared phone (+${phone})`,
        items: list,
      });
    }
  }

  return Array.from(byKey.entries()).map(([key, val]) => ({
    key,
    reason: val.reason,
    contacts: val.items,
  }));
}
