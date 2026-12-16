import type { AIAgent, Contact, LifecycleStage } from "./types";

export interface AIResponseResult {
  reply: string;
  confidence: number;
  shouldEscalate: boolean;
  handoffReason: string | null;
  extractedFields: Record<string, string>;
  suggestedStage?: LifecycleStage;
  suggestBookingCard?: boolean;
}

const ESCALATION_KEYWORDS = [
  "refund",
  "cancel",
  "lawyer",
  "legal",
  "angry",
  "terrible",
  "scam",
  "billed twice",
  "billing dispute",
  "chargeback",
];

function extractSignals(message: string): Record<string, string> {
  const extracted: Record<string, string> = {};
  const lower = message.toLowerCase();

  const volMatch = message.match(/(\d[\d,]*)\s*(contacts|messages|leads|patients|users|chats)/i);
  if (volMatch) {
    extracted.monthly_volume = `${volMatch[1]} ${volMatch[2]}`;
  }

  const budgetMatch = message.match(/\$\s?(\d[\d,]*)/);
  if (budgetMatch) {
    extracted.budget = `$${budgetMatch[1]}`;
  }

  if (/(book|schedule|demo|call|meeting|tour|slot|appointment)/i.test(lower)) {
    extracted.intent = "Wants to schedule a call/demo";
  } else if (/(price|pricing|cost|mac|tier|plan|respond\.io)/i.test(lower)) {
    extracted.intent = "Evaluating flat pricing vs MAC tools";
  } else if (/(pause|freeze|refund|billing)/i.test(lower)) {
    extracted.intent = "Billing & pause policy question";
  }

  return extracted;
}

function deterministicReply(
  agent: AIAgent,
  contact: Contact | null,
  inboundText: string
): AIResponseResult {
  const lower = inboundText.toLowerCase();
  const firstName = contact?.name?.split(" ")[0] || "there";
  const extractedFields = extractSignals(inboundText);

  // Check escalation keywords
  const matchedEscalation = ESCALATION_KEYWORDS.find((kw) => lower.includes(kw));
  if (matchedEscalation) {
    return {
      reply: `Thanks for flagging that, ${firstName}. I've looped in a human specialist right away so we can resolve your "${matchedEscalation}" question cleanly without any runaround.`,
      confidence: 62,
      shouldEscalate: true,
      handoffReason: `Escalation trigger matched ("${matchedEscalation}") · Confidence 62%`,
      extractedFields,
    };
  }

  // Booking / demo intent
  if (/(book|schedule|demo|call|meeting|tour|appointment|thursday|friday|tomorrow)/i.test(lower)) {
    return {
      reply: `I'd love to lock that in for you, ${firstName}. We have 30-min slots open tomorrow at 10:30 AM EST and 2:00 PM EST — I've attached a direct booking card below so you can pick a time right inside this chat.`,
      confidence: 95,
      shouldEscalate: false,
      handoffReason: null,
      extractedFields,
      suggestedStage: "qualified",
      suggestBookingCard: true,
    };
  }

  // Pricing / MAC / Respond.io comparison
  if (/(price|pricing|cost|mac|contact|spike|respond|expensive|tier)/i.test(lower)) {
    return {
      reply: `Great question, ${firstName}. MYCA Thread is a flat $49/mo with unlimited contacts — no surprise Monthly Active Contact (MAC) tier jumps when your WhatsApp DMs spike, and you can pause anytime at $0/mo. Only Meta's direct pass-through template fees apply outside the 24h window. Want to see how much you'd save or book a quick migration walkthrough?`,
      confidence: 94,
      shouldEscalate: false,
      handoffReason: null,
      extractedFields,
      suggestedStage: "qualified",
    };
  }

  // 24h rule / templates
  if (/(24|hour|window|template|meta|whatsapp)/i.test(lower)) {
    return {
      reply: `Meta's 24-hour window gives you free replies for 24 hours after a customer's last WhatsApp or IG message. MYCA Thread shows a live countdown on every chat and automatically switches to your pre-approved utility templates ($0.014/msg) when the window expires so messages never fail silently.`,
      confidence: 93,
      shouldEscalate: false,
      handoffReason: null,
      extractedFields,
    };
  }

  // LinkedIn / channels / integrations
  if (/(linkedin|instagram|email|voip|hubspot|salesforce|sync|crm)/i.test(lower)) {
    return {
      reply: `Yes — WhatsApp, Instagram, Messenger, LinkedIn Messaging, Shared Email, and VoIP call logs all unify into one contact timeline, with native 2-way HubSpot/Salesforce/Google Calendar sync and automatic duplicate merging.`,
      confidence: 91,
      shouldEscalate: false,
      handoffReason: null,
      extractedFields,
    };
  }

  // Knowledge base snippet fallback
  const kbLines = agent.knowledge_base
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const matchingLine = kbLines.find((line) =>
    lower.split(/\s+/).some((word) => word.length > 4 && line.toLowerCase().includes(word))
  );

  if (matchingLine) {
    return {
      reply: `Hi ${firstName}! ${matchingLine} Let me know if you'd like me to book a quick 30-min setup call or connect a team member.`,
      confidence: 86,
      shouldEscalate: false,
      handoffReason: null,
      extractedFields,
    };
  }

  return {
    reply: `Thanks for reaching out, ${firstName}! ${agent.welcome_message}`,
    confidence: 82,
    shouldEscalate: false,
    handoffReason: null,
    extractedFields,
  };
}

export async function generateAIAgentReply(params: {
  agent: AIAgent;
  contact: Contact | null;
  inboundText: string;
  provider?: "built_in" | "openai" | "gemini";
}): Promise<AIResponseResult> {
  const { agent, contact, inboundText, provider = "built_in" } = params;
  const fallback = deterministicReply(agent, contact, inboundText);

  if (provider === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.4,
          messages: [
            {
              role: "system",
              content: `You are ${agent.name} for MYCA Thread CRM. Tone: ${agent.tone}. Knowledge base:\n${agent.knowledge_base}\nKeep reply under 60 words and helpful.`,
            },
            {
              role: "user",
              content: inboundText,
            },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content?.trim();
        if (content) {
          return {
            ...fallback,
            reply: content,
            confidence: fallback.shouldEscalate ? fallback.confidence : 95,
          };
        }
      }
    } catch {
      // Fall back seamlessly to built-in deterministic engine
    }
  }

  return fallback;
}
