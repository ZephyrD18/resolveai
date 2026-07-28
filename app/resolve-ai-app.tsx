"use client";

import { useEffect, useMemo, useState } from "react";

type ThemeId = "signal" | "cobalt" | "ink";
type ViewId = "queue" | "knowledge" | "analytics" | "settings";
type Priority = "P1" | "P2" | "P3";

type Ticket = {
  id: string;
  title: string;
  company: string;
  priority: Priority;
  category: string;
  confidence: number;
  description: string;
  impact: string;
  age: string;
  status: "Open" | "In progress" | "Resolved";
  sourceId: string;
  sourceTitle: string;
  sentiment: "Frustrated" | "Concerned" | "Neutral";
  steps: string[];
};

type AnalysisFields = Pick<
  Ticket,
  | "priority"
  | "category"
  | "confidence"
  | "impact"
  | "sourceId"
  | "sourceTitle"
  | "sentiment"
  | "steps"
>;

const DEMO_TICKETS_KEY = "resolveai-demo-tickets";

function deterministicAnalysis(
  ticket: Pick<Ticket, "title" | "description">,
): AnalysisFields {
  const text = `${ticket.title} ${ticket.description}`.toLowerCase();
  const identity = /login|sign.?in|sso|mfa|password|auth/.test(text);
  const billing = /bill|invoice|payment|card/.test(text);
  const integration = /api|webhook|integration|429/.test(text);
  const outage =
    /outage|all users|everyone|production down|security|breach|blocked/.test(
      text,
    );
  const urgent = outage || /cannot|unable|failed|error|down/.test(text);

  const category = identity
    ? "Identity & Access"
    : billing
      ? "Billing"
      : integration
        ? "Integrations"
        : "General Support";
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
    impact: outage
      ? "High-impact issue affecting multiple users"
      : urgent
        ? "Business workflow is blocked or degraded"
        : "Limited impact; monitor while investigating",
    sourceId: source[0],
    sourceTitle: source[1],
    sentiment: /frustrat|angry|unacceptable|again/.test(text)
      ? "Frustrated"
      : urgent
        ? "Concerned"
        : "Neutral",
    steps: identity
      ? [
          "Confirm the affected identity scope and verify provider health.",
          "Revoke stale sessions for one pilot user.",
          "Test a clean sign-in and validate required claims.",
          "Apply the verified recovery to the remaining affected users.",
        ]
      : billing
        ? [
            "Verify the requester’s billing role and organization membership.",
            "Refresh account claims and retry in a clean session.",
            "Confirm invoice access and record the authorization result.",
          ]
        : integration
          ? [
              "Capture the failing response, request ID, and current rate.",
              "Apply exponential backoff with jitter.",
              "Replay failed events after the destination recovers.",
              "Monitor delivery success for 30 minutes.",
            ]
          : [
              "Confirm scope and reproduce the reported symptom.",
              "Review recent changes and relevant system health.",
              "Apply the lowest-risk validated remediation.",
              "Confirm recovery with the requester.",
            ],
  };
}

