import { listTickets, saveTicket, updateTicketStatus } from "@/db/queries";

const priorities = new Set(["P1", "P2", "P3"]);

export async function GET() {
  try {
    return Response.json({ tickets: await listTickets() });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to load tickets" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const ticket = await request.json() as Record<string, unknown>;
    const required = ["id", "title", "company", "priority", "category", "description"];
    if (required.some((field) => typeof ticket[field] !== "string" || !String(ticket[field]).trim())) {
      return Response.json({ error: "Ticket is missing required fields." }, { status: 400 });
    }
    if (!priorities.has(String(ticket.priority))) {
      return Response.json({ error: "Priority must be P1, P2, or P3." }, { status: 400 });
    }
    const normalized = {
      ...ticket,
      confidence: Math.max(0, Math.min(100, Number(ticket.confidence) || 0)),
      status: typeof ticket.status === "string" ? ticket.status : "Open",
      impact: typeof ticket.impact === "string" ? ticket.impact : "Impact requires verification",
      sourceId: typeof ticket.sourceId === "string" ? ticket.sourceId : "KB-001",
      sourceTitle: typeof ticket.sourceTitle === "string" ? ticket.sourceTitle : "Initial incident assessment",
      sentiment: typeof ticket.sentiment === "string" ? ticket.sentiment : "Neutral",
      steps: Array.isArray(ticket.steps) ? ticket.steps.slice(0, 8) : [],
    };
    await saveTicket(normalized);
    return Response.json({ ticket: { ...normalized, age: "Just now" } }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to save ticket" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const payload = await request.json() as { id?: string; status?: string };
    if (!payload.id || !["Open", "In progress", "Resolved"].includes(payload.status || "")) {
      return Response.json({ error: "Valid ticket id and status are required." }, { status: 400 });
    }
    const updated = await updateTicketStatus(payload.id, payload.status!);
    return Response.json({ updated });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to update ticket" },
      { status: 500 },
    );
  }
}
