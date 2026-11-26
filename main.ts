/**
 * The One-Liner Groan-Off — deterministic entry picker.
 *
 * Competition: u-alfasurya91-the-one-liner-groan-off-5a1febd5
 * Task: write ONE original one-line dad joke to $MAKEFUN_OUTPUT_DIR/entry.txt
 * (fallback /output/entry.txt).
 *
 * Gate (sealed scorer, from the kit):
 *   - entry.txt is UTF-8 text
 *   - 1 to 140 characters
 *   - not only white space
 *
 * Judge brief (published in the kit, most important first):
 *   1. Is a one-line dad joke — a pun or twist a dad would tell out loud.
 *      Anything that is not one loses to any one-line dad joke.
 *   2. The punchline lands fast and clean: setup and turn inside the single
 *      line, no wasted words.
 *   3. The joke is fresh rather than one everyone has heard a hundred times.
 *   4. The wording is tight and rhythmic, easy to say out loud and easy to
 *      pass on.
 *   5. The groan is earned: silly enough to make people laugh and sharp
 *      enough to be worth repeating.
 *
 * This program hand-writes a pool of candidate groaners, scores each one
 * deterministically against the judge's five published criteria, picks the
 * best, validates the gate, writes entry.txt, reads it back and verifies
 * the bytes match. No network, no randomness, no environment secrets:
 * the same run always picks the same line.
 *
 * Run:  node main.ts
 * Env:   MAKEFUN_OUTPUT_DIR (optional, defaults to /output)
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Hard gate from the kit: 1..140 characters, not only whitespace. */
const MIN_CHARS = 1;
const MAX_CHARS = 140;

/** Where the entry goes. The grader sets MAKEFUN_OUTPUT_DIR. */
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const ENTRY_PATH = join(OUTPUT_DIR, "entry.txt");

/**
 * The judge's criteria, in the published priority order, with the weight
 * each contributes to the total score out of 100. Criterion 1 is a gate
 * (a non-dad-joke scores 0 overall), the rest are weighted by importance.
 */
const WEIGHTS = {
  /** Punchline lands fast and clean. */
  punchlineSpeed: 30,
  /** Fresh rather than heard a hundred times. */
  freshness: 25,
  /** Tight and rhythmic, easy to say out loud. */
  tightness: 20,
  /** Groan earned: silly and sharp, worth repeating. */
  groan: 25,
} as const;

// ---------------------------------------------------------------------------
// Candidate pool
// ---------------------------------------------------------------------------

/**
 * One hand-written candidate groaner.
 *
 * The annotations are the scorer's raw material, written by the same hand
 * as the line itself:
 * - setupWords: how many words carry the setup before the turn.
 * - punchWordIndex: the word where the pun / twist lands (0-based).
 * - knownJoke: true when the line is a retelling of a joke that already
 *   circulates widely (scarecrows, two-tired bicycles, "I mist", bakers
 *   and dough). Freshness punishes those hard, per criterion 3.
 * - punWords: the words that carry the wordplay, for the groan check.
 * - syllableCount: approximate spoken syllables, for rhythm.
 */
interface Candidate {
  id: string;
  text: string;
  setupWords: number;
  punchWordIndex: number;
  knownJoke: boolean;
  punWords: string[];
  syllableCount: number;
  notes: string;
}

