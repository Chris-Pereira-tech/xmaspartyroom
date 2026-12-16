import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSecretSantaDraw, type ExclusionPair } from '../src/lib/santaDraw.ts';

function assertValidDraw(
  memberIds: string[],
  exclusions: ExclusionPair[],
  assignments: ReturnType<typeof buildSecretSantaDraw>
) {
  assert.ok(assignments, 'Expected a valid draw');
  assert.equal(assignments.length, memberIds.length);

  const givers = new Set(assignments.map((a) => a.giver_id));
  const giftees = new Set(assignments.map((a) => a.giftee_id));
  assert.equal(givers.size, memberIds.length, 'Every member must give once');
  assert.equal(giftees.size, memberIds.length, 'Every member must receive once');

  const excludedSet = new Set<string>();
  for (const ex of exclusions) {
    excludedSet.add(`${ex.member_a}->${ex.member_b}`);
    excludedSet.add(`${ex.member_b}->${ex.member_a}`);
  }

  for (const { giver_id, giftee_id } of assignments) {
    assert.notEqual(giver_id, giftee_id, 'No member can draw themselves');
    assert.equal(
      excludedSet.has(`${giver_id}->${giftee_id}`),
      false,
      `Excluded pair matched: ${giver_id} -> ${giftee_id}`
    );
  }
}

test('draw rejects fewer than 3 members', () => {
  assert.equal(buildSecretSantaDraw(['a', 'b'], []), null);
});

test('draw works for 3, 5, and 10 members without exclusions across 50 runs', () => {
  for (const count of [3, 5, 10]) {
    const ids = Array.from({ length: count }, (_, i) => `m-${i}`);
    for (let run = 0; run < 50; run++) {
      const result = buildSecretSantaDraw(ids, []);
      assertValidDraw(ids, [], result);
    }
  }
});

test('draw respects bidirectional exclusions for 4, 5, and 10 members', () => {
  // For 3 members, even 1 bidirectional exclusion (a<->b) makes a valid match impossible
  // because both a and b can only give to c.
  const ids3 = ['a', 'b', 'c'];
  assert.equal(buildSecretSantaDraw(ids3, [{ member_a: 'a', member_b: 'b' }]), null);

  // 4 members with 2 couple exclusions (a<->b, c<->d) has valid cycles
  const ids4 = ['a', 'b', 'c', 'd'];
  const ex4: ExclusionPair[] = [
    { member_a: 'a', member_b: 'b' },
    { member_a: 'c', member_b: 'd' },
  ];
  for (let run = 0; run < 30; run++) {
    assertValidDraw(ids4, ex4, buildSecretSantaDraw(ids4, ex4));
  }

  // 5 members with two couple exclusions
  const ids5 = ['m1', 'm2', 'm3', 'm4', 'm5'];
  const ex5: ExclusionPair[] = [
    { member_a: 'm1', member_b: 'm2' },
    { member_a: 'm3', member_b: 'm4' },
  ];
  for (let run = 0; run < 30; run++) {
    assertValidDraw(ids5, ex5, buildSecretSantaDraw(ids5, ex5));
  }

  // 10 members with 4 couple exclusions
  const ids10 = Array.from({ length: 10 }, (_, i) => `g-${i}`);
  const ex10: ExclusionPair[] = [
    { member_a: 'g-0', member_b: 'g-1' },
    { member_a: 'g-2', member_b: 'g-3' },
    { member_a: 'g-4', member_b: 'g-5' },
    { member_a: 'g-6', member_b: 'g-7' },
  ];
  for (let run = 0; run < 30; run++) {
    assertValidDraw(ids10, ex10, buildSecretSantaDraw(ids10, ex10));
  }
});

test('draw returns null when exclusions make a valid match impossible', () => {
  // In a 3-member group, excluding (a,b) and (a,c) leaves a with no giftee
  const ids = ['a', 'b', 'c'];
  const impossible: ExclusionPair[] = [
    { member_a: 'a', member_b: 'b' },
    { member_a: 'a', member_b: 'c' },
  ];
  assert.equal(buildSecretSantaDraw(ids, impossible), null);
});
