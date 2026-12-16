export type ChannelType =
  | "whatsapp"
  | "instagram"
  | "messenger"
  | "linkedin"
  | "email"
  | "voip";

export type LifecycleStage =
  | "new_lead"
  | "qualified"
  | "booked"
  | "customer"
  | "at_risk";

export type ConversationStatus = "open" | "snoozed" | "closed";

export type SenderType = "contact" | "human_agent" | "ai_agent" | "system";

export type MessageType =
  | "text"
  | "template"
  | "booking_card"
  | "call_log"
  | "note";

export interface ContactCustomFields {
  budget?: string;
  timeline?: string;
  intent?: string;
  source?: string;
  [key: string]: string | undefined;
}

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  whatsapp_id: string | null;
  instagram_handle: string | null;
  linkedin_handle: string | null;
  messenger_id: string | null;
  company: string | null;
  lifecycle_stage: LifecycleStage;
  lead_score: number;
  deal_value: number;
  tags: string[];
  custom_fields: ContactCustomFields;
  assigned_to: string | null;
  last_seen_at: string;
  created_at: string;
}

export interface DuplicateGroup {
  key: string;
  reason: string;
  contacts: Contact[];
}

export interface Conversation {
  id: string;
  contact_id: string;
  channel: ChannelType;
  status: ConversationStatus;
  ai_handled: boolean;
  ai_agent_id: string | null;
  ai_confidence: number;
  handoff_reason: string | null;
  assigned_to: string | null;
  unread_count: number;
  window_expires_at: string | null;
  last_message_preview: string;
  last_message_at: string;
  csat_score: number | null;
  created_at: string;
  contact?: Contact;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_type: SenderType;
  sender_name: string;
  channel: ChannelType;
  body: string;
  message_type: MessageType;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type PlaybookType =
  | "lead_qualifier"
  | "appointment_booker"
  | "support_triage"
  | "cart_recovery";

export interface AIAgent {
  id: string;
  name: string;
  playbook_type: PlaybookType;
  active: boolean;
  tone: string;
  welcome_message: string;
  knowledge_base: string;
  qualification_fields: string[];
  escalation_rules: string[];
  resolution_rate: number;
  conversations_handled: number;
  created_at: string;
}

export interface WorkflowStep {
  type: "trigger" | "condition" | "action";
  label: string;
  detail: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger_type:
    | "inbound_message"
    | "window_expiring"
    | "stage_changed"
    | "conversation_closed";
  condition_summary: string;
  action_summary: string;
  steps: WorkflowStep[];
  active: boolean;
  runs_count: number;
  last_run_at: string | null;
  created_at: string;
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  category: "utility" | "marketing" | "authentication";
  status: "approved" | "pending";
  language: string;
  body: string;
  estimated_cost_usd: number;
}

export interface Broadcast {
  id: string;
  name: string;
  template_id: string;
  target_stage: LifecycleStage | "all";
  recipient_count: number;
  estimated_meta_cost: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  replied_count: number;
  status: "draft" | "sent";
  sent_at: string | null;
  created_at: string;
}

export interface Booking {
  id: string;
  contact_id: string;
  contact_name: string;
  contact_phone: string | null;
  title: string;
  host_name: string;
  scheduled_for: string;
  duration_mins: number;
  status: "confirmed" | "completed" | "cancelled";
  channel: ChannelType;
  reminder_sent: boolean;
  notes: string | null;
  created_at: string;
}

export interface ChannelHealth {
  id: ChannelType;
  name: string;
  status: "connected" | "degraded" | "disconnected";
  account_label: string;
  latency_ms: number;
  last_sync_at: string;
  messages_today: number;
  health_note: string;
}

export interface Integration {
  id: string;
  name: string;
  category: "crm" | "automation" | "calendar" | "webhook";
  connected: boolean;
  config_summary: string;
  last_synced_at: string | null;
}

export interface WorkspaceSettings {
  id: string;
  workspace_name: string;
  plan_name: string;
  monthly_price_usd: number;
  account_paused: boolean;
  ai_provider: "built_in" | "openai" | "gemini";
  booking_availability: {
    days: string[];
    start_hour: string;
    end_hour: string;
    slot_duration_mins: number;
    timezone: string;
  };
  webhook_url: string;
  ttm_revenue_usd: number;
  ttm_profit_usd: number;
}