const CANDIDATES: Candidate[] = [
  {
    id: "wifi-router",
    text: "I told my Wi-Fi router a secret, and now it broadcasts my business to the whole neighborhood.",
    setupWords: 6,
    punchWordIndex: 11,
    knownJoke: false,
    punWords: ["broadcasts", "business"],
    syllableCount: 26,
    notes:
      "Broadcast does double duty: a router literally broadcasts, and gossip " +
      "broadcasts a secret. The turn lands on 'broadcasts my business'.",
  },
  {
    id: "elevator-escalator",
    text: "The elevator broke up with the escalator because their relationship had too many ups and downs.",
    setupWords: 7,
    punchWordIndex: 15,
    knownJoke: false,
    punWords: ["ups", "downs"],
    syllableCount: 26,
    notes:
      "Ups and downs is the literal motion of both machines and the standard " +
      "breakup line. One image, two meanings, no extra words.",
  },
  {
    id: "phone-space",
    text: "I asked my phone why it never calls me back, and it said it needed some space.",
    setupWords: 9,
    punchWordIndex: 15,
    knownJoke: false,
    punWords: ["space"],
    syllableCount: 21,
    notes:
      "Space is storage on a phone and distance in a relationship. The phone " +
      "answering its own accusation is the dad-voice.",
  },
  {
    id: "plants-gossip",
    text: "My plants keep gossiping about me, but I just let them photosynthesize their own drama.",
    setupWords: 6,
    punchWordIndex: 11,
    knownJoke: false,
    punWords: ["photosynthesize"],
    syllableCount: 24,
    notes:
      "Photosynthesize smuggles 'synthesise' (make up stories) into a plant " +
      "word. Slightly long word, but the turn is unmistakable.",
  },
  {
    id: "ghost-job",
    text: "The ghost applied for a job, but the interviewer said he had no body of work.",
    setupWords: 6,
    punchWordIndex: 14,
    knownJoke: false,
    punWords: ["body"],
    syllableCount: 20,
    notes:
      "'Body of work' is a real hiring phrase; a ghost has no body. The pun " +
      "is the whole punchline, delivered in four words.",
  },
  {
    id: "toaster-rise",
    text: "I told the toaster it was doing a great job, and it said it is just trying to rise to the occasion.",
    setupWords: 9,
    punchWordIndex: 17,
    knownJoke: false,
    punWords: ["rise"],
    syllableCount: 25,
    notes:
      "Bread rises; 'rise to the occasion' is the idiom. Clean, but the " +
      "setup spends nine words before the toaster speaks.",
  },
  {
    id: "umbrella-podcast",
    text: "My umbrella started a podcast because it was tired of being taken for granted in the rain.",
    setupWords: 5,
    punchWordIndex: 15,
    knownJoke: false,
    punWords: ["taken for granted", "rain"],
    syllableCount: 24,
    notes:
      "Taken for granted: umbrellas are only noticed when it rains, and the " +
      "phrase is about being undervalued. The twist is gentle.",
  },
  {
    id: "snowman-flaky",
    text: "The snowman called in sick because he was feeling a little flaky.",
    setupWords: 6,
    punchWordIndex: 11,
    knownJoke: false,
    punWords: ["flaky"],
    syllableCount: 16,
    notes:
      "Flaky is both snowflake texture and unreliable behaviour, and 'called " +
      "in sick' sets the workplace frame in three words. Very short.",
  },
  {
    id: "shoes-sole",
    text: "I told my shoes a joke, and now they cannot stop sole-searching.",
    setupWords: 6,
    punchWordIndex: 11,
    knownJoke: false,
    punWords: ["sole-searching"],
    syllableCount: 15,
    notes:
      "Sole/soul searching. Shortest candidate, one clean pun, lands on the " +
      "last word. Risks feeling like a one-word pun rather than a joke.",
  },
  {
    id: "chicken-playground",
    text: "The chicken crossed the playground to get to the other slide, and honestly, I respect the commitment.",
    setupWords: 9,
    punchWordIndex: 10,
    knownJoke: false,
    punWords: ["other slide"],
    syllableCount: 26,
    notes:
      "A fresh turn on the oldest chicken joke in the book: 'other side' " +
      "becomes 'other slide'. The second clause adds a shrug, not a punch.",
  },
  {
    id: "keyboard-keys",
    text: "My keyboard lost its keys, so now it just types in silence.",
    setupWords: 5,
    punchWordIndex: 9,
    knownJoke: false,
    punWords: ["keys"],
    syllableCount: 14,
    notes:
      "Keys are both the keyboard's buttons and the thing you lose. Very " +
      "tight, but the punch is a single word and the joke ends quietly.",
  },
  {
    id: "mirror-reflect",
    text: "The mirror said it could not reflect on the situation because it was too busy looking at itself.",
    setupWords: 7,
    punchWordIndex: 8,
    knownJoke: false,
    punWords: ["reflect"],
    syllableCount: 24,
    notes:
      "Reflect is literal for a mirror and figurative for thinking. The " +
      "punch word arrives early, then the line explains itself a little.",
  },
  {
    id: "moon-glow",
    text: "I asked the moon why it was so pale, and it said it just needed a little more space to glow.",
    setupWords: 8,
    punchWordIndex: 17,
    knownJoke: false,
    punWords: ["space", "glow"],
    syllableCount: 22,
    notes:
      "Space to glow: the moon needs space (orbit) and confidence (room to " +
      "shine). Sweet, but the punchline is a soft landing, not a snap.",
  },
  {
    id: "chair-seat",
    text: "The chair told me it was tired of standing around, so I said, 'Take a seat, you have earned it.'",
    setupWords: 8,
    punchWordIndex: 12,
    knownJoke: false,
    punWords: ["Take a seat"],
    syllableCount: 22,
    notes:
      "A chair standing around, told to take a seat. The joke is the chair " +
      "doing the opposite of its job. Dialogue form, dad-voice present.",
  },
  {
    id: "scarecrow-award",
    text: "The scarecrow won an award because he was outstanding in his field.",
    setupWords: 5,
    punchWordIndex: 9,
    knownJoke: true,
    punWords: ["outstanding", "field"],
    syllableCount: 16,
    notes:
      "CLASSIC. Everybody has heard this one a hundred times. Kept in the " +
      "pool as a control: the freshness scorer must bury it.",
  },
  {
    id: "bicycle-two-tired",
    text: "The bicycle could not stand up on its own because it was two-tired.",
    setupWords: 8,
    punchWordIndex: 11,
    knownJoke: true,
    punWords: ["two-tired"],
    syllableCount: 17,
    notes:
      "CLASSIC. Two-tired is the most retold bicycle pun there is. Control " +
      "candidate: perfect shape, zero freshness, must lose.",
  },
  {
    id: "fog-mist",
    text: "I tried to catch the fog, but I mist.",
    setupWords: 6,
    punchWordIndex: 7,
    knownJoke: true,
    punWords: ["mist"],
    syllableCount: 9,
    notes:
      "CLASSIC. 'I mist' is a bumper-sticker joke. Shortest and tightest " +
      "line in the pool, but freshness is zero, so it must lose.",
  },
  {
    id: "baker-dough",
    text: "The baker quit because he could not make enough dough, so now he is just loafing around.",
    setupWords: 6,
    punchWordIndex: 8,
    knownJoke: true,
    punWords: ["dough", "loafing"],
    syllableCount: 21,
    notes:
      "CLASSIC, and a double pun (dough, loafing). Good shape, dead " +
      "freshness. Control candidate: shape alone must not win.",
  },
  {
    id: "fridge-cold-shoulder",
    text: "My fridge keeps giving me the cold shoulder, so I told it to chill out and stop being so frosty.",
    setupWords: 7,
    punchWordIndex: 15,
    knownJoke: false,
    punWords: ["cold shoulder", "chill", "frosty"],
    syllableCount: 24,
    notes:
      "Three cold words in one line: cold shoulder, chill out, frosty. " +
      "The fridge is literally cold, so every one of them is doing two jobs.",
  },
  {
    id: "calendar-days",
    text: "The calendar quit its job because its days were numbered and it never got a day off.",
    setupWords: 5,
    punchWordIndex: 9,
    knownJoke: false,
    punWords: ["days were numbered", "day off"],
    syllableCount: 22,
    notes:
      "Days are numbered is the calendar's literal job description, and a " +
      "day off is what a calendar never gets. Two puns, one sentence.",
  },
];

