# Case study: Humanity Atlas

**What it is.** A land-use scenario dashboard. It answers one question: how much of Earth's land would it take to house, feed and keep forest for 8.3 billion people? You can change any assumption and see what moves.

Live: https://humanityatlas.vercel.app · Built with Next.js, TypeScript, d3-geo, Vitest and Playwright.

![Landing page](../screenshots/landing.jpg)

## The problem

"Could everyone on Earth fit in one city?" comes up a lot, and the usual answer is a single striking number: yes, about the size of Puerto Rico. That number is true for housing alone, but it quietly drops most of the land people actually use: the rest of the city, cropland, pasture and the forest we choose to keep.

I wanted a tool that keeps those pieces apart, shows where the land really goes, and lets someone test their own assumptions instead of trusting mine.

## Who it's for

Curious readers, students and anyone who's seen the "everyone fits in one city" claim and wants to check it. They don't need a land-use background, but they should be able to see every assumption and change it.

## What I set out to get right

1. **Answer the question first.** The share of Earth's land should be the first thing you see, not something you scroll to.
2. **Show where the land goes.** Homes, the rest of the city, cropland, pasture and forest each get their own line.
3. **Make every number traceable.** Each value comes from an input you can see, or a dated FAO figure with its source.
4. **Show what matters.** People should be able to tell which assumptions move the answer and which barely matter.

## How the model works

I broke the question into the land each use takes, then added them up against Earth's land area.

- **Housing is plain geometry:** homes = population ÷ people per home. Footprint = homes × home size × shared space ÷ floors.
- **The city is a floor, not a sum.** City land is the larger of homes-and-grounds and a per-person allowance for roads, schools, hospitals, work and parks. Adding them would count homes twice.
- **Food and forest are multipliers on today's FAO figures.** For example, cropland = today's cropland × demand ÷ yield. A multiplier of 1 means today.
- **Overlap is counted once.** Tree cover inside cities is subtracted from the forest total.

At baseline (20-floor towers, 3.5 people per home, today's farmland and forest) the answer is **59.4% of Earth's land**:

| Use | Area |
| --- | --- |
| Tower footprint | 8,893 km² |
| City land | 1.25m km² (140× the tower footprint) |
| Cropland + pasture | 46m km² |
| Forest | 41.4m km² |

## What the data shows

- **Homes are almost nothing.** Everyone's towers cover less than 0.01% of Earth's land.
- **Grazing land is the biggest lever.** Moving grazing demand across its range shifts the total by 45m km². That's more than every housing choice combined.
- **Sharing homes doesn't shrink the city.** With today's city allowance, going from 3.5 people per home to 1 quadruples the towers but leaves total land unchanged, because the per-person allowance, not housing, sets city size. The Compare view shows those changes as "no effect".

![Compare view showing household size has no effect on total land](../screenshots/compare.jpg)

## How the product evolved

**v1: a scroll story (Nov 2026).** The first version was a long narrative page with chapters, a scenario lab and a case study at the bottom. It read well once, but you couldn't really *work* with it. The controls were buried, and the page felt cluttered and over-designed.

**v2: a dashboard (Dec 2026).** I rebuilt it as one workspace:
- Assumptions sit on the left and stay put; the results are on the right.
- The Overview reads top to bottom as: how much land, what explains it, what it's made of, what would change it.
- Compare, Map and Method are separate views instead of more scrolling.
- I cut the decorative serif type, the badges and the stickers. Colour is used only for data.

**v3: context before controls.** Opening straight onto 14 sliders was confusing for someone who'd never seen the project. So I added a landing page that:
- explains the question and gives the short answer
- shows an annotated screenshot of the dashboard
- offers five starting questions that each open a preset

New visitors now get a way in instead of a blank slate.

![Dashboard](../screenshots/dashboard.jpg)

## Key design decisions

| Decision | Why |
| --- | --- |
| Lead with one number | The question has one answer per scenario. Everything else explains it. |
| Generated takeaways | The "What explains it" lines are computed from the model, so they stay true when you change inputs. |
| Rank the assumptions | A sweep of each input, end to end, answers "what should I change?" better than 14 equal sliders. |
| Click a lever to adjust it | The ranking chart jumps to that control in the panel. |
| Explain the gap between scenarios | Compare splits a difference into what each changed input adds. "No effect" is shown, not hidden. |
| Neutral deltas | Changes show direction and size without green and red, because using less land isn't automatically better. |
| Show overshoot | If a scenario needs more land than Earth has, the bar runs past the line and says by how much. |
| Label data years | The newest FAO figures come from different years. A single-year 2023 set is one click away. |
| Area-true map | Areas are drawn as spherical caps on an equal-area projection, so the size is right anywhere on the globe. |

## Validation

- **39 unit tests** cover the model, URL state, generated takeaways, saved scenarios and export. They encode the spec's must-pass cases. That surfaced an off-by-one in the spec's own tower count: the table says 33,877,551 towers, but its ceiling rule gives 33,877,552.
- **20 Playwright tests**, run on both desktop and mobile, cover:
  - the landing page flow
  - redirects for old links
  - scenario changes and history
  - the overshoot warning
  - the compare explanation
  - safe fallback for bad URL values
  - a check that no page scrolls sideways
- The land-use colours were checked with a colour-vision validator in both light and dark themes.

## Limits

It's a what-if model, not a forecast. Land is treated as interchangeable. Soil, climate, water, trade, energy land and biodiversity aren't modelled, and the Method view says so.

## What I'd do next

- A sourced diet-to-land model, so pasture isn't just a multiplier.
- A "habitable land" denominator alongside total land area.
- Short guided tours that walk through one question at a time inside the dashboard.
