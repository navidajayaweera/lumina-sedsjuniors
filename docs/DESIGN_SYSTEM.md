# Lumina '26 — Design System & Sitemap Specification

**Document ID:** `LUM26-DS-003`  
**Version:** 2.1 (Official Celestial Cobalt & Midnight Navy — Purpose-Built Redesign)  
**Product:** Lumina '26 – Astrophotography Competition & Webinar Series (*Astrophotographer of the Year Sri Lanka 2026*)  
**Organization:** SEDS Juniors (Sri Lanka) — `#FUTUREPIONEERS`  
**Reference Documents:** [overview.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/overview.md), [OBJECTIVES_AND_GOALS.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/OBJECTIVES_AND_GOALS.md), [SRS_PRD.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/SRS_PRD.md)

---

## 1. Visual Direction & Brand Principles

**Lumina '26 v2.1** aligns the entire platform directly with the official **LUMINA '26 promotional poster** and canonical **6-tone Midnight Navy -> Electric Celestial Cobalt** color palette (`#001233` through `#0466C8`). It combines the modern, high-contrast strong-gradient component architecture (spotlight cards, top-beam hairline grids, tiered track comparisons, numbered tabbed FAQ) with authentic astrophotography purpose — eliminating generic SaaS mockups, fake code editors, and unrelated illustrations.

### Core Design Pillars
1. **Official Poster-Grounded Palette:** Ground every surface, gradient, and glow strictly in the official 6-tone nocturnal blue scale (`#001233`, `#001845`, `#002855`, `#023E7D`, `#0353A4`, `#0466C8`) paired with crisp lunar moonlight highlights (`#FFFFFF`, `#E0F2FE`, `#93C5FD`). Zero purple/violet color drift.
2. **Preserved Floating Capsule Navbar:** The existing sticky floating Apple-style glass capsule navbar ([Navbar.tsx](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/src/components/layout/Navbar.tsx)) — left `LUMINA '26` + `seds Juniors` lockup, centered 5-link capsule, right `Track` + `Submit` pills — is preserved intact and unified with the cobalt-navy glass tokens.
3. **Purpose-Built Competition UI (Zero SaaS Clutter):** No decorative SaaS browser frames, fake code snippets, toggle gimmicks, or abstract sparkles badges. Every visual module directly serves astrophotographers: real exhibition frames, live 100-point rubric bars, structured RAW/EXIF intake specs, and clear Young vs. Open track comparisons.
4. **Strong Gradients & Top-Beam Depth:** Use bold radial sapphire-cobalt spotlights (`.card-spotlight`), top-down nocturnal aurora sky-washes (`.hero-aurora`), downward top-hairline light beams (`.beam-cell-active`), and a lunar-horizon glow arc above the footer.
5. **Darkroom Photography Fidelity (Non-Negotiable):** Every astrophotography submission in the Darkroom Lightbox and single-entry view sits uncropped (`object-contain`) on deep neutral-obsidian `#020611` with **zero color tints or overlays** across the photograph.

---

## 2. Official Color System & Semantic Tokens

### 2.1 Canonical 6-Tone Project Palette (Reference Swatches)

| Swatch Hex | Token Name | CSS Variable | Role in Lumina '26 |
| :--- | :--- | :--- | :--- |
| **`#001233`** | Midnight Abyss | `--navy-950` | Deep nocturnal canvas base, dark section wells, bottom fade anchor |
| **`#001845`** | Night-Sky Navy | `--navy-900` | Primary matte card bodies, process panels, drawer backgrounds |
| **`#002855`** | Observatory Navy | `--navy-800` | Elevated card gradient stops, nested input wells, hover backdrops |
| **`#023E7D`** | Royal Sapphire | `--cobalt-700` | Mid-stop radial spotlight glows, button depth anchors, timeline beams |
| **`#0353A4`** | Luminous Cobalt | `--cobalt-600` | Primary gradient body, active tab/pill washes, featured card glow |
| **`#0466C8`** | Electric Celestial Blue | `--cobalt-500` | Peak aurora highlight, primary CTA edge, glowing top beams, rubric fills |

### 2.2 Lunar Highlights & Functional Accents

| Token Name | CSS Variable | Value | Usage |
| :--- | :--- | :--- | :--- |
| **Deep Void Base** | `--bg-void` | `#020817` | Outer viewport frame & Darkroom Lightbox neutral-dark matte surround |
| **Lunar Ice Highlight** | `--lunar-100` | `#E0F2FE` | Wordmark top highlight, lunar horizon rim, crisp specular edge |
| **Starlight Sky** | `--lunar-300` | `#93C5FD` | Monospace telemetry values, active step labels, secondary links |
| **WhatsApp Community Green** | `--accent-community` | `#34D399` | Subtle icon & border tint on WhatsApp Community CTAs |
| **Live / Urgency Crimson** | `--accent-crimson` | `#F43F5E` | `"LIVE NOW"` webinar badge, closing-soon urgency dot, prohibited rules |

### 2.3 Text Hierarchy (WCAG AA/AAA Verified on `#001233` / `#001845`)