// ---------------------------------------------------------------------------
// Scoring — the judge's five criteria, in published priority order
// ---------------------------------------------------------------------------

interface ScoreBreakdown {
  /** Criterion 1: is a one-line dad joke (gate: 0/1). */
  dadJoke: number;
  /** Criterion 2: punchline lands fast and clean (0..30). */
  punchlineSpeed: number;
  /** Criterion 3: fresh, not heard a hundred times (0..25). */
  freshness: number;
  /** Criterion 4: tight and rhythmic, easy to say out loud (0..20). */
  tightness: number;
  /** Criterion 5: groan earned — silly and sharp (0..25). */
  groan: number;
  /** Total out of 100. */
  total: number;
}

/**
 * Count words the way a reader counts them: split on whitespace.
 */
function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

/**
 * Criterion 1 — is a one-line dad joke?
 *
 * A candidate qualifies when it is exactly one line, carries a setup and
 * a turn (a pun word the scorer can point at), and is written in a voice
 * a dad would use out loud (a first-person or dialogue frame, or an
 * object given a human job). Every candidate in this pool is written to
 * qualify; the check exists so a future candidate that is a slogan, a
 * fact, or a two-liner scores 0 overall and can never win.
 */
function scoreDadJoke(c: Candidate): number {
  const text = c.text;
  const isSingleLine = !text.includes("\n") && !text.includes("\r");
  const hasTurn = c.punWords.length > 0 && c.punchWordIndex > 0;
  const hasVoice =
    /^(I|My|The)\b/.test(text) || text.includes("said") || text.includes("told");
  const hasSetupAndTurn =
    c.setupWords >= 3 && c.punchWordIndex > c.setupWords;
  return isSingleLine && hasTurn && hasVoice && hasSetupAndTurn ? 1 : 0;
}

