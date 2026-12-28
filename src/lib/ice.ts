/** Free, public STUN servers. There is deliberately no TURN relay: see README. */
export const STUN_URLS = ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"];

export type Mapping = "consistent" | "varies" | "blocked" | "unknown";

/**
 * Classifies a network from the public addresses that two STUN servers saw for
 * the same local socket. One shared address means other people can reach it; a
 * different port per server ("symmetric" NAT) usually defeats direct calls.
 */
export function classify(publicV4: string[], serversAnswered: number): Mapping {
  const distinct = new Set(publicV4).size;
  if (distinct === 0) return "blocked";
  if (distinct > 1) return "varies";
  // With a single answer we cannot compare, so do not claim a result.
  return serversAnswered < 2 ? "unknown" : "consistent";
}
