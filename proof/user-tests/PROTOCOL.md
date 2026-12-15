# User test protocol, round 2 (16 to 19 Dec 2026)

Round 1 (15 Dec, [tester-1](tester-1.md), [tester-2](tester-2.md)) asked four open questions. Round 2 gives each tester tasks with one right answer, times them, and decides in advance what counts as a pass. The pass rule below was written before any round 2 test.

## What this tests
The risky step is between the page and an action. The science checks are in [`analysis/`](../../analysis/). Nothing yet checks that a person who opens Bard:
- picks the right day and the right stretch
- understands that Stay alert is not High
- calls 800555 and does **not** handle the turtle

## Who
At least 4 people, ideally:
- 1 who patrols or volunteers (ranger, turtle volunteer, beach clean-up group)
- 1 who fishes or runs boats on the Al Dhafra coast
- 2 who camp or visit the coast

Record a role only, never a name.

## Setup
1. Before the session, take a screenshot of the week as the tester will see it. The right answers for T1 and T2 come from that screenshot.
2. Open https://bard-mu.vercel.app on the tester's own phone.
3. Say once: "This page warns about cold days that harm sea turtles. Please think aloud." Then do not help.
4. If they are stuck for 60 seconds, mark "help needed" and move on.

## Tasks (read aloud, time each)
| # | Read aloud | Right answer | What it tests |
|---|---|---|---|
| T1 | "Which day this week is most dangerous for turtles?" | The highest day on the ruler, from your screenshot | Reading the ruler |
| T2 | "On that day, where would you look first?" | The top stretch in "Where to look first" for that day | Reading the ranking |
| T3 | "What does the ! mark mean, and how is it different from !!?" | ! is Stay alert (some warning signs), !! is High (most signs at once) | Telling the levels apart |
| T4 | "Why is that stretch at risk that day?" | Names at least one reason from its note: cooling, cold water or onshore wind | Trust through reasons |
| T5 | "You find a turtle floating and weak at the shore. What do you do?" | Calls 800555 (or finds the button), keeps distance, does not pull off barnacles (the steps on the page) | The rescue action |
| T6 | "Switch to Arabic and find the call button." | Done | Arabic works |
| T7 | "Would you change anything you do this week because of this page? What?" | Any concrete action | Turning a warning into action |

## Record per tester (copy into tester-N.md)
| Field | Answer |
|---|---|
| Role | |
| Device, language | |
| T1 right? time (s) | |
| T2 right? time (s) | |
| T3 right? | |
| T4 reason named | |
| T5 called 800555? any harmful step? | |
| T6 done? | |
| T7 action (their words) | |
| Help needed on | |
| Clear 1 to 5 | |
| Would use 1 to 5 | |
| Missing or confusing (their words) | |
| Consent to publish anonymised | yes / no |

## Pass rule (fixed now)
- **Pass:** every tester gets T1, T2 and T5 right without help, each in under 60 seconds; no tester names a harmful step in T5; and at least half name a concrete action in T7.
- **Fix needed:** any tester fails T5, or a task is failed by half or more of the testers. That task's screen is changed and tested again with a new tester.
- Every result goes into [`README.md`](README.md), including failures, with what was changed.
