"use client";

import {
  Briefcase,
  Camera,
  Mail,
  MessageCircle,
  MessagesSquare,
  PhoneCall,
} from "lucide-react";
import type { ChannelType } from "@/lib/types";

const CHANNEL_META: Record<
  ChannelType,
  { label: string; short: string; bg: string; fg: string; border: string }
> = {
  whatsapp: {
    label: "WhatsApp",
    short: "WA",
    bg: "bg-[#e7f4ee]",
    fg: "text-[#0d7a5a]",
    border: "border-[#c4e6d6]",
  },
  instagram: {
    label: "Instagram",
    short: "IG",
    bg: "bg-[#fbeff4]",
    fg: "text-[#9f2d5e]",
    border: "border-[#f1d3e0]",
  },
  messenger: {
    label: "Messenger",
    short: "FB",
    bg: "bg-[#edf3fc]",
    fg: "text-[#2557a7]",
    border: "border-[#cfdff7]",
  },
  linkedin: {
    label: "LinkedIn",
    short: "IN",
    bg: "bg-[#eef4fa]",
    fg: "text-[#1d4e89]",
    border: "border-[#cfe0f2]",
  },
  email: {
    label: "Email",
    short: "EM",
    bg: "bg-[#f2efe8]",
    fg: "text-[#495952]",
    border: "border-[#ded9cd]",
  },
  voip: {
    label: "VoIP Call",
    short: "VOIP",
    bg: "bg-[#fef6e7]",
    fg: "text-[#9a5510]",
    border: "border-[#f3dec0]",
  },
};

export function ChannelBadge({
  channel,
  compact = false,
}: {
  channel: ChannelType;
  compact?: boolean;
}) {
  const meta = CHANNEL_META[channel] ?? CHANNEL_META.whatsapp;

  const Icon =
    channel === "whatsapp"
      ? MessageCircle
      : channel === "instagram"
      ? Camera
      : channel === "linkedin"
      ? Briefcase
      : channel === "email"
      ? Mail
      : channel === "voip"
      ? PhoneCall
      : MessagesSquare;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.bg} ${meta.fg} ${meta.border}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {!compact && <span>{meta.label}</span>}
    </span>
  );
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

export function getWindowStatus(windowExpiresAt: string | null): {
  state: "none" | "healthy" | "urgent" | "expired";
  label: string;
} {
  if (!windowExpiresAt) {
    return { state: "none", label: "No 24h limit" };
  }
  const diffMs = new Date(windowExpiresAt).getTime() - Date.now();
  if (diffMs <= 0) {
    return { state: "expired", label: "24h window expired · Template required" };
  }
  const totalMins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs < 2) {
    return { state: "urgent", label: `${hrs}h ${mins}m left in 24h window` };
  }
  return { state: "healthy", label: `${hrs}h ${mins}m free reply window` };
}