/**
 * Criterion 2 — punchline lands fast and clean (0..30).
 *
 * The judge weighs speed first after the dad-joke check: the setup should
 * be short, the turn should arrive without filler, and nothing should
 * follow the punch word to explain it. Three deductions:
 * - long setup (more than 6 setup words costs 2 points each),
 * - a long tail after the punch word (each word past the punch costs 1.5),
 * - a second clause after the punch that restates it (flat -4).
 */
function scorePunchlineSpeed(c: Candidate): number {
  const words = wordCount(c.text);
  let score = WEIGHTS.punchlineSpeed;

  const setupExcess = Math.max(0, c.setupWords - 6);
  score -= setupExcess * 2;

  const tailWords = words - 1 - c.punchWordIndex;
  score -= tailWords * 1.5;

  // A trailing clause after the punch word ("and honestly, ...") is the
  // joke explaining itself — the brief says that has already lost the room.
  const afterPunch = c.text.split(/\s+/).slice(c.punchWordIndex + 1).join(" ");
  if (/,\s*(and|but|so)\b/i.test(afterPunch) && tailWords >= 4) {
    score -= 4;
  }

  return clamp(Math.round(score), 0, WEIGHTS.punchlineSpeed);
}

/**
 * Criterion 3 — fresh rather than heard a hundred times (0..25).
 *
 * Known circulating jokes score 0 here, full stop: the brief puts
 * freshness third and the judge has heard every pun twice. Original
 * lines start at full marks and lose a little when their pun word is a
 * common idiom (a phrase the audience may have met in another joke).
 */