const seedTickets: Ticket[] = [
  {
    id: "INC-48291",
    title: "SSO login loop after MFA",
    company: "Acme Corp",
    priority: "P1",
    category: "Identity & Access",
    confidence: 94,
    description:
      "After completing MFA, users return to the sign-in screen instead of the dashboard. Reproduced across Chrome and Edge for 38 employees.",
    impact: "Multiple users blocked from production systems",
    age: "5m ago",
    status: "Open",
    sourceId: "KB-104",
    sourceTitle: "Reset federated session",
    sentiment: "Frustrated",
    steps: [
      "Confirm the incident is limited to federated accounts and verify IdP health.",
      "Revoke the affected users’ stale refresh tokens and clear the SSO session.",
      "Ask one pilot user to sign in through a private browser window.",
      "If successful, apply the session reset to the remaining affected cohort.",
    ],
  },
  {
    id: "INC-48290",
    title: "Unable to access billing portal",
    company: "Northwind Traders",
    priority: "P2",
    category: "Billing",
    confidence: 89,
    description:
      "Finance admins receive a 403 when opening invoices. Standard users are not affected.",
    impact: "Quarter-end invoice review delayed",
    age: "18m ago",
    status: "Open",
    sourceId: "KB-218",
    sourceTitle: "Restore billing admin claims",
    sentiment: "Concerned",
    steps: [
      "Verify the requester has the billing_admin organization role.",
      "Refresh the account claims from the identity provider.",
      "Re-authenticate and confirm the invoices endpoint returns 200.",
    ],
  },
  {
    id: "INC-48289",
    title: "Email delivery delayed",
    company: "Globex Corporation",
    priority: "P3",
    category: "Messaging",
    confidence: 87,
    description:
      "Outbound notifications arrive 15–20 minutes late for one regional queue.",
    impact: "Customer notifications delayed, no data loss",
    age: "32m ago",
    status: "In progress",
    sourceId: "KB-073",
    sourceTitle: "Drain a delayed message queue",
    sentiment: "Neutral",
    steps: [
      "Compare queue depth and consumer lag by region.",
      "Scale the delayed region’s consumer group by two workers.",
      "Watch delivery latency until the backlog returns to baseline.",
    ],
  },
  {
    id: "INC-48288",
    title: "Report export failing",
    company: "Initech",
    priority: "P3",
    category: "Reporting",
    confidence: 91,
    description:
      "CSV exports over 10,000 rows stop at 80% and return an unknown error.",
    impact: "One analyst blocked from monthly reporting",
    age: "1h ago",
    status: "Open",
    sourceId: "KB-191",
    sourceTitle: "Run large exports asynchronously",
    sentiment: "Concerned",
    steps: [
      "Confirm row count and export format.",
      "Run the export through the asynchronous jobs endpoint.",
      "Deliver the signed download URL and validate the row count.",
    ],
  },
  {
    id: "INC-48287",
    title: "MFA push not received",
    company: "Soylent Corp",
    priority: "P2",
    category: "Identity & Access",
    confidence: 92,
    description:
      "A user changed phones and no longer receives approval prompts.",
    impact: "Single user unable to authenticate",
    age: "1h ago",
    status: "Open",
    sourceId: "KB-108",
    sourceTitle: "Re-enroll a trusted device",
    sentiment: "Neutral",
    steps: [
      "Verify the user through the approved recovery process.",
      "Remove the former device registration.",
      "Guide the user through a fresh authenticator enrollment.",
    ],
  },
  {
    id: "INC-48286",
    title: "Webhook deliveries returning 429",
    company: "Stark Industries",
    priority: "P2",
    category: "Integrations",
    confidence: 86,
    description:
      "Order events are retrying after the customer endpoint began rate limiting.",
    impact: "Order updates delayed for one integration",
    age: "2h ago",
    status: "In progress",
    sourceId: "KB-144",
    sourceTitle: "Backoff policy for webhook consumers",
    sentiment: "Concerned",
    steps: [
      "Confirm the destination’s published rate limit.",
      "Enable exponential backoff with jitter for the affected subscription.",
      "Replay the dead-letter queue after the endpoint recovers.",
    ],
  },
];

function initialTickets(demoMode: boolean): Ticket[] {
  if (!demoMode || typeof window === "undefined") return seedTickets;

  try {
    const stored = window.localStorage.getItem(DEMO_TICKETS_KEY);
    const saved = stored ? (JSON.parse(stored) as unknown) : null;
    if (!Array.isArray(saved) || !saved.length) return seedTickets;

    const savedTickets = saved as Ticket[];
    return [
      ...savedTickets,
      ...seedTickets.filter(
        (ticket) =>
          !savedTickets.some((savedTicket) => savedTicket.id === ticket.id),
      ),
    ];
  } catch {
    return seedTickets;
  }
}

const knowledgeArticles = [
  { id: "KB-104", title: "Reset federated session", category: "Identity & Access", uses: 184, success: 96, updated: "2 days ago" },
  { id: "KB-218", title: "Restore billing admin claims", category: "Billing", uses: 92, success: 93, updated: "5 days ago" },
  { id: "KB-073", title: "Drain a delayed message queue", category: "Messaging", uses: 147, success: 91, updated: "1 week ago" },
  { id: "KB-191", title: "Run large exports asynchronously", category: "Reporting", uses: 76, success: 89, updated: "3 days ago" },
  { id: "KB-108", title: "Re-enroll a trusted device", category: "Identity & Access", uses: 203, success: 97, updated: "Yesterday" },
  { id: "KB-144", title: "Backoff policy for webhook consumers", category: "Integrations", uses: 119, success: 94, updated: "4 days ago" },
];

const themes: { id: ThemeId; name: string; description: string; colors: string[] }[] = [
  { id: "signal", name: "Signal Console", description: "Graphite, fog, and calm sage intelligence signals.", colors: ["#0d151a", "#f4f6f4", "#35a64b", "#e68013"] },
  { id: "cobalt", name: "Cobalt Command", description: "Deep navy with vivid electric-blue focus states.", colors: ["#07152c", "#0d2145", "#2979ff", "#76a8ff"] },
  { id: "ink", name: "Ink Editorial", description: "Warm paper, strong typography, and coral accents.", colors: ["#221f1a", "#f3ede3", "#d4573e", "#d6a84b"] },
];

