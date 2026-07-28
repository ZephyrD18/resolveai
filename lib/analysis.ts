export type Priority = "P1" | "P2" | "P3";
export type Sentiment = "Frustrated" | "Concerned" | "Neutral";

export type TicketInput = {
  title?: string;
  company?: string;
  description?: string;
};

export type Analysis = {
  priority: Priority;
  category: string;
  confidence: number;
  impact: string;
  sourceId: string;
  sourceTitle: string;
  sentiment: Sentiment;
  steps: string[];
};

export const analysisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    priority: { type: "string", enum: ["P1", "P2", "P3"] },
    category: { type: "string" },
    confidence: { type: "integer", minimum: 0, maximum: 100 },
    impact: { type: "string" },
    sourceId: { type: "string" },
    sourceTitle: { type: "string" },
    sentiment: {
      type: "string",
      enum: ["Frustrated", "Concerned", "Neutral"],
    },
    steps: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: { type: "string" },
    },
  },
  required: [
    "priority",
    "category",
    "confidence",
    "impact",
    "sourceId",
    "sourceTitle",
    "sentiment",
    "steps",
  ],
} as const;

export function deterministicAnalysis(ticket: TicketInput): Analysis {
  const text = `${ticket.title || ""} ${ticket.description || ""}`.toLowerCase();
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
