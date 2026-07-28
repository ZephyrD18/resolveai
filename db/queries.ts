type DatabaseEnv = { DB?: D1Database };

async function database() {
  const { env } = await import("cloudflare:workers");
  const db = (env as unknown as DatabaseEnv).DB;
  if (!db) throw new Error("ResolveAI database binding is unavailable.");
  return db;
}

export async function ensureResolveAISchema() {
  const db = await database();
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      priority TEXT NOT NULL,
      category TEXT NOT NULL,
      confidence INTEGER NOT NULL,
      description TEXT NOT NULL,
      impact TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      source_id TEXT NOT NULL,
      source_title TEXT NOT NULL,
      sentiment TEXT NOT NULL,
      steps TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id TEXT NOT NULL,
      rating TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS tickets_created_idx ON tickets(created_at DESC)"),
    db.prepare("CREATE INDEX IF NOT EXISTS feedback_ticket_idx ON feedback(ticket_id)"),
  ]);
}

export async function listTickets() {
  await ensureResolveAISchema();
  const db = await database();
  const result = await db.prepare(
    `SELECT id, title, company, priority, category, confidence, description,
      impact, status, source_id as sourceId, source_title as sourceTitle,
      sentiment, steps, created_at as createdAt
     FROM tickets ORDER BY created_at DESC LIMIT 50`
  ).all();

  return result.results.map((row) => ({
    ...row,
    age: "Saved",
    steps: JSON.parse(String(row.steps || "[]")),
  }));
}

export async function saveTicket(ticket: Record<string, unknown>) {
  await ensureResolveAISchema();
  const db = await database();
  await db.prepare(
    `INSERT OR REPLACE INTO tickets
      (id, title, company, priority, category, confidence, description, impact,
       status, source_id, source_title, sentiment, steps)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    ticket.id,
    ticket.title,
    ticket.company,
    ticket.priority,
    ticket.category,
    ticket.confidence,
    ticket.description,
    ticket.impact,
    ticket.status,
    ticket.sourceId,
    ticket.sourceTitle,
    ticket.sentiment,
    JSON.stringify(ticket.steps),
  ).run();

  return ticket;
}

export async function saveFeedback(ticketId: string, rating: string) {
  await ensureResolveAISchema();
  const db = await database();
  await db.prepare(
    "INSERT INTO feedback (ticket_id, rating) VALUES (?, ?)"
  ).bind(ticketId, rating).run();
}

export async function updateTicketStatus(ticketId: string, status: string) {
  await ensureResolveAISchema();
  const db = await database();
  const result = await db.prepare(
    "UPDATE tickets SET status = ? WHERE id = ?"
  ).bind(status, ticketId).run();
  return result.meta.changes > 0;
}