const iconPaths: Record<string, React.ReactNode> = {
  queue: <><path d="M4 7h16l-2 11H6L4 7Z"/><path d="M8 7l1.5-3h5L16 7M9 12h6"/></>,
  book: <><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H11v17H7.5A3.5 3.5 0 0 0 4 22V5.5Z"/><path d="M20 5.5A3.5 3.5 0 0 0 16.5 2H13v17h3.5A3.5 3.5 0 0 1 20 22V5.5Z"/></>,
  chart: <><path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7M2 20h20"/></>,
  gear: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-4v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3.1 14H3v-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.5V3h4v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.1v4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></>,
  sparkle: <><path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3Z"/><path d="m18.5 14 .7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3Z"/></>,
  search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  shield: <><path d="M12 3 5 6v5c0 4.6 2.8 8.1 7 10 4.2-1.9 7-5.4 7-10V6l-7-3Z"/><circle cx="12" cy="10" r="2"/><path d="M8.8 16a3.6 3.6 0 0 1 6.4 0"/></>,
  trend: <><path d="m4 17 5-5 3 3 7-8"/><path d="M14 7h5v5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  filter: <><path d="M4 7h10M18 7h2M4 12h2M10 12h10M4 17h7M15 17h5"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="17" r="2"/></>,
  arrow: <path d="m9 18 6-6-6-6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  command: <><path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6Z"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"/><path d="M10 21h4"/></>,
  thumbs: <><path d="M7 10v10H3V10h4ZM7 18h9.5a2 2 0 0 0 1.9-1.4l1.4-5A2 2 0 0 0 17.9 9H14l.7-3.1A2.4 2.4 0 0 0 10.2 4L7 10"/></>,
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {iconPaths[name] || iconPaths.sparkle}
    </svg>
  );
}

function Logo() {
  return (
    <div className="brand" aria-label="ResolveAI">
      <span className="brand-mark"><span /><span /><span /></span>
      <span>Resolve<span>AI</span></span>
    </div>
  );
}

function PriorityBadge({ value }: { value: Priority }) {
  return <span className={`priority priority-${value.toLowerCase()}`}>{value}</span>;
}

