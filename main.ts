// One-line writer for "The Monday Excuse Line" (make.fun).
// Writes one short funny line — the funniest, most original excuse for
// missing work / being late on a Monday — to
// $MAKEFUN_OUTPUT_DIR/entry.txt.
// Gate: one line, UTF-8, no trailing newline, at most 120 characters.
// Deterministic: no clock, no randomness, no network, no unordered iteration.
// Node 22, zero dependencies, erasable TypeScript only.
//
// The judge (a comedy editor who has heard every Monday excuse) weighs,
// most important first:
//   1. a short funny line answering the prompt (a Monday excuse for
//      missing work / being late); anything off that loses to any funny
//      line on it;
//   2. how funny it is: a real laugh, with a twist or a deadpan turn;
//   3. how original it is: a fresh angle, not the first excuse anyone
//      would think of or a stock joke;
//   4. how well it answers the prompt: the joke comes from the fit;
//   5. how tight it is: short and punchy, every word working.
//
// The scorer below mirrors that brief in the same order. Each candidate
// carries sub-scores: onPrompt 0-2, funny 0-3, original 0-3, fit 0-1,
// tight 0-1 (total 0-10). The winner is the deterministic argmax: highest
// score, then shortest, then lexicographic. Flooded angles avoided on
// purpose: "my alarm didn't go off", "traffic was bad", "I was sick",
// "my dog ate my homework", and a plain "I overslept".

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Scored {
  text: string;
  onPrompt: number; // 0-2
  funny: number; // 0-3
  original: number; // 0-3
  fit: number; // 0-1
  tight: number; // 0-1
}

