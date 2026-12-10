# Plumb screens for Stitch

Paste `DESIGN.md` into Stitch first (mobile app mode), then these one at a time in the same chat.
The numbers agree across screens: from 81.0 kg on 8 Nov, today's 78.4 kg is 2.6 kg down, 29% of the
way to 72 kg; at 0.5 kg a week that lands around 8 March.

## 1. Home

```
Using the Plumb design system: the Home tab.
- Top row: "Morning, Meera" in Ash and "Tuesday, 8 December" in Chalk on the left; a 36px round
  avatar on the right.
- Goal card (wide): the goal ring on the left at 29% lit; on its right, stacked: "Goal 72 kg",
  "6.4 kg to go" in Chalk, "On pace for 8 Mar" in Ash mono.
- Weigh-in card: left, "Today's weigh-in" and "Not logged yet, yesterday 79.0 kg" in Ash; right,
  a short piece of the bend slider (a few ticks and the knob, no glow) and a small volt "Log"
  button.
- An asymmetric pair: a wide card "Steps 7,482 of 10,000" with a thin progress bar; a narrow
  card "Upper body, 45 min, 6:30 pm".
- Floating tab bar, Home active.
```

## 2. The weigh-in sheet (opens from "Log")

```
Using the Plumb design system: a weigh-in bottom sheet over the dimmed Home screen, nearly full
height, grabber at the top.
- Header: "Today's weigh-in" left (28pt), a 36px Smoke close button right.
- Subline in mono: "Tue 8 Dec, yesterday 79.0 kg". A small kg | lb segmented control on the right.
- The bend slider fills the middle: ticks from 76.6 to 80.2, labels 77, 78, 79, 80, the knob at
  78.4 with the glow. Right of the knob, "78.4" in 88pt Geist Light with a small "kg" in Ash.
- Under it, two Smoke pills in mono: "-0.6 since yesterday" and "6.4 to goal".
- Bottom: the volt button "Save weigh-in".
```

## 3. Progress

```
Using the Plumb design system: the Progress tab.
- Header "Progress" left; a segmented control W, M, 6M, Y on the right with M selected.
- Hero row: a large goal ring (29% lit) taking two-thirds of the width, "-2.6 kg" in its centre
  and "since 8 Nov" in Ash under it. On the right, a narrow column with hairline dividers:
  "Start 81.0", "Now 78.4", "Goal 72.0" in mono.
- Weight curve card for the month: label the high point "High 81.2, 9 Nov" and the low point
  "Low 78.2, 3 Dec"; the latest point is the volt dot; the dashed goal line is at the bottom.
- An asymmetric pair: a wide card "7-day average 78.8 kg" with a tiny bar chart; a narrow card
  "Streak 12 days" with a thin flame line icon.
- Floating tab bar, Progress active.
```

## 4. Goal editor (opens from the goal card)

```
Using the Plumb design system: a goal sheet.
- Header "Your goal" and a close button.
- The bend slider in whole kilograms from 60 to 96, labelled every 6, knob at 72 with "72" in
  88pt Geist Light and "kg".
- "Pace" segmented control: 0.25, 0.5, 0.75 kg a week, with 0.5 selected.
- A line in mono: "Reach 72 kg around 8 Mar, 6.4 kg to go".
- The volt button "Save goal".
```
