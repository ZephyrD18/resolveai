type TicketInput = {
  title?: string;
  company?: string;
  description?: string;
};

type Analysis = {
  priority: "P1" | "P2" | "P3";
  category: string;
  confidence: number;
  impact: string;
  sourceId: string;
  sourceTitle: string;
  sentiment: "Frustrated" | "Concerned" | "Neutral";
  steps: string[];
};

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    priority: { type: "string", enum: ["P1", "P2", "P3"] },
    category: { type: "string" },
    confidence: { type: "integer", minimum: 0, maximum: 100 },
    impact: { type: "string" },
    sourceId: { type: "string" },
    sourceTitle: { type: "string" },
    sentiment: { type: "string", enum: ["Frustrated", "Concerned", "Neutral"] },
    steps: { type: "array", minItems: 3, maxItems: 6, items: { type: "string" } },
  },
  required: ["priority", "category", "confidence", "impact", "sourceId", "sourceTitle", "sentiment", "steps"],
};

function fallbackAnalysis(ticket: TicketInput): Analysis {
  const text = `${ticket.title || ""} ${ticket.description || ""}`.toLowerCase();
  const identity = /login|sign.?in|sso|mfa|password|auth/.test(text);
  const billing = /bill|invoice|payment|card/.test(text);
  const integration = /api|webhook|integration|429/.test(text);
  const outage = /outage|all users|everyone|production down|security|breach|blocked/.test(text);
  const urgent = outage || /cannot|unable|failed|error|down/.test(text);

  const category = identity ? "Identity & Access" : billing ? "Billing" : integration ? "Integrations" : "General Support";
  const source = identity
    ? ["KB-104", "Reset federated session"]
    : billing
      ? ["KB-218", "Restore billing admin claims"]
      : integration
        ? ["KB-144", "Backoff policy for webhook consumers"]
        : ["KB-001", "Initial incident assessment"];

  return {
    priority: outage ? "P1" : urgent ? "P2" : "P3",
    category,
    confidence: identity || billing || integration ? 92 : 83,
    impact: outage ? "High-impact issue affecting multiple users" : urgent ? "Business workflow is blocked or degraded" : "Limited impact; monitor while investigating",
    sourceId: source[0],
    sourceTitle: source[1],
    sentiment: /frustrat|angry|unacceptable|again/.test(text) ? "Frustrated" : urgent ? "Concerned" : "Neutral",
    steps: identity
      ? ["Confirm the affected identity scope and verify provider health.", "Revoke stale sessions for one pilot user.", "Test a clean sign-in and validate required claims.", "Apply the verified recovery to the remaining affected users."]
      : billing
        ? ["Verify the requester’s billing role and organization membership.", "Refresh account claims and retry in a clean session.", "Confirm invoice access and record the authorization result."]
        : integration
          ? ["Capture the failing response, request ID, and current rate.", "Apply exponential backoff with jitter.", "Replay failed events after the destination recovers.", "Monitor delivery success for 30 minutes."]
          : ["Confirm scope and reproduce the reported symptom.", "Review recent changes and relevant system health.", "Apply the lowest-risk validated remediation.", "Confirm recovery with the requester."],
  };
}

function extractOutputText(payload: Record<string, unknown>) {
  const output = Array.isArray(payload.output) ? payload.output : [];
  for (const item of output as Array<Record<string, unknown>>) {
    const content = Array.isArray(item.content) ? item.content : [];
    for (const part of content as Array<Record<string, unknown>>) {
      if (part.type === "output_text" && typeof part.text === "string") return part.text;
    }
  }
  return null;
}

export async function POST(request: Request) {
  let ticket: TicketInput;
  try {
    ticket = await request.json() as TicketInput;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const title = ticket.title?.trim().slice(0, 200) || "";
  const description = ticket.description?.trim().slice(0, 5000) || "";
  if (!title || !description) {
    return Response.json({ error: "A ticket title and description are required." }, { status: 400 });
  }

  const { env } = await import("cloudflare:workers");
  const runtime = env as unknown as {
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
  };
  if (!runtime.OPENAI_API_KEY) {
    return Response.json({ analysis: fallbackAnalysis(ticket), mode: "demo" });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${runtime.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: runtime.OPENAI_MODEL || "gpt-5.6-luna",
        store: false,
        reasoning: { effort: "low" },
        instructions:
          "You are a conservative IT support triage assistant. Classify only from supplied evidence. Prefer human review when scope is unclear. Return concise, actionable steps. Knowledge IDs must be one of KB-104, KB-218, KB-073, KB-191, KB-108, KB-144, or KB-001.",
        input: `Ticket title: ${title}\nCustomer: ${ticket.company || "Unknown"}\nDescription: ${description}`,
        text: {
          format: {
            type: "json_schema",
            name: "support_ticket_analysis",
            strict: true,
            schema: analysisSchema,
          },
        },
      }),
    });

    if (!response.ok) throw new Error(`OpenAI returned ${response.status}`);
    const payload = await response.json() as Record<string, unknown>;
    const text = extractOutputText(payload);
    if (!text) throw new Error("OpenAI response did not include structured text.");
    return Response.json({ analysis: JSON.parse(text) as Analysis, mode: "openai" });
  } catch {
    return Response.json({
      analysis: fallbackAnalysis(ticket),
      mode: "demo",
      degraded: true,
    });
  }
}
