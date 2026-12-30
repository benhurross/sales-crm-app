export type PresentationStatus = "generating" | "failed" | "review" | "approved";

export interface PresentationItem {
  id: number;
  leadId: number;
  client: string;
  city: string;
  producerName: string;
  language: "en" | "ar";
  status: PresentationStatus;
  error: string | null;
  improved: boolean;
  inputTokens: number | null;
  outputTokens: number | null;
  requestedBy: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface PresentationList {
  items: PresentationItem[];
  approver: boolean;
  pending: number;
  enabled: boolean;
}
