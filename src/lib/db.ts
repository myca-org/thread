import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  AIAgent,
  Booking,
  Broadcast,
  ChannelHealth,
  ChannelType,
  Contact,
  Conversation,
  Integration,
  LifecycleStage,
  Message,
  WhatsAppTemplate,
  Workflow,
  WorkspaceSettings,
} from "./types";

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "myca-thread-data")
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "myca-thread.db");

declare global {
  var __mycaDb: DatabaseSync | undefined;
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): DatabaseSync {
  if (global.__mycaDb) {
    return global.__mycaDb;
  }
  ensureDir();
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  seedIfEmpty(db);
  global.__mycaDb = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      whatsapp_id TEXT,
      instagram_handle TEXT,
      linkedin_handle TEXT,
      messenger_id TEXT,
      company TEXT,
      lifecycle_stage TEXT NOT NULL DEFAULT 'new_lead',
      lead_score INTEGER NOT NULL DEFAULT 50,
      deal_value INTEGER NOT NULL DEFAULT 0,
      tags TEXT NOT NULL DEFAULT '[]',
      custom_fields TEXT NOT NULL DEFAULT '{}',
      assigned_to TEXT,
      last_seen_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      contact_id TEXT NOT NULL,
      channel TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      ai_handled INTEGER NOT NULL DEFAULT 1,
      ai_agent_id TEXT,
      ai_confidence INTEGER NOT NULL DEFAULT 92,
      handoff_reason TEXT,
      assigned_to TEXT,
      unread_count INTEGER NOT NULL DEFAULT 0,
      window_expires_at TEXT,
      last_message_preview TEXT NOT NULL DEFAULT '',
      last_message_at TEXT NOT NULL,
      csat_score INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender_type TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      channel TEXT NOT NULL,
      body TEXT NOT NULL,
      message_type TEXT NOT NULL DEFAULT 'text',
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      playbook_type TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      tone TEXT NOT NULL,
      welcome_message TEXT NOT NULL,
      knowledge_base TEXT NOT NULL,
      qualification_fields TEXT NOT NULL DEFAULT '[]',
      escalation_rules TEXT NOT NULL DEFAULT '[]',
      resolution_rate INTEGER NOT NULL DEFAULT 88,
      conversations_handled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      trigger_type TEXT NOT NULL,
      condition_summary TEXT NOT NULL,
      action_summary TEXT NOT NULL,
      steps_json TEXT NOT NULL DEFAULT '[]',
      active INTEGER NOT NULL DEFAULT 1,
      runs_count INTEGER NOT NULL DEFAULT 0,
      last_run_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS whatsapp_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved',
      language TEXT NOT NULL DEFAULT 'en_US',
      body TEXT NOT NULL,
      estimated_cost_usd REAL NOT NULL DEFAULT 0.02
    );

    CREATE TABLE IF NOT EXISTS broadcasts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      template_id TEXT NOT NULL,
      target_stage TEXT NOT NULL,
      recipient_count INTEGER NOT NULL DEFAULT 0,
      estimated_meta_cost REAL NOT NULL DEFAULT 0,
      sent_count INTEGER NOT NULL DEFAULT 0,
      delivered_count INTEGER NOT NULL DEFAULT 0,
      read_count INTEGER NOT NULL DEFAULT 0,
      replied_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'sent',
      sent_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      contact_id TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      contact_phone TEXT,
      title TEXT NOT NULL,
      host_name TEXT NOT NULL,
      scheduled_for TEXT NOT NULL,
      duration_mins INTEGER NOT NULL DEFAULT 30,
      status TEXT NOT NULL DEFAULT 'confirmed',
      channel TEXT NOT NULL DEFAULT 'whatsapp',
      reminder_sent INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS channels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'connected',
      account_label TEXT NOT NULL,
      latency_ms INTEGER NOT NULL DEFAULT 120,
      last_sync_at TEXT NOT NULL,
      messages_today INTEGER NOT NULL DEFAULT 0,
      health_note TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS integrations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      connected INTEGER NOT NULL DEFAULT 0,
      config_summary TEXT NOT NULL,
      last_synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS workspace_settings (
      id TEXT PRIMARY KEY,
      workspace_name TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      monthly_price_usd INTEGER NOT NULL,
      account_paused INTEGER NOT NULL DEFAULT 0,
      ai_provider TEXT NOT NULL DEFAULT 'built_in',
      booking_availability TEXT NOT NULL,
      webhook_url TEXT NOT NULL,
      ttm_revenue_usd INTEGER NOT NULL DEFAULT 132000,
      ttm_profit_usd INTEGER NOT NULL DEFAULT 83000
    );
  `);
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

function minsAgo(mins: number): string {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

function seedIfEmpty(db: DatabaseSync) {
  const existing = db.prepare("SELECT COUNT(*) as c FROM contacts").get() as { c: number };
  if (existing && existing.c > 0) return;

  // Workspace Settings
  db.prepare(
    `INSERT INTO workspace_settings (id, workspace_name, plan_name, monthly_price_usd, account_paused, ai_provider, booking_availability, webhook_url, ttm_revenue_usd, ttm_profit_usd)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    "default",
    "MYCA Thread HQ",
    "Flat Growth (Unlimited Contacts)",
    49,
    0,
    "built_in",
    JSON.stringify({
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      start_hour: "09:00",
      end_hour: "17:30",
      slot_duration_mins: 30,
      timezone: "America/New_York",
    }),
    "https://hooks.mycathread.app/v1/crm-sync",
    132000,
    83000
  );

  // Channels
  const channelStmt = db.prepare(
    `INSERT INTO channels (id, name, status, account_label, latency_ms, last_sync_at, messages_today, health_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  channelStmt.run("whatsapp", "WhatsApp Cloud API", "connected", "+1 (415) 890-4410", 84, minsAgo(1), 418, "Meta WABA verified · Quality rating: Green");
  channelStmt.run("instagram", "Instagram Direct", "connected", "@mycathread.studio", 112, minsAgo(2), 146, "Graph API webhook active");
  channelStmt.run("messenger", "Facebook Messenger", "connected", "MYCA Thread Official", 129, minsAgo(4), 74, "Page token valid");
  channelStmt.run("linkedin", "LinkedIn Messaging", "connected", "MYCA Thread B2B", 165, minsAgo(3), 52, "Native LinkedIn bridge active (no 3rd-party tax)");
  channelStmt.run("email", "Shared Email", "connected", "hello@mycathread.io", 95, minsAgo(1), 89, "IMAP/SMTP synced");
  channelStmt.run("voip", "Voice & VoIP", "degraded", "+1 (415) 890-4411", 340, minsAgo(9), 18, "SIP jitter elevated — click Reconnect Diagnostic to stabilize");

  // AI Agents
  const agentStmt = db.prepare(
    `INSERT INTO ai_agents (id, name, playbook_type, active, tone, welcome_message, knowledge_base, qualification_fields, escalation_rules, resolution_rate, conversations_handled, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  agentStmt.run(
    "agent_qual",
    "Maya · WhatsApp Lead Qualifier",
    "lead_qualifier",
    1,
    "Warm, direct, consultative",
    "Hey! Welcome to MYCA Thread. What team size and monthly WhatsApp volume are you working with?",
    `Pricing: Flat $49/mo for unlimited contacts (unlike MAC-based tools that charge extra when inbound DMs spike).
Pause policy: Freeze your account anytime at $0/mo with zero cancellation fees.
Channels included: WhatsApp Cloud API, Instagram DM, Facebook Messenger, LinkedIn, Email, and VoIP call logs.
Setup time: Under 5 minutes using 1-click AI playbooks and built-in appointment scheduling.
Meta 24h rule: MYCA Thread tracks the 24-hour window live and automatically switches to approved templates when expired.`,
    JSON.stringify(["team_size", "monthly_volume", "budget", "timeline"]),
    JSON.stringify([
      "Escalate to human if deal value > $2,500/yr",
      "Escalate immediately if customer mentions refund, angry, or legal",
      "Hand off when confidence drops below 75%",
    ]),
    91,
    1284,
    minsAgo(14400)
  );
  agentStmt.run(
    "agent_book",
    "Atlas · Appointment Booker",
    "appointment_booker",
    1,
    "Crisp, helpful, zero-fluff",
    "I can lock in a 30-minute walkthrough right here on WhatsApp. Do mornings or afternoons work better for you?",
    `Available slots: Mon-Fri 9:00 AM to 5:30 PM EST, 30-minute discovery & migration demos.
Migration: We import contacts from Respond.io, HubSpot, or CSV and deduplicate phone/email handles automatically.
Calendar sync: Built-in scheduler syncs directly with Google Calendar.`,
    JSON.stringify(["preferred_day", "preferred_time", "email"]),
    JSON.stringify(["Hand off if user asks for custom enterprise SLA"]),
    94,
    642,
    minsAgo(10080)
  );
  agentStmt.run(
    "agent_support",
    "Sage · Support & 24h Triage",
    "support_triage",
    1,
    "Calm, precise, empathetic",
    "Hi there — tell me what you're seeing and I'll resolve it or pull in an engineer right away.",
    `Channel reconnects: Run 1-click diagnostic in Settings > Channel Health without losing message history.
WhatsApp 24-hour rule: Free replies within 24h of the customer's last message; approved templates required afterward.
Refunds & billing: Accounts can be paused anytime from Settings with $0/mo charge.`,
    JSON.stringify(["issue_category", "urgency"]),
    JSON.stringify([
      "Escalate if refund > $200 requested",
      "Escalate if outage or billing dispute detected",
    ]),
    86,
    915,
    minsAgo(8640)
  );
  agentStmt.run(
    "agent_cart",
    "Pulse · Follow-up & Re-engagement",
    "cart_recovery",
    0,
    "Friendly, concise",
    "Quick check-in! Want me to save your migration slot or answer any pricing questions?",
    `Offer 14-day full migration Concierge free with $49/mo flat Growth plan.`,
    JSON.stringify(["blocker"]),
    JSON.stringify(["Stop follow-up immediately if user replies STOP"]),
    79,
    214,
    minsAgo(4320)
  );

  // Contacts (9 contacts, including 2 intentional duplicate pairs for Merge UI)
  const contactStmt = db.prepare(
    `INSERT INTO contacts (id, name, phone, email, whatsapp_id, instagram_handle, linkedin_handle, messenger_id, company, lifecycle_stage, lead_score, deal_value, tags, custom_fields, assigned_to, last_seen_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  contactStmt.run(
    "c_elena",
    "Elena Rostova",
    "+1 305 555 0148",
    "elena@solarismedspa.com",
    "13055550148",
    "@elena.solaris",
    null,
    null,
    "Solaris MedSpa",
    "qualified",
    92,
    3600,
    JSON.stringify(["high-intent", "migration-from-respondio", "medspa"]),
    JSON.stringify({
      budget: "$50-150/mo flat",
      timeline: "This week",
      intent: "Migrate 4,200 WhatsApp patients + native booking",
      source: "WhatsApp Ad",
    }),
    "Maya (AI)",
    minsAgo(4),
    minsAgo(4320)
  );

  contactStmt.run(
    "c_marcus",
    "Marcus Vance",
    "+1 415 555 0192",
    "mvance@kinetixfreight.io",
    "14155550192",
    null,
    "linkedin.com/in/marcus-vance",
    null,
    "Kinetix Freight",
    "booked",
    88,
    5400,
    JSON.stringify(["b2b", "linkedin-bridge", "vip"]),
    JSON.stringify({
      budget: "$49/mo + 5 seats",
      timeline: "Immediate",
      intent: "Unify LinkedIn outbound + WhatsApp dispatch updates",
      source: "LinkedIn",
    }),
    "Shelden R.",
    minsAgo(18),
    minsAgo(2880)
  );

  contactStmt.run(
    "c_priya",
    "Priya Nair",
    "+44 7700 900412",
    "priya@bloomcart.co.uk",
    "447700900412",
    "@bloomcart.uk",
    null,
    null,
    "BloomCart UK",
    "at_risk",
    64,
    2400,
    JSON.stringify(["escalation", "billing-question"]),
    JSON.stringify({
      budget: "Sensitive to MAC spikes",
      timeline: "Urgent",
      intent: "Needs refund policy + channel sync check",
      source: "Instagram DM",
    }),
    "Shelden R.",
    minsAgo(35),
    minsAgo(7200)
  );

  contactStmt.run(
    "c_mateo",
    "Mateo Silva",
    "+52 55 5550 1829",
    "mateo@casaverde.mx",
    "525555501829",
    null,
    null,
    "mateo.silva.mx",
    "Casa Verde Estates",
    "new_lead",
    79,
    4800,
    JSON.stringify(["real-estate", "whatsapp-primary"]),
    JSON.stringify({
      budget: "Exploring",
      timeline: "30 days",
      intent: "Automated property tour booking on WhatsApp",
      source: "WhatsApp Click-to-Chat",
    }),
    "Maya (AI)",
    minsAgo(12),
    minsAgo(900)
  );

  contactStmt.run(
    "c_chloe",
    "Chloe Laurent",
    "+33 6 12 34 56 78",
    "chloe@atelierlaurent.fr",
    "33612345678",
    "@atelierlaurent",
    null,
    null,
    "Atelier Laurent",
    "customer",
    96,
    7200,
    JSON.stringify(["customer", "broadcast-vip"]),
    JSON.stringify({
      budget: "$49/mo Growth",
      timeline: "Live",
      intent: "VIP drop broadcasts + AI FAQ",
      source: "Referral",
    }),
    "Atlas (AI)",
    minsAgo(1620),
    minsAgo(20000)
  );

  contactStmt.run(
    "c_devon",
    "Devon Brooks",
    "+1 646 555 0171",
    "devon@northstarfitness.com",
    "16465550171",
    null,
    null,
    null,
    "Northstar Fitness",
    "qualified",
    83,
    1800,
    JSON.stringify(["fitness", "voip-follow-up"]),
    JSON.stringify({
      budget: "$49/mo",
      timeline: "Next Monday",
      intent: "Trial class reminders via WhatsApp + VoIP call notes",
      source: "VoIP Inbound",
    }),
    "Shelden R.",
    minsAgo(1400),
    minsAgo(5000)
  );

  // Duplicate pair 1: Elena Rostova on Instagram with same email/phone!
  contactStmt.run(
    "c_elena_dup",
    "Elena R. (IG)",
    "+1 305 555 0148",
    "elena@solarismedspa.com",
    null,
    "@elena.rostova.med",
    null,
    null,
    "Solaris MedSpa",
    "new_lead",
    60,
    0,
    JSON.stringify(["auto-detected-duplicate"]),
    JSON.stringify({
      intent: "Asked about Instagram DM pricing before WhatsApp",
      source: "Instagram Comment",
    }),
    null,
    minsAgo(190),
    minsAgo(500)
  );

  // Duplicate pair 2: Mateo Silva duplicate from Messenger
  contactStmt.run(
    "c_mateo_dup",
    "Mateo S.",
    null,
    "mateo@casaverde.mx",
    null,
    null,
    null,
    "fb_mateo_991",
    "Casa Verde",
    "new_lead",
    55,
    0,
    JSON.stringify(["auto-detected-duplicate"]),
    JSON.stringify({
      intent: "Messaged Facebook Page about API setup",
      source: "Facebook Messenger",
    }),
    null,
    minsAgo(310),
    minsAgo(600)
  );

  contactStmt.run(
    "c_hana",
    "Hana Takahashi",
    "+81 90 1234 5678",
    "hana@soraroasters.jp",
    "819012345678",
    "@soraroasters",
    "linkedin.com/in/hanatakahashi",
    null,
    "Sora Roasters",
    "customer",
    95,
    4200,
    JSON.stringify(["ecommerce", "multi-channel"]),
    JSON.stringify({
      budget: "$49/mo",
      timeline: "Live",
      intent: "Wholesale WhatsApp ordering",
      source: "Email",
    }),
    "Maya (AI)",
    minsAgo(90),
    minsAgo(12000)
  );

  // Conversations
  const convStmt = db.prepare(
    `INSERT INTO conversations (id, contact_id, channel, status, ai_handled, ai_agent_id, ai_confidence, handoff_reason, assigned_to, unread_count, window_expires_at, last_message_preview, last_message_at, csat_score, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  convStmt.run(
    "conv_elena",
    "c_elena",
    "whatsapp",
    "open",
    1,
    "agent_qual",
    94,
    null,
    "Maya (AI)",
    2,
    hoursFromNow(21.4),
    "Yes! We have ~4,200 monthly contacts and Respond.io keeps bumping our tier. Can we book a migration call?",
    minsAgo(4),
    null,
    minsAgo(42)
  );

  convStmt.run(
    "conv_priya",
    "c_priya",
    "whatsapp",
    "open",
    0,
    "agent_support",
    58,
    "Confidence 58% · Customer asked about pausing & billing freeze",
    "Shelden R.",
    1,
    hoursFromNow(0.65), // 39 minutes left -> Urgent 24h warning!
    "We were billed twice while paused on our old tool. If we pause MYCA Thread for 2 months, do you still charge?",
    minsAgo(11),
    null,
    minsAgo(180)
  );

  convStmt.run(
    "conv_marcus",
    "c_marcus",
    "linkedin",
    "open",
    1,
    "agent_book",
    96,
    null,
    "Shelden R.",
    0,
    null, // LinkedIn has no Meta 24h lock
    "Confirmed for Thursday 10:30 AM EST. Appreciate the LinkedIn + WhatsApp sync.",
    minsAgo(18),
    5,
    minsAgo(500)
  );

  convStmt.run(
    "conv_mateo",
    "c_mateo",
    "instagram",
    "open",
    1,
    "agent_qual",
    89,
    null,
    "Maya (AI)",
    1,
    hoursFromNow(16.2),
    "How fast can your AI book real estate tours without building 40 workflow nodes?",
    minsAgo(12),
    null,
    minsAgo(80)
  );

  convStmt.run(
    "conv_chloe",
    "c_chloe",
    "whatsapp",
    "open",
    0,
    "agent_book",
    90,
    null,
    "Shelden R.",
    0,
    hoursFromNow(-4.5), // EXPIRED! Demonstrates Template Mode guard
    "Merci! Let me know when the new Paris showroom broadcast template is ready.",
    minsAgo(1710),
    5,
    minsAgo(9000)
  );

  convStmt.run(
    "conv_devon",
    "c_devon",
    "voip",
    "open",
    0,
    null,
    100,
    null,
    "Shelden R.",
    0,
    null,
    "VoIP Call (4m 18s) · Summary: Wants WhatsApp trial reminders for 3 gym locations.",
    minsAgo(140),
    null,
    minsAgo(300)
  );

  convStmt.run(
    "conv_hana",
    "c_hana",
    "email",
    "closed",
    1,
    "agent_support",
    97,
    null,
    "Sage (AI)",
    0,
    null,
    "All set — our HubSpot sync is flowing cleanly now. Thanks!",
    minsAgo(90),
    5,
    minsAgo(2400)
  );

  // Messages
  const msgStmt = db.prepare(
    `INSERT INTO messages (id, conversation_id, sender_type, sender_name, channel, body, message_type, metadata, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  // Elena thread
  msgStmt.run(
    "m_e1",
    "conv_elena",
    "contact",
    "Elena Rostova",
    "whatsapp",
    "Hi! Saw you integrate WhatsApp + appointment booking without per-contact overages. Is that true?",
    "text",
    JSON.stringify({}),
    minsAgo(38)
  );
  msgStmt.run(
    "m_e2",
    "conv_elena",
    "ai_agent",
    "Maya (AI)",
    "whatsapp",
    "Hey Elena! Yes — MYCA Thread is a flat $49/mo with unlimited contacts, so inbound spikes never inflate your bill. Roughly how many WhatsApp conversations does Solaris MedSpa handle monthly?",
    "text",
    JSON.stringify({ confidence: 95, extracted: { source: "WhatsApp Ad" } }),
    minsAgo(36)
  );
  msgStmt.run(
    "m_e3",
    "conv_elena",
    "contact",
    "Elena Rostova",
    "whatsapp",
    "Yes! We have ~4,200 monthly contacts and Respond.io keeps bumping our tier. Can we book a migration call?",
    "text",
    JSON.stringify({}),
    minsAgo(4)
  );

  // Priya thread (human handoff + urgent 24h timer)
  msgStmt.run(
    "m_p1",
    "conv_priya",
    "contact",
    "Priya Nair",
    "whatsapp",
    "We were billed twice while paused on our old tool. If we pause MYCA Thread for 2 months, do you still charge?",
    "text",
    JSON.stringify({}),
    minsAgo(15)
  );
  msgStmt.run(
    "m_p2",
    "conv_priya",
    "system",
    "MYCA Router",
    "whatsapp",
    "AI handed off to Shelden R. — Escalation rule triggered (billing freeze / refund keyword, 58% confidence).",
    "note",
    JSON.stringify({ rule: "billing_dispute" }),
    minsAgo(11)
  );

  // Marcus thread (LinkedIn + booking card)
  msgStmt.run(
    "m_m1",
    "conv_marcus",
    "contact",
    "Marcus Vance",
    "linkedin",
    "Do you actually support LinkedIn Messaging natively alongside WhatsApp?",
    "text",
    JSON.stringify({}),
    minsAgo(55)
  );
  msgStmt.run(
    "m_m2",
    "conv_marcus",
    "ai_agent",
    "Atlas (AI)",
    "linkedin",
    "Yep — LinkedIn Messaging, WhatsApp, IG, Messenger, Email, and VoIP all land in one thread per contact. Here is a direct booking card for Thursday:",
    "booking_card",
    JSON.stringify({ slot: "Thu 10:30 AM EST", duration: "30 min", host: "Shelden R." }),
    minsAgo(30)
  );
  msgStmt.run(
    "m_m3",
    "conv_marcus",
    "contact",
    "Marcus Vance",
    "linkedin",
    "Confirmed for Thursday 10:30 AM EST. Appreciate the LinkedIn + WhatsApp sync.",
    "text",
    JSON.stringify({}),
    minsAgo(18)
  );

  // Mateo thread
  msgStmt.run(
    "m_ma1",
    "conv_mateo",
    "contact",
    "Mateo Silva",
    "instagram",
    "How fast can your AI book real estate tours without building 40 workflow nodes?",
    "text",
    JSON.stringify({}),
    minsAgo(12)
  );

  // Chloe thread (expired 24h window)
  msgStmt.run(
    "m_c1",
    "conv_chloe",
    "human_agent",
    "Shelden R.",
    "whatsapp",
    "Hi Chloe — your Atelier Laurent VIP broadcast template is approved and ready.",
    "template",
    JSON.stringify({ template_name: "vip_showroom_invite" }),
    minsAgo(1730)
  );
  msgStmt.run(
    "m_c2",
    "conv_chloe",
    "contact",
    "Chloe Laurent",
    "whatsapp",
    "Merci! Let me know when the new Paris showroom broadcast template is ready.",
    "text",
    JSON.stringify({}),
    minsAgo(1710)
  );

  // Devon VoIP log
  msgStmt.run(
    "m_d1",
    "conv_devon",
    "system",
    "VoIP Bridge",
    "voip",
    "Inbound VoIP call from +1 646 555 0171 (4m 18s). AI Call Transcript Summary: Northstar Fitness wants automated WhatsApp trial class reminders across 3 NYC gyms; deal est. $1,800/yr.",
    "call_log",
    JSON.stringify({ duration_secs: 258, recording_available: true }),
    minsAgo(140)
  );

  // Hana email
  msgStmt.run(
    "m_h1",
    "conv_hana",
    "contact",
    "Hana Takahashi",
    "email",
    "All set — our HubSpot sync is flowing cleanly now. Thanks!",
    "text",
    JSON.stringify({}),
    minsAgo(90)
  );

  // Workflows
  const wfStmt = db.prepare(
    `INSERT INTO workflows (id, name, description, trigger_type, condition_summary, action_summary, steps_json, active, runs_count, last_run_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  wfStmt.run(
    "wf_vip",
    "VIP & Migration Lead Fast-Track",
    "Instantly tags high-value WhatsApp leads, assigns to founder, and sends calendar card.",
    "inbound_message",
    "Message mentions 'migrate', '4,000+', or deal > $2,500",
    "Tag 'migration-from-respondio' + Notify owner + Offer booking slot",
    JSON.stringify([
      { type: "trigger", label: "Inbound Message", detail: "WhatsApp, IG, or LinkedIn" },
      { type: "condition", label: "Intent Match", detail: "Mentions migration, pricing, or > 1,000 contacts" },
      { type: "action", label: "Qualify & Route", detail: "Set stage = Qualified & attach Atlas Booker" },
    ]),
    1,
    142,
    minsAgo(4),
    minsAgo(14400)
  );
  wfStmt.run(
    "wf_24h",
    "24-Hour Window Expiry Guard",
    "Prevents silent Meta delivery failures by prompting a utility template at 22h.",
    "window_expiring",
    "WhatsApp 24h window < 60 mins remaining & status = Open",
    "Alert assigned agent + pre-load approved Utility template",
    JSON.stringify([
      { type: "trigger", label: "Window < 60m", detail: "Meta 24h session countdown alert" },
      { type: "condition", label: "Unresolved Thread", detail: "Conversation still open" },
      { type: "action", label: "Switch to Template", detail: "Queue approved follow-up template ($0.014)" },
    ]),
    1,
    67,
    minsAgo(11),
    minsAgo(10000)
  );
  wfStmt.run(
    "wf_csat",
    "1-Click Post-Resolution CSAT",
    "Captures 1-5 star rating right inside WhatsApp after a ticket closes.",
    "conversation_closed",
    "Thread marked Closed after >= 2 replies",
    "Send interactive 1-5 CSAT survey + log analytics",
    JSON.stringify([
      { type: "trigger", label: "Thread Closed", detail: "By human or AI agent" },
      { type: "condition", label: "Substantive Chat", detail: "At least 2 messages exchanged" },
      { type: "action", label: "Request CSAT", detail: "Send quick 1-5 rating prompt" },
    ]),
    1,
    319,
    minsAgo(90),
    minsAgo(18000)
  );
  wfStmt.run(
    "wf_dedupe",
    "Cross-Channel Smart Deduplication",
    "Matches incoming Instagram/LinkedIn/Email leads against existing phone/email records.",
    "inbound_message",
    "New handle matches existing phone or email",
    "Flag duplicate pair for 1-click timeline merge",
    JSON.stringify([
      { type: "trigger", label: "New Channel Touch", detail: "IG, Messenger, LinkedIn, or Email" },
      { type: "condition", label: "Identity Match", detail: "Normalized email or phone matches CRM" },
      { type: "action", label: "Flag Merge", detail: "Surface 1-click Merge banner in Contacts" },
    ]),
    1,
    48,
    minsAgo(190),
    minsAgo(9000)
  );

  // WhatsApp Templates
  const tplStmt = db.prepare(
    `INSERT INTO whatsapp_templates (id, name, category, status, language, body, estimated_cost_usd)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  tplStmt.run(
    "tpl_checkin",
    "window_reopen_checkin",
    "utility",
    "approved",
    "en_US",
    "Hi {{1}}, quick follow-up from {{2}} regarding your inquiry. Reply here anytime to continue or pick a time: {{3}}",
    0.014
  );
  tplStmt.run(
    "tpl_booking_remind",
    "appointment_reminder_24h",
    "utility",
    "approved",
    "en_US",
    "Reminder: {{1}}, your {{2}} session with {{3}} is confirmed for {{4}}. Reply RESCHEDULE if needed.",
    0.014
  );
  tplStmt.run(
    "tpl_vip_promo",
    "flat_pricing_migration_offer",
    "marketing",
    "approved",
    "en_US",
    "Hey {{1}}! Tired of surprise contact overages? Move to MYCA Thread flat $49/mo (unlimited contacts) with free 14-day migration concierge.",
    0.042
  );
  tplStmt.run(
    "tpl_csat",
    "post_chat_csat_prompt",
    "utility",
    "approved",
    "en_US",
    "Thanks for chatting with {{1}}, {{2}}! On a scale of 1-5, how helpful was our team today?",
    0.014
  );

  // Broadcasts
  const bcStmt = db.prepare(
    `INSERT INTO broadcasts (id, name, template_id, target_stage, recipient_count, estimated_meta_cost, sent_count, delivered_count, read_count, replied_count, status, sent_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  bcStmt.run(
    "bc_1",
    "Q4 Respond.io Switchers Campaign",
    "tpl_vip_promo",
    "qualified",
    420,
    17.64,
    420,
    414,
    352,
    94,
    "sent",
    minsAgo(2880),
    minsAgo(2900)
  );
  bcStmt.run(
    "bc_2",
    "Customer Onboarding Check-In",
    "tpl_checkin",
    "customer",
    185,
    2.59,
    185,
    183,
    169,
    61,
    "sent",
    minsAgo(1440),
    minsAgo(1500)
  );

  // Bookings
  const bkStmt = db.prepare(
    `INSERT INTO bookings (id, contact_id, contact_name, contact_phone, title, host_name, scheduled_for, duration_mins, status, channel, reminder_sent, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  bkStmt.run(
    "bk_1",
    "c_marcus",
    "Marcus Vance",
    "+1 415 555 0192",
    "LinkedIn + WhatsApp Dispatch Demo",
    "Shelden R.",
    hoursFromNow(26),
    30,
    "confirmed",
    "linkedin",
    1,
    "Needs 5 agent seats + HubSpot deal sync.",
    minsAgo(18)
  );
  bkStmt.run(
    "bk_2",
    "c_elena",
    "Elena Rostova",
    "+1 305 555 0148",
    "4,200-Contact WhatsApp Migration",
    "Shelden R.",
    hoursFromNow(5),
    30,
    "confirmed",
    "whatsapp",
    0,
    "Switching from Respond.io due to MAC tier jump.",
    minsAgo(120)
  );
  bkStmt.run(
    "bk_3",
    "c_devon",
    "Devon Brooks",
    "+1 646 555 0171",
    "Gym Trial Reminder Automation Setup",
    "Atlas (AI)",
    hoursFromNow(50),
    30,
    "confirmed",
    "voip",
    0,
    "Follow-up from VoIP inbound call.",
    minsAgo(130)
  );
  bkStmt.run(
    "bk_4",
    "c_hana",
    "Hana Takahashi",
    "+81 90 1234 5678",
    "HubSpot Webhook Kickoff",
    "Shelden R.",
    hoursFromNow(-24),
    30,
    "completed",
    "email",
    1,
    "Completed — CSAT 5/5.",
    minsAgo(3000)
  );

  // Integrations
  const intStmt = db.prepare(
    `INSERT INTO integrations (id, name, category, connected, config_summary, last_synced_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  intStmt.run("int_hubspot", "HubSpot CRM", "crm", 1, "2-way deal stage & contact sync active", minsAgo(3));
  intStmt.run("int_salesforce", "Salesforce", "crm", 0, "OAuth ready · Map Lead/Opportunity fields", null);
  intStmt.run("int_pipedrive", "Pipedrive", "crm", 0, "API key ready · Sync won deals", null);
  intStmt.run("int_gcal", "Google Calendar", "calendar", 1, "Syncing Shelden R. primary calendar", minsAgo(2));
  intStmt.run("int_zapier", "Zapier / Make", "automation", 1, "4 active Zaps firing on Stage Changed", minsAgo(14));
  intStmt.run("int_webhook", "Custom Webhook", "webhook", 1, "POST https://hooks.mycathread.app/v1/crm-sync", minsAgo(1));
}

// Helper serializers
export function parseContact(row: Record<string, unknown>): Contact {
  return {
    id: String(row.id),
    name: String(row.name),
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    whatsapp_id: row.whatsapp_id ? String(row.whatsapp_id) : null,
    instagram_handle: row.instagram_handle ? String(row.instagram_handle) : null,
    linkedin_handle: row.linkedin_handle ? String(row.linkedin_handle) : null,
    messenger_id: row.messenger_id ? String(row.messenger_id) : null,
    company: row.company ? String(row.company) : null,
    lifecycle_stage: String(row.lifecycle_stage) as LifecycleStage,
    lead_score: Number(row.lead_score ?? 50),
    deal_value: Number(row.deal_value ?? 0),
    tags: JSON.parse(String(row.tags || "[]")),
    custom_fields: JSON.parse(String(row.custom_fields || "{}")),
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    last_seen_at: String(row.last_seen_at),
    created_at: String(row.created_at),
  };
}

export function parseConversation(row: Record<string, unknown>, contact?: Contact): Conversation {
  return {
    id: String(row.id),
    contact_id: String(row.contact_id),
    channel: String(row.channel) as ChannelType,
    status: String(row.status) as Conversation["status"],
    ai_handled: Boolean(row.ai_handled),
    ai_agent_id: row.ai_agent_id ? String(row.ai_agent_id) : null,
    ai_confidence: Number(row.ai_confidence ?? 90),
    handoff_reason: row.handoff_reason ? String(row.handoff_reason) : null,
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    unread_count: Number(row.unread_count ?? 0),
    window_expires_at: row.window_expires_at ? String(row.window_expires_at) : null,
    last_message_preview: String(row.last_message_preview ?? ""),
    last_message_at: String(row.last_message_at),
    csat_score: row.csat_score !== null && row.csat_score !== undefined ? Number(row.csat_score) : null,
    created_at: String(row.created_at),
    contact,
  };
}

export function parseMessage(row: Record<string, unknown>): Message {
  return {
    id: String(row.id),
    conversation_id: String(row.conversation_id),
    sender_type: String(row.sender_type) as Message["sender_type"],
    sender_name: String(row.sender_name),
    channel: String(row.channel) as ChannelType,
    body: String(row.body),
    message_type: String(row.message_type) as Message["message_type"],
    metadata: JSON.parse(String(row.metadata || "{}")),
    created_at: String(row.created_at),
  };
}

export function parseAgent(row: Record<string, unknown>): AIAgent {
  return {
    id: String(row.id),
    name: String(row.name),
    playbook_type: String(row.playbook_type) as AIAgent["playbook_type"],
    active: Boolean(row.active),
    tone: String(row.tone),
    welcome_message: String(row.welcome_message),
    knowledge_base: String(row.knowledge_base),
    qualification_fields: JSON.parse(String(row.qualification_fields || "[]")),
    escalation_rules: JSON.parse(String(row.escalation_rules || "[]")),
    resolution_rate: Number(row.resolution_rate ?? 88),
    conversations_handled: Number(row.conversations_handled ?? 0),
    created_at: String(row.created_at),
  };
}

export function parseWorkflow(row: Record<string, unknown>): Workflow {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description),
    trigger_type: String(row.trigger_type) as Workflow["trigger_type"],
    condition_summary: String(row.condition_summary),
    action_summary: String(row.action_summary),
    steps: JSON.parse(String(row.steps_json || "[]")),
    active: Boolean(row.active),
    runs_count: Number(row.runs_count ?? 0),
    last_run_at: row.last_run_at ? String(row.last_run_at) : null,
    created_at: String(row.created_at),
  };
}

export function parseTemplate(row: Record<string, unknown>): WhatsAppTemplate {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category) as WhatsAppTemplate["category"],
    status: String(row.status) as WhatsAppTemplate["status"],
    language: String(row.language),
    body: String(row.body),
    estimated_cost_usd: Number(row.estimated_cost_usd ?? 0.02),
  };
}

export function parseBroadcast(row: Record<string, unknown>): Broadcast {
  return {
    id: String(row.id),
    name: String(row.name),
    template_id: String(row.template_id),
    target_stage: String(row.target_stage) as Broadcast["target_stage"],
    recipient_count: Number(row.recipient_count ?? 0),
    estimated_meta_cost: Number(row.estimated_meta_cost ?? 0),
    sent_count: Number(row.sent_count ?? 0),
    delivered_count: Number(row.delivered_count ?? 0),
    read_count: Number(row.read_count ?? 0),
    replied_count: Number(row.replied_count ?? 0),
    status: String(row.status) as Broadcast["status"],
    sent_at: row.sent_at ? String(row.sent_at) : null,
    created_at: String(row.created_at),
  };
}

export function parseBooking(row: Record<string, unknown>): Booking {
  return {
    id: String(row.id),
    contact_id: String(row.contact_id),
    contact_name: String(row.contact_name),
    contact_phone: row.contact_phone ? String(row.contact_phone) : null,
    title: String(row.title),
    host_name: String(row.host_name),
    scheduled_for: String(row.scheduled_for),
    duration_mins: Number(row.duration_mins ?? 30),
    status: String(row.status) as Booking["status"],
    channel: String(row.channel) as ChannelType,
    reminder_sent: Boolean(row.reminder_sent),
    notes: row.notes ? String(row.notes) : null,
    created_at: String(row.created_at),
  };
}

export function parseChannel(row: Record<string, unknown>): ChannelHealth {
  return {
    id: String(row.id) as ChannelType,
    name: String(row.name),
    status: String(row.status) as ChannelHealth["status"],
    account_label: String(row.account_label),
    latency_ms: Number(row.latency_ms ?? 100),
    last_sync_at: String(row.last_sync_at),
    messages_today: Number(row.messages_today ?? 0),
    health_note: String(row.health_note ?? ""),
  };
}

export function parseIntegration(row: Record<string, unknown>): Integration {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category) as Integration["category"],
    connected: Boolean(row.connected),
    config_summary: String(row.config_summary),
    last_synced_at: row.last_synced_at ? String(row.last_synced_at) : null,
  };
}

export function parseSettings(row: Record<string, unknown>): WorkspaceSettings {
  return {
    id: String(row.id),
    workspace_name: String(row.workspace_name),
    plan_name: String(row.plan_name),
    monthly_price_usd: Number(row.monthly_price_usd ?? 49),
    account_paused: Boolean(row.account_paused),
    ai_provider: String(row.ai_provider) as WorkspaceSettings["ai_provider"],
    booking_availability: JSON.parse(String(row.booking_availability || "{}")),
    webhook_url: String(row.webhook_url),
    ttm_revenue_usd: Number(row.ttm_revenue_usd ?? 132000),
    ttm_profit_usd: Number(row.ttm_profit_usd ?? 83000),
  };
}
