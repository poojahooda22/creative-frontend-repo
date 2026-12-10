# Design System: Plumb, a fitness app built around one gesture

## 1. Visual Theme & Atmosphere
A dark, quiet, instrument-like fitness app that reads like a precision scale or a light meter:
near-black surfaces, hairline rules, measured tick marks, and one volt accent marking the one
thing you can act on. Density 4 (balanced daily app). Variance 6 (left-aligned, offset layouts,
never centred stacks of text). Motion 6 (spring physics, nothing decorative).
Signature element: the bend slider, a vertical hairline with tick marks that bends around a
round knob, with a soft volt glow inside the bend. It is the only glowing thing in the app.

## 2. Color Palette & Roles
- Carbon (#141414) app background
- Graphite (#1E1E1E) cards and sheets
- Smoke (#2A2A2A) raised controls, selected segments, the knob face
- Hairline (rgba(255,255,255,0.08)) 1px dividers and card borders
- Chalk (#F2F2F0) primary text and big numbers
- Ash (#8A8A86) secondary text, units, labels
- Fog (#5C5C59) ticks, inactive icons, chart grid
- Volt (#D7F94A) the single accent: primary button fill, slider glow, active tab, the latest
  data point, the lit part of the goal ring. At most one volt element per screen besides the glow.
Never: pure black, purple or blue, red or orange for "bad" changes, coloured card backgrounds,
gradients other than the slider glow.

## 3. Typography Rules
- Display and UI: Geist. Big numbers in Geist Light (300) with tabular figures, track -2%.
- Data and labels: Geist Mono for dates, units, chart labels, deltas.
- Scale: 88pt hero numbers, 28pt screen titles (Medium), 17pt body, 13pt labels, 11pt mono.
- Banned: Inter, system default stacks, any serif.

## 4. Component Stylings
- Bend slider: a 1.5px vertical line; ticks every 0.1 kg on its left in Fog, every 1 kg longer
  and lighter, labelled in Geist Mono. A 56px round knob in Smoke with two tiny grey arrows
  (up and down) sits right of the line. The line bends smoothly left around the knob, about
  18px deep and 50px each way; nearby ticks and labels shift with it, and the nearest label
  grows. A soft volt glow fills the bend on the left of the line only.
- Goal ring: a 270-degree arc of fine radial ticks, like a watch bezel. Ticks from the start to
  the current progress are volt, the rest Fog. A small Chalk dot marks the current position.
- Weight curve: one smooth Chalk line (1.5px) over a faint dot grid. The high and low points get
  small ring markers with mono labels. The latest point is a volt dot with a hairline down to
  the date axis. The goal is a dashed hairline labelled "Goal 72".
- Cards: 24px radius, Graphite, 1px Hairline border, no shadows.
- Primary button: Volt fill, Carbon text, full width, 56px tall, fully rounded. One per screen.
- Segmented control: Smoke track, selected segment slightly lighter, Chalk text.
- Tab bar: a floating capsule (Graphite, Hairline border) inset 16px. Three tabs with thin
  1.5px line icons and labels: Home, Train, Progress. The active tab is volt.
- Sheets: 32px top radius, grabber, the screen behind dimmed to 60%.

## 5. Layout Principles
iPhone 15 Pro, 393 x 852. 20px side margins, 8pt spacing grid. Titles and numbers left-aligned.
Pair content asymmetrically (one wide card and one narrow, or a number beside a graphic), never
three equal cards in a row. Generous space; nothing overlaps.

## 6. Motion & Interaction
Springs, critically damped (response 0.4 s). The slider follows the finger and lands on 0.1 kg
with a haptic tick each step. The goal ring fills with a spring when it appears. The weight curve
draws itself left to right in 0.9 s, then the high and low markers pop in.

## 7. Anti-Patterns (Banned)
No emojis (use thin line icons). No Inter. No pure black. No purple or neon glows except the
slider's bend. No three equal cards in a row. No centred title stacks. No generic names. No
round fake numbers. No words like "elevate", "seamless", "unleash".