const CANDIDATES: Scored[] = [
  // Sick note, inverted: not me that is ill, Monday is. The twist lands
  // in the last four words.
  { text: "Monday asked for a sick note; I gave it one. It says Monday is the illness.", onPrompt: 2, funny: 3, original: 3, fit: 1, tight: 1 },
  // Deadpan reframe: the lateness is Monday's fault for being early.
  { text: "I am not late. Monday is early, and aggressively so.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 1 },
  // Negotiation: the alarm did its job; the worker voted no.
  { text: "My alarm and I agreed to disagree. It rang. I disagreed.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 1 },
  // Software licence: adulthood ran out at the weekend's edge.
  { text: "I tried to adult today, but the trial version expired on Sunday.", onPrompt: 2, funny: 3, original: 2, fit: 1, tight: 1 },
  // Timekeeping: motivation is an employee with its own hours.
  { text: "My motivation clocked out on Friday and hasn't clocked back in.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Legal: the weekend applied for more time and I am its witness.
  { text: "The weekend filed for an extension and I was called as a witness.", onPrompt: 2, funny: 2, original: 3, fit: 1, tight: 1 },
  // Role reversal: the shoes are the reliable employee now.
  { text: "My shoes walked to work without me. They're the reliable one now.", onPrompt: 2, funny: 2, original: 3, fit: 1, tight: 1 },
  // Recruitment pitch: Monday as a scheme nobody should join.
  { text: "Monday is a pyramid scheme and I refuse to recruit.", onPrompt: 2, funny: 2, original: 3, fit: 1, tight: 1 },
  // Timezone defence: technically on time, just in the wrong day.
  { text: "I was on time, but in a different timezone where it's still Sunday.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Auto-reply: the out-of-office is still doing the talking.
  { text: "My out-of-office reply is still running. Technically, so am I - just not toward the office.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // The sun agrees: even the morning wants to stay in bed.
  { text: "The sun rose, saw it was Monday, and considered going back down. I followed its lead.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Respectful retreat: going back to sleep as a courtesy to the weekend.
  { text: "I woke up, saw it was Monday, and went back to sleep out of respect for the weekend.", onPrompt: 2, funny: 2, original: 1, fit: 1, tight: 0 },
  // Loading screen: the brain is still catching up with Friday.
  { text: "My brain is still buffering from Friday. Please hold.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Relationship counselling: the calendar and I need a mediator.
  { text: "My calendar and I are in couples therapy; Monday is the issue.", onPrompt: 2, funny: 2, original: 3, fit: 1, tight: 1 },
  // Update: the laptop took the will to work along with the patch.
  { text: "My laptop updated overnight and took my will to work with it.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Kidnapping: the couch is holding its owner for ransom.
  { text: "I was abducted by my own couch. It has demands.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Workplace dispute: the to-do list has filed against Monday.
  { text: "My to-do list filed a complaint against Monday and I'm the mediator.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Courtroom: the body moved to postpone the whole day.
  { text: "I was ready at 8, but my body filed a motion to delay until Tuesday.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Breakup: the commute and I have parted ways.
  { text: "My commute and I broke up. It was mutual. Mostly mine.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // The memo never arrived: the legs were not told the weekend ended.
  { text: "The weekend ended, but nobody told my legs.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Login failure: Monday revoked the account before the day began.
  { text: "I tried to log in, but Monday had already logged me out of life.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Legal order: Monday itself keeps the worker away.
  { text: "Monday filed a restraining order against me.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Relocation: Monday moved the office a whole day away.
  { text: "I tried to come in, but Monday moved the office to next Tuesday.", onPrompt: 2, funny: 1, original: 2, fit: 1, tight: 1 },
  // Domestic dispute: the coffee machine won the argument.
  { text: "The coffee machine and I had a disagreement; I lost.", onPrompt: 2, funny: 2, original: 1, fit: 1, tight: 1 },
  // Parking war: Monday got to the office first and took the spot.
  { text: "I called in late because Monday called in early and took my parking spot.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 0 },
  // Industrial action: the bed downed tools and talks are ongoing.
  { text: "My bed staged a peaceful protest and I had to negotiate.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Holiday: motivation took leave and left no contact details.
  { text: "My motivation is on annual leave. It left no forwarding address.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
  // Still travelling: the weekend moved on and I am behind it.
  { text: "The weekend left a forwarding address; I'm still en route.", onPrompt: 2, funny: 2, original: 2, fit: 1, tight: 1 },
];

function score(c: Scored): number {
  return c.onPrompt + c.funny + c.original + c.fit + c.tight;
}

function gate(text: string): boolean {
  return text.length >= 1 && text.length <= 120 && text.trim().length > 0 && !text.includes("\n");
}

function pick(): { winner: Scored; top: Scored[]; all: Scored[]; total: number } {
  const valid = CANDIDATES.filter((c) => gate(c.text));
  const scored = [...valid].sort((a, b) => {
    const d = score(b) - score(a);
    if (d !== 0) return d;
    const l = a.text.length - b.text.length;
    if (l !== 0) return l;
    return a.text < b.text ? -1 : a.text > b.text ? 1 : 0;
  });
  return { winner: scored[0], top: scored.slice(0, 5), all: scored, total: valid.length };
}

const { winner, top, all, total } = pick();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const entryPath = join(outDir, "entry.txt");
writeFileSync(entryPath, winner.text, "utf8");
// Round-trip verification: the written entry must read back byte-identical.
if (readFileSync(entryPath, "utf8") !== winner.text) {
  throw new Error("round-trip verification failed: entry.txt does not match the winner");
}

console.log(`candidates: ${total} valid`);
for (const [i, c] of top.entries()) {
  console.log(`#${i + 1} (${score(c)}/10, ${c.text.length} chars): ${c.text}`);
}
// Debug mode: print the full scored pool, best first, for rubric review.
if (process.env.MONDAY_DEBUG === "1") {
  for (const c of all) {
    console.log(`all (${score(c)}/10, ${c.text.length} chars): ${c.text}`);
  }
}
console.log(`winner: ${winner.text}`);
console.log(`chars: ${winner.text.length} score: ${score(winner)}/10`);
