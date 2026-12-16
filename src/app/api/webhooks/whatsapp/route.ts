import { NextRequest, NextResponse } from "next/server";

// Meta WhatsApp Cloud API Webhook verification endpoint
export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || "myca-thread-verify";

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ status: "MYCA Thread WhatsApp Webhook ready" });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: Array<{ from?: string; text?: { body?: string } }>;
          contacts?: Array<{ profile?: { name?: string }; wa_id?: string }>;
        };
      }>;
    }>;
  };

  const firstMsg = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  const firstContact = body.entry?.[0]?.changes?.[0]?.value?.contacts?.[0];

  if (!firstMsg?.text?.body) {
    return NextResponse.json({ received: true, processed: false });
  }

  // Forward internally to the unified inbound handler
  const origin = req.nextUrl.origin;
  const res = await fetch(`${origin}/api/simulate/inbound`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      channel: "whatsapp",
      contactName: firstContact?.profile?.name || "WhatsApp User",
      phone: firstMsg.from ? `+${firstMsg.from}` : undefined,
      message: firstMsg.text.body,
    }),
  });

  const data = await res.json();
  return NextResponse.json({ received: true, processed: true, ...data });
}
