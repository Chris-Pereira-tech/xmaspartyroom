export interface ExclusionPair {
  member_a: string;
  member_b: string;
}

export interface SantaAssignmentPair {
  giver_id: string;
  giftee_id: string;
}

function cryptoRandomInt(maxExclusive: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % maxExclusive;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Builds a valid Secret Santa derangement where nobody gets themselves
 * and no excluded pair is matched in either direction.
 * Returns null if the exclusion rules make a valid match impossible.
 */
export function buildSecretSantaDraw(
  memberIds: readonly string[],
  exclusions: readonly ExclusionPair[]
): SantaAssignmentPair[] | null {
  const n = memberIds.length;
  if (n < 3) return null;

  const forbidden = new Map<string, Set<string>>();
  for (const id of memberIds) {
    forbidden.set(id, new Set([id]));
  }
  for (const ex of exclusions) {
    forbidden.get(ex.member_a)?.add(ex.member_b);
    forbidden.get(ex.member_b)?.add(ex.member_a);
  }

  for (const id of memberIds) {
    if ((forbidden.get(id)?.size ?? 0) >= n) {
      return null;
    }
  }

  // Phase A: Uniform random permutation trials (up to 300 attempts)
  for (let attempt = 0; attempt < 300; attempt++) {
    const giftees = shuffleArray(memberIds);
    let valid = true;
    for (let i = 0; i < n; i++) {
      if (forbidden.get(memberIds[i])?.has(giftees[i])) {
        valid = false;
        break;
      }
    }
    if (valid) {
      return memberIds.map((giver, i) => ({
        giver_id: giver,
        giftee_id: giftees[i],
      }));
    }
  }

  // Phase B: Randomized MRV backtracking for tightly constrained exclusions
  const givers = shuffleArray(memberIds);
  const usedGiftees = new Set<string>();
  const assigned = new Map<string, string>();
  let steps = 0;
  const MAX_STEPS = 10000;

  function backtrack(): boolean {
    if (assigned.size === n) return true;
    if (++steps > MAX_STEPS) return false;

    // Pick unassigned giver with fewest valid remaining giftees (MRV)
    let bestGiver: string | null = null;
    let bestCandidates: string[] = [];

    for (const giver of givers) {
      if (assigned.has(giver)) continue;
      const blocked = forbidden.get(giver)!;
      const candidates: string[] = [];
      for (const candidate of memberIds) {
        if (!usedGiftees.has(candidate) && !blocked.has(candidate)) {
          candidates.push(candidate);
        }
      }
      if (candidates.length === 0) return false;
      if (bestGiver === null || candidates.length < bestCandidates.length) {
        bestGiver = giver;
        bestCandidates = candidates;
        if (candidates.length === 1) break;
      }
    }

    if (!bestGiver) return false;

    for (const giftee of shuffleArray(bestCandidates)) {
      assigned.set(bestGiver, giftee);
      usedGiftees.add(giftee);
      if (backtrack()) return true;
      usedGiftees.delete(giftee);
      assigned.delete(bestGiver);
    }

    return false;
  }

  if (!backtrack()) return null;

  return memberIds.map((giver_id) => ({
    giver_id,
    giftee_id: assigned.get(giver_id)!,
  }));
}
