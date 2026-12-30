/** The size of deal that earns a tailored presentation: an estimated premium or a commission, in riyals. */
export interface PresentationThresholds {
  premium: number;
  commission: number;
}

export const DEFAULT_THRESHOLDS: PresentationThresholds = { premium: 5_000_000, commission: 100_000 };

/** A lead earns a tailored presentation when either amount reaches its threshold, or an admin allowed it. */
export function presentationEligible(
  lead: { estimatedPremium: number; commission: number | null; presentationAllowed: boolean },
  t: PresentationThresholds,
): boolean {
  return lead.presentationAllowed || lead.estimatedPremium >= t.premium || (lead.commission ?? 0) >= t.commission;
}
