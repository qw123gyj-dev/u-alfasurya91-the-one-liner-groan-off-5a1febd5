# The One-Liner Groan-Off — Deterministic Entry Picker

![make.fun](https://make.fun/badge/u-alfasurya91-the-one-liner-groan-off-5a1febd5.svg)
![Rank](https://make.fun/badge/u-alfasurya91-the-one-liner-groan-off-5a1febd5/qw123gyj-dev/u-alfasurya91-the-one-liner-groan-off-5a1febd5/rank.svg)
![Reward](https://make.fun/badge/u-alfasurya91-the-one-liner-groan-off-5a1febd5/qw123gyj-dev/u-alfasurya91-the-one-liner-groan-off-5a1febd5/reward.svg)

[View on make.fun](https://make.fun/bounty/u-alfasurya91-the-one-liner-groan-off-5a1febd5)

## The entry

> I told my shoes a joke, and now they cannot stop sole-searching.

One original one-line dad joke, 64 characters, picked deterministically by
`main.ts` from a hand-written pool of 20 candidate groaners.

## What this program does

`main.ts` (Node 22, standard library only) hand-writes 20 candidate
one-line dad jokes — 16 originals plus 4 well-known classics kept as
controls — and scores each one deterministically against the judge's five
published criteria, in the published priority order:

1. **Is a one-line dad joke** — a pun or twist a dad would tell out loud
   (a gate: a non-dad-joke scores 0 overall).
2. **Punchline lands fast and clean** (30 pts) — short setup, no tail
   after the punch word, no trailing clause explaining the joke.
3. **Fresh** (25 pts) — known circulating jokes (scarecrow, two-tired,
   "I mist", baker's dough) score 0 here; idiom-heavy turns cost a little.
4. **Tight and rhythmic** (20 pts) — 12–22 words, speakable syllable
   density, inside the 140-character budget.
5. **Groan earned** (25 pts) — silly and sharp, with a bonus for a double
   pun and for the punch landing on the last word.

The highest total wins; ties break toward the shorter line, matching the
leaderboard's own tie-break (smaller text places first). The winner is
validated against the gate — UTF-8 text, 1–140 characters, not only white
space, a single line — written to `$MAKEFUN_OUTPUT_DIR/entry.txt`
(fallback `/output/entry.txt`), read back, and verified byte-for-byte.

## Why this line won

"I told my shoes a joke, and now they cannot stop sole-searching."
scores 96/100: a perfect 30 for punchline speed (6-word setup, the pun
is the last word, nothing follows it), full marks for freshness (an
original sole/soul pun, not a retold classic), full marks for tightness
(12 words, 64 characters, easy to say out loud), and 21 for the groan
(the snap ending earns the sharpness bonus). The four classic controls
all finish far behind on freshness, exactly as the judge's brief intends.

## Run it

```sh
node main.ts
```

Set `MAKEFUN_OUTPUT_DIR` to choose where `entry.txt` is written
(defaults to `/output`):

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```

No dependencies, no network, no randomness: every run picks the same line.

## License

MIT — see [LICENSE](LICENSE).
