---
name: ResQ
description: Visual direction for a clear, food-aware community foodbank operations app.
---

# Design System: ResQ

<!-- SEED: established with the user before implementation; re-run $impeccable document once there's code to capture the actual tokens and components. -->

## Overview

**Creative North Star: “Garden Zones, Ready for Dispatch.”**

ResQ should feel like a capable community foodbank: welcoming because surplus food is being put to use, and dependable because each batch passes an independent quality check before a recipient can claim it. The operating interface takes its visual cue from the broad green fields, food categories, light surfaces, and rounded geometry in the user-provided [Cirquo reference](https://cirquo-nine.vercel.app/), then adapts those cues to the work ResQ actually does. The reference is inspiration for tone and color, not a product or layout to copy.

The selected Garden Zones direction uses clearly named, flat color areas to help distinguish food categories and stock groupings. This is a visual grouping device, never a map: ResQ's current product requirements do not establish a geographic inventory view. Familiar web navigation, tables, filters, charts, forms, and buttons remain the interface's structure. Organic shapes can make category data recognizable; they must not interrupt the QC sequence, claim state, or next action.

The primary audience for the operating surfaces is the Foodbank Admin, who needs to spot QC work, claim decisions, and stock risks quickly. Donatur and Mitra Penerima use the same visual language with role-specific tasks and access. The public home page can borrow more of Cirquo's welcoming food imagery, while dashboards and forms keep a precise, scan-friendly rhythm. Current UI code is a foundation; this file records a directional seed, not a description of fully implemented tokens.

**Key Characteristics:**

- Green-led and food-aware, with calm light surfaces and dark, readable text.
- Organized around real batch, QC, claim, stock, and audit information.
- Friendly in shape, restrained in decoration, and precise in operational states.
- Uses familiar controls and makes the next valid action easy to identify.

## Colors

Use a committed ResQ green across an important shell area or data region, supported by soft mint and near-white work surfaces. Warm yellow can identify food-category accents or selection; deep green provides strong text and structure. The decision card used the following **directional swatches**; treat them as starting examples, then resolve and record canonical tokens when they are applied to the frontend:

- **ResQ Green** (`#16A34A`, provisional): primary actions, selected navigation, and one substantial shell or data area.
- **Soft Mint** (`#E9F8DF`, provisional): quiet grouping surfaces for category summaries and supporting panels.
- **Harvest Yellow** (`#F4D35E`, provisional): a restrained highlight for category distinction or selection, never the only warning signal.
- **Deep Leaf Ink** (`#173B2A`, provisional): high-contrast headings, labels, and important figures.
- **Fresh Neutral** (`#F8FAF7`, provisional): page ground and breathing room around work areas.
- **Semantic states:** use distinct success, information, warning, and error treatments only where their meaning applies. Rejected claims and critical food-safety risks must not be disguised as ordinary yellow category accents.

**The Labeled Color Rule.** Color reinforces a named category or state; every status also has readable text, and charts include labels or a legend.

## Typography

**Display / Body / Label Fonts:** `[to be resolved during implementation]`. Favor a contemporary, highly legible sans serif with clear Indonesian glyphs. Use tabular numerals for stock, portions, quotas, and timestamps; reserve expressive display styling for short public-facing headings, not dense operational tables.

### Hierarchy

- **Display:** `[to be resolved during implementation]`; occasional short public-facing headline.
- **Headline:** sturdy semibold sans; page title and the main statement of a work area.
- **Title:** medium or semibold sans; cards, dialogs, and grouped data sections.
- **Body:** regular sans with comfortable line spacing; instructions, descriptions, and errors.
- **Label:** compact but readable sans; table headers, filters, timestamps, and status text. Do not shrink important food-safety or validation information to decorative microcopy.

## Layout

Use a familiar application shell so people can find navigation and controls before they notice the visual world. On wide screens, keep primary navigation persistent and give the active work area the largest region. On narrow screens, move navigation into a clear compact control and stack work areas in task order.

For the Admin dashboard, lead with the work that needs attention: claims to review, batches awaiting or failing QC, and stock or expiry warnings. Keep filters adjacent to the table or chart they control. Use distinct work areas for batch inventory, claim status, stock by category, warnings, and recent distribution logs. The same filters must remain understandable when the dashboard is narrowed or viewed on a phone.

Keep tables aligned and information-rich without crowding. Preserve the batch name, category, available portions, consumption deadline, and QC state wherever that information drives an action. Let category-zone silhouettes appear inside a chart or summary; they do not determine navigation, form order, or page layout. Use one consistent spacing rhythm, with stronger separation between work areas than between a heading and its content.

## Elevation & Depth

Prefer a mostly flat interface with clear borders and subtle tonal shifts. Use a light surface to group a task and a stronger green field to mark the primary area or action. Reserve stronger elevation for temporary layers such as dialogs and menus. Avoid stacked cards, heavy shadows, or gradients that make a calm foodbank interface look like a promotional marketplace.

## Shapes

Use gently rounded cards and panels in the spirit of the Cirquo reference, with simpler corners on dense tables and controls. The provisional target is a moderate radius (about 8–12px for larger panels); confirm it against real frontend components during implementation. Organic, lobe-like shapes belong only to category visualization or a purposeful food illustration. Buttons, badges, inputs, tables, and dialogs should retain familiar, consistent web shapes.

## Do's and Don'ts

### Do:

- **Do** use ResQ green as a visible part of the interface, not as a tiny accent on an otherwise generic dashboard.
- **Do** adapt the reference's friendly green, light background, food categories, and soft geometry to ResQ's operational tasks.
- **Do** show the six claim statuses with a readable label and, where useful, a supporting icon or shape.
- **Do** keep all four QC results visible and distinguish `LULUS` from `GAGAL` without relying on color alone.
- **Do** surface expiry, critical stock, and pending-QC warnings next to the data and action they affect.
- **Do** use food photography where it helps people recognize a batch or understand the public product; preserve the food's natural color.
- **Do** keep navigation, filters, tables, and actions conventional, keyboard accessible, and responsive.

### Don't:

- **Don't** make category zones look like a geographic map or imply location features the product does not specify.
- **Don't** copy Cirquo's mascot, illustrations, copy, logo, or consumer-marketplace composition into ResQ.
- **Don't** turn the admin dashboard into a generic SaaS template with a blue accent and unrelated KPI cards.
- **Don't** use playful decoration that makes food-safety failures, expiry, or emergency claims feel trivial.
- **Don't** encode a claim state, QC result, or warning with color alone.
- **Don't** use packaging textures, handwriting, or decorative labels where they reduce table legibility or task speed.
- **Don't** treat the existing starter CSS as the final palette or claim these provisional swatches are already implemented.
