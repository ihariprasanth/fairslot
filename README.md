# FairSlot / SlotScript

An offline-first appointment planning playground for student tutoring and community sessions. Built for BUILD 4 ALL on **8 December 2026**. Original project for Hariprasanth T, developed with OpenAI Codex assistance in product design, implementation, tests, documentation and demo preparation. This assistance is disclosed in submissions. No runtime AI model or paid service is used.

## Use it

1. Select **Why matching matters**, then run the schedule. Two fictional requests fit into two slots; first-fit only schedules one.
2. Select **Peer tutoring**. Inspect the waitlist and try **+1 seat per slot**. The source changes, recompiles and recomputes capacity.
3. Replace a referenced slot with an unknown name. Run again: the compiler reports the exact line, disables exports and labels the previous plan out of date.
4. Export CSV, JSON (including the AST) or SlotScript; print the plan.

No accounts, API keys or uploads. Source is saved to this browser's localStorage when available. Use fictional aliases; clearing browser data removes the saved source. The host receives normal HTTP page requests. No scheduling inputs are transmitted to a server by application code.

## Reproduce

Node.js 22 or newer; no runtime or development dependencies:

```sh
npm test
npm run build
npm run preview
```

Open http://127.0.0.1:4192. Static build lives in `dist/`. `src/` is authoritative. Scripts and tests run with built-in Node modules only.

## Language

```text
EVENT "Peer tutoring"
SLOT "14:00" CAPACITY 1
SLOT "14:30" CAPACITY 1
REQUEST "Student A" PREFERS "14:00", "14:30"
REQUEST "Student B" PREFERS "14:00"
```

One statement per line; full-line `#` comments. Keywords are case insensitive; names are case sensitive. Strings use JSON escaping. Limits: 24 slots, 100 requests, 1–20 seats per slot, 24,000 source characters. Invalid references, duplicate identifiers and malformed input produce line-specific errors. No arbitrary code execution, eval, dates, recurring bookings or timezone inference.

The interpreter constructs a residual network: source -> requests -> acceptable slots -> sink. Successive shortest augmenting paths maximize the number of appointments and minimize total zero-based preference rank. A rank cost multiplier greater than the total possible source-order tie cost preserves that objective. Request source order is a deterministic tie preference, not a claim of universal fairness. No demographic or vulnerability attributes exist.

## Verification

Tests cover a first-fit counterexample, reference and identifier errors, capacity constraints, forbidden control characters, duplicate preferences, allowed assignments, deterministic exports and a capacity scenario. An independent exhaustive oracle compares cardinality and preference cost on 40 small graphs. Browser interaction and visual checks are recorded separately; unit tests alone do not establish browser behavior.

## Limits

This is a local planning aid, not a live reservation service. It does not send invitations or verify participant identity. Preference order and capacity are organizer inputs, not objective statements of need. Waitlisted participants require human follow-up. Synthetic examples and algorithm comparisons are not user studies or measured social impact. The same original project may be entered in multiple compatible hackathons with its creation date and assistance disclosed; no event-specific extension is claimed unless actually made.

## License and credits

MIT. HTML/CSS/JavaScript ES modules; system fonts; original SVG icon. No third-party runtime dependencies, datasets, audio or music.
