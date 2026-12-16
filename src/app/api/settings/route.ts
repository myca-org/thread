import { NextRequest, NextResponse } from "next/server";
import { getDb, parseChannel, parseIntegration, parseSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDb();
  const settingsRow = db.prepare("SELECT * FROM workspace_settings WHERE id = 'default'").get();
  const channels = db.prepare("SELECT * FROM channels").all().map(parseChannel);
  const integrations = db.prepare("SELECT * FROM integrations").all().map(parseIntegration);

  return NextResponse.json({
    settings: settingsRow ? parseSettings(settingsRow) : null,
    channels,
    integrations,
  });
}

export async function PATCH(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    action?: "toggle_pause" | "reconnect_channel" | "toggle_integration" | "update_settings" | "test_webhook";
    channelId?: string;
    integrationId?: string;
    workspace_name?: string;
    ai_provider?: "built_in" | "openai" | "gemini";
    webhook_url?: string;
    account_paused?: boolean;
  };

  const now = new Date().toISOString();

  if (body.action === "toggle_pause") {
    const paused = body.account_paused ? 1 : 0;
    db.prepare("UPDATE workspace_settings SET account_paused = ? WHERE id = 'default'").run(paused);
  } else if (body.action === "reconnect_channel" && body.channelId) {
    db.prepare(
      "UPDATE channels SET status = 'connected', latency_ms = 88, last_sync_at = ?, health_note = 'Diagnostic passed · Webhook verified' WHERE id = ?"
    ).run(now, body.channelId);
  } else if (body.action === "toggle_integration" && body.integrationId) {
    const existing = db
      .prepare("SELECT connected FROM integrations WHERE id = ?")
      .get(body.integrationId) as { connected: number } | undefined;
    if (existing) {
      const next = existing.connected ? 0 : 1;
      db.prepare("UPDATE integrations SET connected = ?, last_synced_at = ? WHERE id = ?").run(
        next,
        next ? now : null,
        body.integrationId
      );
    }
  } else if (body.action === "update_settings") {
    if (body.workspace_name) {
      db.prepare("UPDATE workspace_settings SET workspace_name = ? WHERE id = 'default'").run(
        body.workspace_name
      );
    }
    if (body.ai_provider) {
      db.prepare("UPDATE workspace_settings SET ai_provider = ? WHERE id = 'default'").run(
        body.ai_provider
      );
    }
    if (body.webhook_url) {
      db.prepare("UPDATE workspace_settings SET webhook_url = ? WHERE id = 'default'").run(
        body.webhook_url
      );
      db.prepare(
        "UPDATE integrations SET config_summary = ?, last_synced_at = ? WHERE id = 'int_webhook'"
      ).run(`POST ${body.webhook_url}`, now);
    }
  } else if (body.action === "test_webhook") {
    db.prepare("UPDATE integrations SET last_synced_at = ? WHERE id = 'int_webhook'").run(now);
    return NextResponse.json({
      webhookTest: {
        status: 200,
        latencyMs: 64,
        timestamp: now,
        payload: { event: "thread.ping", workspace: "MYCA Thread HQ" },
      },
    });
  }

  const settingsRow = db.prepare("SELECT * FROM workspace_settings WHERE id = 'default'").get();
  const channels = db.prepare("SELECT * FROM channels").all().map(parseChannel);
  const integrations = db.prepare("SELECT * FROM integrations").all().map(parseIntegration);

  return NextResponse.json({
    settings: settingsRow ? parseSettings(settingsRow) : null,
    channels,
    integrations,
  });
}