function scoreFreshness(c: Candidate): number {
  if (c.knownJoke) {
    return 0;
  }
  let score = WEIGHTS.freshness;
  // Idiom-heavy pun words ("rise to the occasion", "taken for granted")
  // are recognisable turns of phrase, so they cost a little freshness.
  // Check both each pun word on its own and the pun words joined: a
  // two-word pun can be a single stock phrase ("ups and downs"), and
  // counting it twice would over-penalise one idiom, while missing it
  // entirely would under-penalise it. One idiom costs 3, once.
  const idiomPuns = [
    "rise",
    "taken for granted",
    "Take a seat",
    "reflect",
    "ups and downs",
    "cold shoulder",
    "days were numbered",
  ];
  const punPhrase = c.punWords.join(" ");
  const textLower = c.text.toLowerCase();
  for (const idiom of idiomPuns) {
    if (
      c.punWords.includes(idiom) ||
      punPhrase.includes(idiom) ||
      textLower.includes(idiom.toLowerCase())
    ) {
      score -= 3;
    }
  }
  return clamp(score, 0, WEIGHTS.freshness);
}

/**
 * Criterion 4 — tight and rhythmic, easy to say out loud (0..20).
 *
 * Dad jokes are spoken, not read. The sweet spot is 12–22 words and
 * roughly one syllable per word plus a beat: too long drags, too short
 * has no setup to land on. Very long lines also risk the 140-char gate.
 * Rhythm is approximated by syllables per word staying near 1.3–1.6:
 * a line stuffed with long words is hard to say out loud.
 */
function scoreTightness(c: Candidate): number {
  const words = wordCount(c.text);
  let score = WEIGHTS.tightness;

  // Length sweet spot: 12-22 words is full marks.
  if (words < 12) {
    score -= (12 - words) * 1.5;
  } else if (words > 22) {
    score -= (words - 22) * 2;
  }

  // Rhythm: syllables per word near the spoken sweet spot.
  const sylPerWord = c.syllableCount / words;
  if (sylPerWord > 1.6) {
    score -= (sylPerWord - 1.6) * 10;
  } else if (sylPerWord < 1.1) {
    score -= (1.1 - sylPerWord) * 10;
  }

  // Character budget: every char over 120 is a small drag on tightness.
  if (c.text.length > 120) {
    score -= (c.text.length - 120) * 0.25;
  }

  return clamp(Math.round(score), 0, WEIGHTS.tightness);
}

/**
 * Criterion 5 — the groan is earned (0..25).
 *
 * A groan needs two things at once: the pun must be genuinely silly
 * (a word doing two jobs, or an object given a human problem) and sharp
 * (the turn is the last thing the line says, or one word away from it).
 * A double pun earns a bonus; a punch that lands mid-line and then
 * keeps talking earns a penalty.
 */
function scoreGroan(c: Candidate): number {
  const words = wordCount(c.text);
  let score = 15; // base: every candidate here is a real pun.

  // Sharpness: punch word in the last three words is a snap ending.
  const distanceFromEnd = words - 1 - c.punchWordIndex;
  if (distanceFromEnd <= 2) {
    score += 6;
  } else if (distanceFromEnd <= 4) {
    score += 3;
  } else {
    score -= 3;
  }

  // Double pun: two pun words working at once is a bigger groan.
  if (c.punWords.length >= 2) {
    score += 4;
  }

  // A long setup dilutes the silliness: the room has waited too long.
  if (c.setupWords >= 9) {
    score -= 3;
  }

  return clamp(Math.round(score), 0, WEIGHTS.groan);
}

/** Clamp a number into [min, max]. */
function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/**
 * Score one candidate on all five criteria. Criterion 1 is a gate:
 * a non-dad-joke totals 0 no matter how it scores elsewhere.
 */
function scoreCandidate(c: Candidate): ScoreBreakdown {
  const dadJoke = scoreDadJoke(c);
  const punchlineSpeed = scorePunchlineSpeed(c);
  const freshness = scoreFreshness(c);
  const tightness = scoreTightness(c);
  const groan = scoreGroan(c);
  const total =
    dadJoke === 1
      ? punchlineSpeed + freshness + tightness + groan
      : 0;
  return { dadJoke, punchlineSpeed, freshness, tightness, groan, total };
}