export default function ResolveAIApp({
  firstName,
  demoMode = false,
}: {
  firstName: string;
  demoMode?: boolean;
}) {
  const [view, setView] = useState<ViewId>("queue");
  const [theme, setTheme] = useState<ThemeId>("signal");
  const [tickets, setTickets] = useState(() => initialTickets(demoMode));
  const [selectedId, setSelectedId] = useState(seedTickets[0].id);
  const [priorityFilter, setPriorityFilter] = useState("All priorities");
  const [sort, setSort] = useState("Newest");
  const [search, setSearch] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [newTicketOpen, setNewTicketOpen] = useState(false);
  const [articleOpen, setArticleOpen] = useState<(typeof knowledgeArticles)[number] | null>(null);
  const [toast, setToast] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState<"accepted" | "rejected" | null>(null);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("resolveai-theme") as ThemeId | null;
    if (stored && themes.some((item) => item.id === stored)) {
      const frame = window.requestAnimationFrame(() => setTheme(stored));
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("resolveai-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (demoMode) return;

    let active = true;
    fetch("/api/tickets")
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: { tickets?: Ticket[] }) => {
        if (!active || !data.tickets?.length) return;
        setTickets((current) => [
          ...data.tickets!,
          ...current.filter((ticket) => !data.tickets!.some((saved) => saved.id === ticket.id)),
        ]);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [demoMode]);

  useEffect(() => {
    if (!demoMode) return;
    window.localStorage.setItem(DEMO_TICKETS_KEY, JSON.stringify(tickets));
  }, [demoMode, tickets]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const selected = tickets.find((ticket) => ticket.id === selectedId) || tickets[0];
  const filtered = useMemo(() => {
    const normalized = search.toLowerCase();
    const matches = tickets.filter((ticket) => {
      const priorityMatches = priorityFilter === "All priorities" || ticket.priority === priorityFilter;
      const searchMatches = `${ticket.title} ${ticket.company} ${ticket.id}`.toLowerCase().includes(normalized);
      return priorityMatches && searchMatches;
    });
    return sort === "Priority"
      ? [...matches].sort((a, b) => Number(a.priority.slice(1)) - Number(b.priority.slice(1)))
      : matches;
  }, [tickets, priorityFilter, search, sort]);

  const navigate = (next: ViewId) => {
    setView(next);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      if (demoMode) {
        await new Promise<void>((resolve) =>
          window.setTimeout(resolve, 350),
        );
        const analysis = deterministicAnalysis(selected);
        setTickets((current) =>
          current.map((ticket) =>
            ticket.id === selected.id ? { ...ticket, ...analysis } : ticket,
          ),
        );
        setToast("Analysis refreshed in browser demo mode");
        return;
      }

      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selected),
      });
      if (response.ok) {
        const data = await response.json() as { analysis?: Partial<Ticket>; mode?: string };
        if (data.analysis) {
          setTickets((current) => current.map((ticket) =>
            ticket.id === selected.id ? { ...ticket, ...data.analysis } : ticket
          ));
        }
        setToast(data.mode === "openai" ? "Analysis refreshed with OpenAI" : "Analysis refreshed in demo mode");
      }
    } catch {
      setToast("Analysis refreshed from the local playbook");
    } finally {
      setAnalyzing(false);
    }
  };

  const submitFeedback = async (choice: "accepted" | "rejected") => {
    setFeedback(choice);
    setToast(choice === "accepted" ? "Resolution accepted and logged" : "Feedback saved for review");
    if (demoMode) return;
    fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId: selected.id, rating: choice }),
    }).catch(() => undefined);
  };

  const resolveTicket = () => {
    setTickets((current) => current.map((ticket) =>
      ticket.id === selected.id ? { ...ticket, status: "Resolved" } : ticket
    ));
    setReviewOpen(false);
    setToast(`${selected.id} marked resolved`);
    if (demoMode) return;
    fetch("/api/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: selected.id, status: "Resolved" }),
    }).catch(() => undefined);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <Logo />
          <nav aria-label="Main navigation">
            {([
              ["queue", "queue", "Queue"],
              ["knowledge", "book", "Knowledge"],
              ["analytics", "chart", "Analytics"],
            ] as [ViewId, string, string][]).map(([id, icon, label]) => (
              <button key={id} className={`nav-item ${view === id ? "active" : ""}`} onClick={() => navigate(id)}>
                <Icon name={icon} /><span>{label}</span>
                {id === "queue" && <span className="nav-count">{tickets.filter((t) => t.status !== "Resolved").length}</span>}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="system-status"><span className="status-dot" />{demoMode ? "Browser demo · Local data" : "All systems operational"}</div>
          <button className={`nav-item settings-link ${view === "settings" ? "active" : ""}`} onClick={() => navigate("settings")}>
            <Icon name="gear" /><span>Settings</span><Icon name="arrow" size={16} />
          </button>
          <div className="user-chip">
            <div className="avatar">{firstName.slice(0, 2).toUpperCase()}</div>
            <div><strong>{firstName} Driwech</strong><span>Support lead · Demo</span></div>
          </div>
        </div>
      </aside>

      <main id="main-content" className="workspace">
        <header className="mobile-header">
          <Logo />
          <button className="icon-button" onClick={() => setMobileNav((value) => !value)} aria-label="Toggle navigation">
            <span className="hamburger" />
          </button>
        </header>
        <div className="top-actions">
          <button className="command-search" onClick={() => { setSearch(""); navigate("queue"); }}>
            <Icon name="search" size={17} />Search tickets <kbd>⌘ K</kbd>
          </button>
          <button className="icon-button notification-button" aria-label="Notifications"><Icon name="bell" size={19} /><span /></button>
          <button className="primary compact" onClick={() => setNewTicketOpen(true)}><Icon name="plus" size={18} />New ticket</button>
        </div>

        {view === "queue" && (
          <QueueView
            firstName={firstName}
            tickets={tickets}
            selected={selected}
            filtered={filtered}
            search={search}
            setSearch={setSearch}
            priorityFilter={priorityFilter}
            setPriorityFilter={setPriorityFilter}
            sort={sort}
            setSort={setSort}
            onSelect={(id) => { setSelectedId(id); setFeedback(null); }}
            onReview={() => setReviewOpen(true)}
            onArticle={() => setArticleOpen(knowledgeArticles.find((article) => article.id === selected.sourceId) || knowledgeArticles[0])}
            onAnalyze={runAnalysis}
            analyzing={analyzing}
            demoMode={demoMode}
          />
        )}
        {view === "knowledge" && <KnowledgeView search={search} setSearch={setSearch} onOpen={setArticleOpen} />}
        {view === "analytics" && <AnalyticsView />}
        {view === "settings" && <SettingsView theme={theme} setTheme={(id) => { setTheme(id); setToast(`${themes.find((item) => item.id === id)?.name} applied`); }} />}
      </main>

      {reviewOpen && (
        <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && setReviewOpen(false)}>
          <section className="resolution-sheet" role="dialog" aria-modal="true" aria-labelledby="resolution-title">
            <div className="sheet-header">
              <div><span className="eyebrow">AI resolution workspace</span><h2 id="resolution-title">{selected.title}</h2></div>
              <button className="icon-button" onClick={() => setReviewOpen(false)} aria-label="Close resolution"><Icon name="close" /></button>
            </div>
            <div className="ticket-context">
              <PriorityBadge value={selected.priority} />
              <div><span>{selected.company} · {selected.id}</span><strong>{selected.impact}</strong></div>
            </div>
            <div className="evidence-banner">
              <Icon name="sparkle" /><div><strong>{selected.confidence}% confidence</strong><span>Grounded in {selected.sourceId} and 12 similar resolved incidents</span></div>
            </div>
            <div className="steps-block">
              <div className="section-heading"><h3>Recommended steps</h3><span>{selected.steps.length} steps</span></div>
              {selected.steps.map((step, index) => (
                <div className="resolution-step" key={step}><span>{index + 1}</span><p>{step}</p><input type="checkbox" aria-label={`Complete step ${index + 1}`} /></div>
              ))}
            </div>
            <div className="draft-block">
              <span className="eyebrow">Customer update draft</span>
              <p>Hi {selected.company} team — we’ve identified the likely cause and are applying a targeted fix now. We’ll validate access with a pilot user before completing the broader recovery. I’ll update you again within 20 minutes.</p>
              <button className="text-button" onClick={() => setToast("Draft copied to clipboard")}>Copy update</button>
            </div>
            <div className="sheet-footer">
              <div className="feedback">
                <span>Was this useful?</span>
                <button className={feedback === "accepted" ? "selected" : ""} onClick={() => submitFeedback("accepted")} aria-label="Useful"><Icon name="thumbs" size={17} /></button>
                <button className={feedback === "rejected" ? "selected" : ""} onClick={() => submitFeedback("rejected")} aria-label="Not useful"><Icon name="thumbs" size={17} /></button>
              </div>
              <button className="primary" onClick={resolveTicket}><Icon name="check" />Accept & resolve</button>
            </div>
          </section>
        </div>
      )}

      {newTicketOpen && <NewTicketModal demoMode={demoMode} onClose={() => setNewTicketOpen(false)} onCreated={(ticket) => {
        setTickets((current) => [ticket, ...current]);
        setSelectedId(ticket.id);
        setNewTicketOpen(false);
        navigate("queue");
        setToast(`${ticket.id} analyzed and added to queue`);
      }} />}

      {articleOpen && (
        <div className="overlay centered" onMouseDown={(event) => event.target === event.currentTarget && setArticleOpen(null)}>
          <section className="article-modal" role="dialog" aria-modal="true" aria-labelledby="article-title">
            <button className="icon-button modal-close" onClick={() => setArticleOpen(null)} aria-label="Close article"><Icon name="close" /></button>
            <span className="article-id">{articleOpen.id}</span>
            <h2 id="article-title">{articleOpen.title}</h2>
            <p className="article-intro">Validated internal playbook for resolving {articleOpen.category.toLowerCase()} incidents with a documented rollback path.</p>
            <div className="article-callout"><Icon name="shield" /><div><strong>AI grounding source</strong><span>Used in {articleOpen.uses} analyses with a {articleOpen.success}% successful-resolution rate.</span></div></div>
            <h3>Before you begin</h3>
            <p>Confirm the affected scope, capture the current state, and identify a pilot user before applying changes across an organization.</p>
            <h3>Validation</h3>
            <p>Verify the original symptom is resolved, monitor for recurrence, and attach the relevant evidence to the incident audit log.</p>
            <button className="primary full" onClick={() => { setArticleOpen(null); setToast(`${articleOpen.id} opened in knowledge workspace`); }}>Open full article</button>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><Icon name="check" size={18} />{toast}</div>}
    </div>
  );
}

function QueueView(props: {
  firstName: string;
  tickets: Ticket[];
  selected: Ticket;
  filtered: Ticket[];
  search: string;
  setSearch: (value: string) => void;
  priorityFilter: string;
  setPriorityFilter: (value: string) => void;
  sort: string;
  setSort: (value: string) => void;
  onSelect: (id: string) => void;
  onReview: () => void;
  onArticle: () => void;
  onAnalyze: () => void;
  analyzing: boolean;
  demoMode: boolean;
}) {
  const open = props.tickets.filter((ticket) => ticket.status !== "Resolved").length + 17;
  const critical = props.tickets.filter((ticket) => ticket.priority === "P1" && ticket.status !== "Resolved").length + 3;
  return (
    <div className="view-wrap dashboard-view">
      <div className="page-header">
        <div><span className="eyebrow">Monday, July 27</span><h1>Good morning, {props.firstName}</h1><p>Here’s what needs your attention across support operations.</p></div>
        <span className="live-chip"><span />{props.demoMode ? "Interactive demo" : "Live operations"}</span>
      </div>
      <section className="kpi-grid" aria-label="Support metrics">
        <Kpi icon="queue" value={String(open)} label="Open tickets" trend="3 need review" />
        <Kpi icon="clock" value={String(critical)} label="Critical" trend="1 near breach" tone="warning" />
        <Kpi icon="check" value="92%" label="SLA attainment" trend="+4.8% this week" />
        <Kpi icon="trend" value="11m" label="First response" trend="2m faster" />
      </section>
      <div className="operations-grid">
        <section className="queue-card">
          <div className="card-toolbar">
            <div><h2>Ticket queue</h2><span>{props.filtered.length} active incidents</span></div>
            <div className="toolbar-controls">
              <label className="search-field"><Icon name="search" size={17} /><input value={props.search} onChange={(event) => props.setSearch(event.target.value)} placeholder="Search" aria-label="Search tickets" /></label>
              <label className="select-control"><Icon name="filter" size={16} /><select value={props.priorityFilter} onChange={(event) => props.setPriorityFilter(event.target.value)} aria-label="Filter by priority"><option>All priorities</option><option>P1</option><option>P2</option><option>P3</option></select></label>
              <label className="select-control sort-select"><select value={props.sort} onChange={(event) => props.setSort(event.target.value)} aria-label="Sort tickets"><option>Newest</option><option>Priority</option></select></label>
            </div>
          </div>
          <div className="ticket-list" role="listbox" aria-label="Support tickets">
            {props.filtered.map((ticket) => (
              <button
                key={ticket.id}
                className={`ticket-row ${props.selected.id === ticket.id ? "selected" : ""}`}
                onClick={() => props.onSelect(ticket.id)}
                role="option"
                aria-selected={props.selected.id === ticket.id}
              >
                <span className={`urgency-dot urgency-${ticket.priority.toLowerCase()}`} />
                <span className="ticket-main"><strong>{ticket.title}</strong><span>{ticket.company} · {ticket.category}</span></span>
                <span className="ticket-status">{ticket.status}</span>
                <PriorityBadge value={ticket.priority} />
                <span className="ticket-meta"><span>{ticket.age}</span><strong>{ticket.id}</strong></span>
                <Icon name="arrow" size={16} />
              </button>
            ))}
            {props.filtered.length === 0 && <div className="empty-state"><Icon name="search" /><strong>No tickets found</strong><span>Try a different search or priority filter.</span></div>}
          </div>
          <div className="pagination"><span>1–{props.filtered.length} of 23</span><div><button disabled>‹</button><button className="current">1</button><button>2</button><button>3</button><span>…</span><button>5</button><button>›</button></div></div>
        </section>
        <aside className={`ai-panel ${props.analyzing ? "analyzing" : ""}`} aria-live="polite">
          <div className="panel-header"><div><span className="ai-icon"><Icon name="sparkle" /></span><h2>AI triage</h2></div><span className="analyzed-chip">{props.analyzing ? "Analyzing…" : "Analyzed just now"}</span></div>
          <div className="selected-summary"><div><PriorityBadge value={props.selected.priority} /><span>Priority</span></div><p>{props.selected.impact}</p></div>
          <div className="evidence-row"><span className="evidence-icon"><Icon name="shield" size={27} /></span><div><strong>{props.selected.category}</strong><span>Category · {props.selected.sentiment} customer</span></div></div>
          <div className="evidence-row"><span className="evidence-icon"><Icon name="trend" size={27} /></span><div><strong>{props.selected.confidence}% confidence</strong><span>Based on similar resolved incidents</span></div></div>
          <button className="evidence-row citation-row" onClick={props.onArticle}><span className="evidence-icon"><Icon name="book" size={27} /></span><div><strong>{props.selected.sourceId} · {props.selected.sourceTitle}</strong><span>Most relevant knowledge source</span></div><Icon name="arrow" size={16} /></button>
          <div className="analysis-note"><span>Why this priority?</span><p>{props.selected.description}</p></div>
          <button className="primary full review-button" onClick={props.onReview}><Icon name="sparkle" />Review resolution</button>
          <button className="text-button full" onClick={props.onAnalyze} disabled={props.analyzing}>{props.analyzing ? "Analyzing ticket…" : "Run analysis again"}<Icon name="arrow" size={16} /></button>
        </aside>
      </div>
    </div>
  );
}

function Kpi({ icon, value, label, trend, tone = "positive" }: { icon: string; value: string; label: string; trend: string; tone?: string }) {
  return <article className={`kpi-card ${tone}`}><span className="kpi-icon"><Icon name={icon} size={24} /></span><div><strong>{value}</strong><span>{label}</span></div><small>{trend}</small></article>;
}

function KnowledgeView({ search, setSearch, onOpen }: { search: string; setSearch: (value: string) => void; onOpen: (article: (typeof knowledgeArticles)[number]) => void }) {
  const filtered = knowledgeArticles.filter((article) => `${article.id} ${article.title} ${article.category}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="view-wrap">
      <div className="page-header"><div><span className="eyebrow">Verified playbooks</span><h1>Knowledge base</h1><p>Ground every recommendation in proven internal support documentation.</p></div><button className="primary"><Icon name="plus" />New article</button></div>
      <div className="knowledge-search"><Icon name="search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search articles, categories, or IDs…" aria-label="Search knowledge base" /><kbd>⌘ K</kbd></div>
      <section className="knowledge-feature">
        <div><span className="eyebrow">Knowledge health</span><h2>Your AI has strong grounding coverage</h2><p>94% of this week’s recommendations cited a verified playbook. Identity & Access has the highest resolution confidence.</p></div>
        <div className="coverage-ring"><span>94%</span><small>coverage</small></div>
      </section>
      <div className="section-heading"><div><h2>Published articles</h2><span>{filtered.length} results</span></div><button className="secondary"><Icon name="filter" />Filter</button></div>
      <section className="article-grid">
        {filtered.map((article) => (
          <button className="article-card" key={article.id} onClick={() => onOpen(article)}>
            <div className="article-card-top"><span className="article-id">{article.id}</span><Icon name="arrow" /></div>
            <span className="article-category">{article.category}</span><h3>{article.title}</h3>
            <div className="article-stats"><span><strong>{article.success}%</strong> success</span><span><strong>{article.uses}</strong> uses</span></div>
            <div className="article-updated">Updated {article.updated}</div>
          </button>
        ))}
      </section>
    </div>
  );
}

function AnalyticsView() {
  const bars = [58, 71, 64, 82, 76, 91, 88, 96, 84, 93, 89, 97];
  return (
    <div className="view-wrap">
      <div className="page-header"><div><span className="eyebrow">Last 30 days</span><h1>AI performance</h1><p>Measure speed, recommendation quality, and where humans improve the system.</p></div><button className="secondary">Export report</button></div>
      <section className="kpi-grid analytics-kpis">
        <Kpi icon="sparkle" value="1,284" label="Tickets analyzed" trend="+18% vs last month" />
        <Kpi icon="check" value="88.4%" label="Accepted suggestions" trend="+3.2% improvement" />
        <Kpi icon="clock" value="7.8m" label="Time saved / ticket" trend="167 hours total" />
        <Kpi icon="trend" value="$14.82" label="Model cost" trend="$0.012 per analysis" />
      </section>
      <div className="analytics-grid">
        <section className="chart-card span-two">
          <div className="section-heading"><div><h2>Resolution confidence</h2><span>Weekly average</span></div><span className="legend"><i />AI confidence <i />Acceptance</span></div>
          <div className="line-chart">
            <div className="y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span></div>
            <svg viewBox="0 0 700 220" preserveAspectRatio="none" role="img" aria-label="Resolution confidence rose from 78 to 94 percent">
              <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".28"/><stop offset="1" stopColor="var(--accent)" stopOpacity="0"/></linearGradient></defs>
              <path className="grid-line" d="M0 20H700M0 75H700M0 130H700M0 185H700"/>
              <path className="area" d="M0 170 C60 145 75 150 120 138 S190 124 235 130 S305 92 355 104 S430 80 475 84 S550 55 590 62 S655 34 700 42 L700 220 L0 220Z"/>
              <path className="confidence-line" d="M0 170 C60 145 75 150 120 138 S190 124 235 130 S305 92 355 104 S430 80 475 84 S550 55 590 62 S655 34 700 42"/>
              <path className="accept-line" d="M0 190 C60 175 80 180 120 164 S190 148 235 155 S300 127 355 133 S430 105 475 112 S550 87 590 92 S655 68 700 70"/>
            </svg>
            <div className="x-labels"><span>Jul 1</span><span>Jul 8</span><span>Jul 15</span><span>Jul 22</span><span>Today</span></div>
          </div>
        </section>
        <section className="chart-card">
          <div className="section-heading"><div><h2>Human feedback</h2><span>1,136 rated analyses</span></div></div>
          <div className="donut-wrap"><div className="donut"><span>88%</span><small>accepted</small></div><div className="donut-legend"><span><i className="accepted" />Accepted <strong>1,004</strong></span><span><i className="edited" />Edited <strong>96</strong></span><span><i className="rejected" />Rejected <strong>36</strong></span></div></div>
        </section>
        <section className="chart-card span-two">
          <div className="section-heading"><div><h2>Analysis volume</h2><span>Hourly, today</span></div><strong className="chart-total">142</strong></div>
          <div className="bar-chart">{bars.map((height, index) => <div key={index}><span style={{ height: `${height}%` }} /><small>{index % 2 === 0 ? `${index + 8}:00` : ""}</small></div>)}</div>
        </section>
        <section className="chart-card">
          <div className="section-heading"><div><h2>Top categories</h2><span>By volume</span></div></div>
          <div className="category-list">{[["Identity & Access", 34], ["Integrations", 26], ["Billing", 18], ["Messaging", 14]].map(([name, value]) => <div key={name}><span>{name}<strong>{value}%</strong></span><i><b style={{ width: `${value}%` }} /></i></div>)}</div>
        </section>
      </div>
    </div>
  );
}

function SettingsView({ theme, setTheme }: { theme: ThemeId; setTheme: (id: ThemeId) => void }) {
  const [autotriage, setAutotriage] = useState(true);
  const [notifications, setNotifications] = useState(true);
  return (
    <div className="view-wrap settings-view">
      <div className="page-header"><div><span className="eyebrow">Workspace preferences</span><h1>Settings</h1><p>Shape how ResolveAI looks, analyzes, and communicates.</p></div><span className="saved-chip"><Icon name="check" size={16} />Changes save automatically</span></div>
      <section className="settings-section">
        <div className="settings-heading"><div><span>01</span><h2>Appearance</h2></div><p>Choose the visual system that matches how you work. Signal Console is the default.</p></div>
        <div className="theme-grid">
          {themes.map((item) => (
            <button key={item.id} className={`theme-card ${theme === item.id ? "selected" : ""}`} onClick={() => setTheme(item.id)}>
              <div className={`theme-preview theme-preview-${item.id}`}>
                <span className="mini-side" /><div><i /><i /><i /></div>
              </div>
              <div className="theme-info"><span className="radio-dot" /><div><strong>{item.name}</strong><p>{item.description}</p></div>{item.id === "signal" && <small>Default</small>}</div>
              <div className="swatches">{item.colors.map((color) => <i key={color} style={{ background: color }} />)}</div>
            </button>
          ))}
        </div>
      </section>
      <section className="settings-section">
        <div className="settings-heading"><div><span>02</span><h2>AI model</h2></div><p>Production uses structured outputs with a safe demo fallback.</p></div>
        <div className="setting-card">
          <div className="setting-row"><div className="setting-icon"><Icon name="sparkle" /></div><div><strong>GPT-5.6 Luna</strong><p>Fast, cost-conscious triage for high-volume support operations.</p></div><span className="model-chip">Recommended</span></div>
          <div className="setting-divider" />
          <div className="setting-row"><div><strong>Automatic ticket analysis</strong><p>Analyze new tickets as soon as they enter the queue.</p></div><Toggle active={autotriage} onClick={() => setAutotriage(!autotriage)} label="Automatic ticket analysis" /></div>
          <div className="setting-divider" />
          <div className="setting-row"><div><strong>Minimum confidence</strong><p>Route recommendations below this score to manual review.</p></div><label className="range-control"><input type="range" min="50" max="95" defaultValue="75" /><span>75%</span></label></div>
        </div>
      </section>
      <section className="settings-section">
        <div className="settings-heading"><div><span>03</span><h2>Notifications</h2></div><p>Keep the team focused on incidents that need a human decision.</p></div>
        <div className="setting-card">
          <div className="setting-row"><div><strong>Critical ticket alerts</strong><p>Notify me when a new P1 incident is detected.</p></div><Toggle active={notifications} onClick={() => setNotifications(!notifications)} label="Critical ticket alerts" /></div>
          <div className="setting-divider" />
          <div className="setting-row"><div><strong>Weekly AI performance summary</strong><p>Receive acceptance, accuracy, and cost metrics every Monday.</p></div><Toggle active onClick={() => undefined} label="Weekly performance summary" /></div>
        </div>
      </section>
    </div>
  );
}

function Toggle({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return <button className={`toggle ${active ? "active" : ""}`} role="switch" aria-checked={active} aria-label={label} onClick={onClick}><span /></button>;
}

function NewTicketModal({
  demoMode,
  onClose,
  onCreated,
}: {
  demoMode: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}) {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !company.trim() || !description.trim()) return;
    setSubmitting(true);
    const fallback: Ticket = {
      id: `INC-${48300 + Math.floor(Math.random() * 90)}`,
      title: title.trim(), company: company.trim(), description: description.trim(),
      priority: /down|blocked|outage|security/i.test(description) ? "P1" : "P2",
      category: /login|mfa|password|sso/i.test(description) ? "Identity & Access" : "General Support",
      confidence: 84, impact: "Impact requires agent verification", age: "Just now", status: "Open",
      sourceId: "KB-001", sourceTitle: "Initial incident assessment", sentiment: "Concerned",
      steps: ["Confirm scope and reproduce the reported symptom.", "Review recent changes and relevant system health.", "Apply the lowest-risk validated remediation.", "Confirm recovery with the requester."],
    };
    try {
      if (demoMode) {
        await new Promise<void>((resolve) =>
          window.setTimeout(resolve, 350),
        );
        onCreated({ ...fallback, ...deterministicAnalysis(fallback) });
        return;
      }

      const analysisResponse = await fetch("/api/ai/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fallback) });
      const data = analysisResponse.ok ? await analysisResponse.json() as { analysis?: Partial<Ticket> } : {};
      const analyzed = { ...fallback, ...(data.analysis || {}) };
      const saveResponse = await fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(analyzed) });
      const saved = saveResponse.ok ? await saveResponse.json() as { ticket?: Ticket } : {};
      onCreated(saved.ticket || analyzed);
    } catch {
      onCreated(fallback);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="overlay centered">
      <form className="new-ticket-modal" onSubmit={submit}>
        <div className="sheet-header"><div><span className="eyebrow">Create incident</span><h2>New support ticket</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
        <p>ResolveAI will classify urgency, find a grounded playbook, and draft the first response.</p>
        <label><span>Ticket title</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Users cannot sign in after MFA" required /></label>
        <label><span>Customer or organization</span><input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Acme Corp" required /></label>
        <label><span>What’s happening?</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Include affected users, error messages, timing, and business impact…" rows={5} required /></label>
        <div className="modal-ai-note"><Icon name="sparkle" /><span>Sensitive data should be removed before analysis.</span></div>
        <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={submitting}>{submitting ? "Analyzing ticket…" : "Create & analyze"}</button></div>
      </form>
    </div>
  );
}
