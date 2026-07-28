import {
  analysisSchema,
  deterministicAnalysis,
  type Analysis,
  type TicketInput,
} from "../../../../lib/analysis";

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
    return Response.json({
      analysis: deterministicAnalysis(ticket),
      mode: "demo",
    });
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
      analysis: deterministicAnalysis(ticket),
      mode: "demo",
      degraded: true,
    });
  }
}
