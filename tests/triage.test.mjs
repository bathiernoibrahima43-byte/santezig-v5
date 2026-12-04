// Tests du moteur de triage JavaScript : `node --test tests/`
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeTriage, estimateWait, byPriority } from "../assets/js/core/triage.js";

const cases = JSON.parse(readFileSync(new URL("./triage-cases.json", import.meta.url), "utf8"));

for (const c of cases) {
  test(`triage : ${c.name}`, () => {
    const r = computeTriage(c.input);
    assert.equal(r.level, c.level);
    assert.deepEqual(r.reasons.map((x) => x.key).sort(), [...c.keys].sort());
    assert.ok(r.score >= 0 && r.score <= 100);
  });
}

test("le score reste dans la plage de son niveau", () => {
  const ranges = { 1: [82, 100], 2: [48, 78], 3: [14, 38] };
  for (const c of cases) {
    const r = computeTriage(c.input);
    const [min, max] = ranges[r.level];
    assert.ok(r.score >= min && r.score <= max, `${c.name}: ${r.score}`);
  }
});

test("ordre de passage : niveau puis heure d'arrivée", () => {
  const list = [
    { id: "a", level: 3, createdAt: 1 },
    { id: "b", level: 1, createdAt: 5 },
    { id: "c", level: 2, createdAt: 2 },
    { id: "d", level: 1, createdAt: 3 },
  ].sort(byPriority);
  assert.deepEqual(list.map((p) => p.id), ["d", "b", "c", "a"]);
});

test("estimation d'attente : urgences immédiates, autres selon la file de la structure", () => {
  const queue = [
    { id: "1", centre: "hrz", status: "waiting", level: 1, createdAt: 10 },
    { id: "2", centre: "hrz", status: "waiting", level: 2, createdAt: 5 },
    { id: "3", centre: "hrz", status: "done", level: 2, createdAt: 1 },
    { id: "4", centre: "kande", status: "waiting", level: 2, createdAt: 1 },
  ];
  assert.equal(estimateWait(queue[0], queue, 12), 0);
  const me = { id: "me", centre: "hrz", status: "waiting", level: 3, createdAt: 20 };
  assert.equal(estimateWait(me, [...queue, me], 12), 2 * 12 + 15);
});
