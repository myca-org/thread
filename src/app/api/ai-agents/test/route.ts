import { NextRequest, NextResponse } from "next/server";
import { generateAIAgentReply } from "@/lib/ai-engine";
import { getDb, parseAgent, parseSettings } from "@/lib/db";

export async function POST(req: NextRequest) {
  const db = getDb();
  const body = (await req.json()) as {
    agentId: string;
    message: string;
  };

  if (!body.agentId || !body.message?.trim()) {
    return NextResponse.json({ error: "agentId and message required" }, { status: 400 });
  }

  const row = db.prepare("SELECT * FROM ai_agents WHERE id = ?").get(body.agentId);
  if (!row) {
    return NextResponse.json({ error: "AI Agent not found" }, { status: 404 });
  }

  const settingsRow = db.prepare("SELECT * FROM workspace_settings WHERE id = 'default'").get();
  const settings = settingsRow ? parseSettings(settingsRow) : null;

  const result = await generateAIAgentReply({
    agent: parseAgent(row),
    contact: null,
    inboundText: body.message.trim(),
    provider: settings?.ai_provider || "built_in",
  });

  return NextResponse.json({ result });
}