| Token Name | CSS Variable | Value | Usage |
| :--- | :--- | :--- | :--- |
| **Text Primary** | `--text-primary` | `#F8FAFC` | Headings, focal mixed-contrast phrases, card titles, primary values |
| **Text Editorial Muted** | `--text-editorial` | `#7E98B8` | Mixed-contrast secondary headline words |
| **Text Secondary** | `--text-secondary` | `#9FB5D1` | Descriptions, rule lists, FAQ answers |
| **Text Technical / Label** | `--text-muted` | `#647D9E` | Monospace EXIF keys, `(001)` row indices, micro-timestamps |

### 2.4 Status & Award Metal Tokens

| Semantic State | Text / Icon | Surface Tint | Border | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Approved / Allowed** | `#34D399` | `rgba(16, 185, 129, 0.12)` | `rgba(52, 211, 153, 0.34)` | `Approved`, RAW verified, Permissible matrix |
| **Pending / Warning** | `#FBBF24` | `rgba(245, 158, 11, 0.12)` | `rgba(251, 191, 36, 0.34)` | `Pending Verification`, near-limit quota |
| **Shortlisted / Active** | `#BFDBFE` | `rgba(4, 102, 200, 0.22)` | `rgba(147, 197, 253, 0.45)` | `Shortlisted`, active phase/step, `Upcoming` |
| **Disqualified / Prohibited** | `#FB7185` | `rgba(244, 63, 94, 0.12)` | `rgba(244, 63, 94, 0.36)` | `Disqualified`, validation errors, Prohibited matrix |
| **Champion / Winner (Gold)** | `#FDE047` | `rgba(234, 179, 8, 0.14)` | `rgba(253, 224, 71, 0.40)` | Overall Champion & Category Winner badges |

### 2.5 Canonical Strong-Gradient Recipes

- **Hero Nocturnal Aurora Sky-Wash (`.hero-aurora`):**
  ```css
  background:
    radial-gradient(ellipse 90% 62% at 50% -10%, rgba(4, 102, 200, 0.72) 0%, rgba(3, 83, 164, 0.46) 34%, rgba(2, 62, 125, 0.24) 60%, transparent 84%),
    radial-gradient(ellipse 52% 40% at 18% 8%, rgba(3, 83, 164, 0.40) 0%, transparent 72%),
    radial-gradient(ellipse 52% 40% at 82% 10%, rgba(4, 102, 200, 0.36) 0%, transparent 72%);
  ```
- **Featured Spotlight Card (`.card-spotlight`):**
  ```css
  background:
    radial-gradient(ellipse 110% 78% at 50% 0%, rgba(4, 102, 200, 0.62) 0%, rgba(3, 83, 164, 0.34) 40%, rgba(0, 40, 85, 0.68) 70%, rgba(0, 18, 51, 0.98) 95%),
    #001233;
  border: 1px solid rgba(147, 197, 253, 0.42);
  box-shadow: inset 0 1px 0 rgba(224, 242, 254, 0.42), 0 24px 68px -22px rgba(4, 102, 200, 0.56);
  ```
- **Top-Beam Active Grid Cell (`.beam-cell-active`):**
  ```css
  background:
    radial-gradient(ellipse 84% 62% at 50% 0%, rgba(4, 102, 200, 0.38) 0%, rgba(2, 62, 125, 0.16) 48%, rgba(0, 18, 51, 0.92) 84%),
    #001233;
  ```
- **Primary Electric Cobalt CTA (`.cta-primary`):**
  ```css
  background: linear-gradient(135deg, #1d84ec 0%, #0466c8 45%, #023e7d 100%);
  border: 1px solid rgba(191, 219, 254, 0.48);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 12px 34px -8px rgba(4, 102, 200, 0.68);
  ```
- **Footer Bottom Cobalt Mist:**
  `radial-gradient(ellipse 80% 70% at 50% 112%, rgba(4, 102, 200, 0.52) 0%, rgba(2, 62, 125, 0.26) 46%, transparent 78%)`.

---

## 3. Typography System

- **Display Wordmark:** `Cinzel` (`600`, `700`) — strictly reserved for `"LUMINA '26"` hero wordmark, navbar lockup, and footer watermark.
- **UI & Editorial Headings:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) with tight display tracking (`-0.025em` to `-0.03em`) and mixed-contrast emphasis (pure `#FFFFFF` focal phrases + `#7E98B8` supporting copy).
- **Telemetry & Numbered Indices:** `JetBrains Mono` (`400`, `500`, `600`, `tabular-nums`) for EXIF values, countdown clocks, rubric scores, entry codes, and `(001)` FAQ indices.

---

## 4. Purpose-Built Component Architecture

### 4.1 Preserved Floating Capsule Navbar (`src/components/layout/Navbar.tsx`)
- Kept structurally unchanged: left `LUMINA '26` + `seds Juniors` lockup, centered floating glass capsule (`Home`, `Overview`, `Rules`, `Gallery`, `Team`), right `Track` + `Submit` pills. Harmonized automatically via `.glass-capsule`, `.glass-pill-active`, `.cta-primary`, and `.lumina-wordmark`.

