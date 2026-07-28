import { saveFeedback } from "@/db/queries";

export async function POST(request: Request) {
  try {
    const payload = await request.json() as { ticketId?: string; rating?: string };
    if (!payload.ticketId || !["accepted", "rejected"].includes(payload.rating || "")) {
      return Response.json({ error: "Valid ticketId and rating are required." }, { status: 400 });
    }
    await saveFeedback(payload.ticketId, payload.rating!);
    return Response.json({ saved: true }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to save feedback" },
      { status: 500 },
    );
  }
}