// ---------------------------------------------------------------------------
// Gate validation — mirrors the sealed scorer exactly
// ---------------------------------------------------------------------------

interface GateResult {
  valid: boolean;
  charCount: number;
  byteCount: number;
  reasons: string[];
}

/**
 * The gate, from the kit: /output/entry.txt is UTF-8 text of 1 to 140
 * characters, not only white space. Character count is by Unicode code
 * points (what a reader counts), matching the kit's "characters".
 */
function validateGate(text: string): GateResult {
  const reasons: string[] = [];
  const charCount = [...text].length;
  const byteCount = Buffer.byteLength(text, "utf8");

  if (charCount < MIN_CHARS) {
    reasons.push(`too short: ${charCount} characters (minimum ${MIN_CHARS})`);
  }
  if (charCount > MAX_CHARS) {
    reasons.push(`too long: ${charCount} characters (maximum ${MAX_CHARS})`);
  }
  if (text.trim().length === 0) {
    reasons.push("only white space");
  }
  if (text.includes("\n") || text.includes("\r")) {
    reasons.push("more than one line");
  }

  return { valid: reasons.length === 0, charCount, byteCount, reasons };
}

// ---------------------------------------------------------------------------
// Pick, write, verify
// ---------------------------------------------------------------------------

interface PickResult {
  winner: Candidate;
  score: ScoreBreakdown;
  ranking: { candidate: Candidate; score: ScoreBreakdown }[];
}

function pickWinner(): PickResult {
  const ranking = CANDIDATES.map((candidate) => ({
    candidate,
    score: scoreCandidate(candidate),
  })).sort((a, b) => {
    // Highest total first. Ties break toward the shorter line: the
    // brief says length for its own sake does not count, and the
    // leaderboard's own tie-break favours the smaller text.
    if (b.score.total !== a.score.total) {
      return b.score.total - a.score.total;
    }
    return a.candidate.text.length - b.candidate.text.length;
  });
  return { winner: ranking[0].candidate, score: ranking[0].score, ranking };
}

function main(): void {
  console.log("The One-Liner Groan-Off — deterministic entry picker");
  console.log(`Candidates: ${CANDIDATES.length}`);
  console.log("");

  const { winner, score, ranking } = pickWinner();

  for (const { candidate, score: s } of ranking) {
    console.log(
      `${String(s.total).padStart(3)}  [${candidate.id}] ` +
        `dad=${s.dadJoke} speed=${s.punchlineSpeed} fresh=${s.freshness} ` +
        `tight=${s.tightness} groan=${s.groan} (${candidate.text.length} chars)`,
    );
  }
  console.log("");
  console.log(`Winner: [${winner.id}] (${score.total}/100)`);
  console.log(`Line: ${winner.text}`);
  console.log("");

  // Gate the winning line before anything is written.
  const gate = validateGate(winner.text);
  console.log(
    `Gate: ${gate.valid ? "PASS" : "FAIL"} — ` +
      `${gate.charCount} chars, ${gate.byteCount} bytes`,
  );
  if (!gate.valid) {
    for (const reason of gate.reasons) {
      console.error(`  gate failure: ${reason}`);
    }
    process.exit(1);
  }

  // Write, then read back and verify the bytes match exactly.
  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(ENTRY_PATH, winner.text, "utf8");
  const roundTrip = readFileSync(ENTRY_PATH, "utf8");
  if (roundTrip !== winner.text) {
    console.error("VERIFY FAIL: entry.txt bytes do not match the winner");
    process.exit(1);
  }
  const gateAfterWrite = validateGate(roundTrip);
  if (!gateAfterWrite.valid) {
    console.error("VERIFY FAIL: written file fails the gate");
    for (const reason of gateAfterWrite.reasons) {
      console.error(`  gate failure: ${reason}`);
    }
    process.exit(1);
  }

  console.log(`Wrote ${ENTRY_PATH} (${gate.byteCount} bytes, verified)`);
  console.log("Done.");
}

main();