### 4.2 Hero & Verified Exhibition Strip (`HeroAuroraStage.tsx`)
- Full-bleed top cobalt-sapphire aurora sky-wash with subtle starfield pinpoints and faint diagonal meteor streak echoing the official LUMINA '26 poster.
- Top live status kicker pill (`2026 · Submissions Open · Dec 2 – Dec 28`), glowing `LUMINA '26` serif wordmark, crisp subtitle (`Astrophotographer of the Year Sri Lanka 2026`), and dual CTAs (`Submit Photograph` + `Join WhatsApp Community`).
- Clean **4-Frame Exhibition Showcase Strip** directly beneath the hero — zero fake browser chrome or decorative UI widgets — displaying 4 verified Sri Lankan entries clickable straight into the zero-tint Darkroom Lightbox.

### 4.3 4-Card Competition Pillars Row
- Clean, content-first bento cards linking to `/overview`, `/rules`, `/gallery`, and `/team`. Each card pairs a crisp Lucide icon badge, concise metadata tag (`2 Tracks`, `100-Pt Rubric`, `EXIF Verified`, `SEDS Juniors`), title, and 1-line description — with the Exhibition Showcase card highlighted in `.card-spotlight` cobalt gradient.

### 4.4 3-Step Competition Journey (`ProcessSpotlight.tsx`)
- Interactive 3-node spotlight stepper (`01. Capture & Calibrate`, `02. Submit Processed + RAW`, `03. Panel & Public Judging`) glowing in `#0466C8` cobalt over a luminous hairline rail.
- Split-pane competition briefing card: left side displays stage summary and verification checklist; right side displays **real structured competition specifications** (capture dates, accepted RAW extensions & MB caps, 100-point rubric weights, and official key dates) — no pseudo-code blocks.

### 4.5 6-Cell Hairline Top-Beam Grid & 100-Point Rubric Spotlight
- `3x2` hairline architectural grid highlighting the six competition guarantees, with top-center `#0466C8` luminous beam highlights.
- Asymmetric **100-Point Judging Rubric Spotlight** pairing the bold glowing `100 pts` metric on the left with an interactive visual breakdown of all 4 scoring criteria (`30 / 25 / 25 / 20`) and cobalt-to-lunar progress bars on the right.

### 4.6 Numbered Tabbed FAQ (`TabbedFaq.tsx`) & Unified Footer (`Footer.tsx`)
- Monospace-indexed FAQ (`(001)`–`(00N)`) with glowing `#0466C8` active category tabs (`General`, `Rules & RAW`, `Submissions`, `Live Updates`).
- Single cohesive architectural footer resting over a seamless full-width `#0466C8`/`#023E7D` bottom horizon glow: integrated top row (`LUMINA '26` logo + primary CTAs), unified 4-column directory featuring the prominent **"Organized by" SEDS Juniors logo** lockup, and a slim copyright/capture-window bottom bar (no oversized bottom watermark).

---

## 5. Sitemap & Route Blueprint

| Route | Nav Label | Essential Content |
| :--- | :--- | :--- |
| **`/`** | `Home` | 1. Hero Aurora + Dual CTAs + 4-Photo Exhibition Strip<br>2. 4 Competition Pillar Cards<br>3. 3-Step Competition Journey & Specification Panel<br>4. 6-Cell Hairline Top-Beam Guarantees Grid<br>5. 100-Point Rubric Spotlight & Live Breakdown Bars<br>6. Categorized Numbered FAQ & Live Updates |
| **`/overview`** | `Overview` | Track Comparison Cards (Young / Featured Open / Special Awards), 4 Open Categories Grid, Scroll-Linked Timeline, Zoom Webinars & Speakers |
| **`/rules`** | `Rules` | Collapsible Dropdown Sections for Competition Overview, Interactive Two-Pill Competition Tracks Switcher (`Young Competition (Under 18)` / `Open Competition`), Special Awards, General Guidelines, Technical Specifications & Submission Requirements, and Judging Criteria |
| **`/gallery`** & **`/gallery/[id]`** | `Gallery` | Mode Switcher (`All Approved`, `Shortlisted`, `Winners`), Track/Category/Mobile/Search Filters, Exhibition Grid, Zero-Tint Darkroom Lightbox |
| **`/team`** | `Team` | OC Lead Spotlight Cards (`Shalini Vihansa`, `Navida Jayaweera`), WhatsApp Community & Official Email, Social Channels |
| **`/submit`** | *(CTA)* | 4-Step Validation Wizard (Competitor -> Entry/Quota -> Dual Processed+RAW Upload & EXIF -> Ethics & Receipt) |
| **Drawer / `/track`** | *(Utility)* | Competitor Entry Tracker Drawer with live quota bar & pre-deadline withdrawal |
| **`/admin`** | *(Hidden)* | Protected RAW Verification, 100-Pt Judging Marksheets & Updates/Webinars CMS |
