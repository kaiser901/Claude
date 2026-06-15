export type Sentiment = "good" | "bad" | "neutral";

export function sentimentOf(
  deltaPct: number | null,
  higherIsBetter: boolean | null,
): Sentiment {
  if (higherIsBetter === null || deltaPct === null || deltaPct === 0) return "neutral";
  const up = deltaPct > 0;
  return up === higherIsBetter ? "good" : "bad";
}

export const SENTIMENT_STROKE: Record<Sentiment, string> = {
  good: "#059669",
  bad: "#DC2626",
  neutral: "#64748B",
};
