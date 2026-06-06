# Design Prompt — Black & Grey HR Website (paste into Claude Design)

You are designing a premium, conversion-focused recruitment website for **Black & Grey HR**, a founder-led talent-acquisition and executive-search consultancy based in Dubai, UAE, serving the GCC (UAE, KSA, Oman, Bahrain, Qatar, Kuwait). Build the homepage and two journey pages (Employers, Candidates), plus a ProCareer e-commerce/checkout flow. The site must read as a high-trust boutique advisory — closer to a private wealth or strategy-consulting brand than a job board — and must function as a lead-generation and revenue engine.

Design mobile-first and desktop-refined. Prize clarity, restraint, and trust. Avoid generic "AI startup" aesthetics (no purple gradients, no glassmorphism, no stock handshakes).

---

## 1. Brand foundation (the soul of the design)

**Brand line (use verbatim as the hero):**
> ## Black to Grey. That's the craft.
> #### Fast. Precise. Confidential. Human.

**Core idea:** Recruitment isn't black and white. People are full of variables and aspirations; the real work happens in the *grey* — the nuanced judgment between a CV and a human. Black & Grey HR is "wise through reflection and experience" (their phrase: *Recruitment SAGE*). The brand is **humanized yet progressive**: warm, named, senior people backed by modern, data-informed process.

**The four pillars (thread these through the whole site as a proof framework):**
- **Fast** — speed of process, response SLA, short time-to-hire.
- **Precise** — right-fit screening, DISC, "only the candidates who fit, not a flood of CVs."
- **Confidential** — discreet executive search; trusted with sensitive senior mandates.
- **Human** — named consultants who stay with you start to finish.

**Differentiator to dramatize:** You get a *named partner*, not a portal. Lead with real consultants (Nevin Lewis — Principal Consultant — and team). Big agencies and job boards cannot replicate this.

**Voice:** Confident, calm, human, precise. Editorial, not salesy. Short declarative headlines; warm specific subheads. No exclamation-mark hype.

---

## 2. Visual identity system (sampled from the real brand assets — use these exact values)

### Color palette
Monochrome by name and identity, with a single antique-gold accent. Built on a ~60/30/10 ratio: dark + bone dominate, grey + white structure, amber signals.

| Token | Hex | Psychology / role |
|---|---|---|
| Brand Black | `#141414` | Authority, premium, confidentiality. Dominant dark field. (Matches logo + banner.) |
| Carbon | `#0F0F0F` | Deepest black, for vignette/depth. |
| Charcoal | `#1B1B1B` | Raised dark surfaces / cards on dark. |
| Graphite | `#2A2A2A` | Dark dividers, subtle borders on dark. |
| Slate | `#45454A` | Secondary text on light. The "grey areas" metaphor. |
| Ash | `#8B8B90` | Captions, muted labels. |
| Mist | `#E6E6E6` | Hairlines, light borders. |
| Bone (warm white) | `#F5F3EF` | Default light background — warmth = the "Human" pillar. |
| White | `#FFFFFF` | Cards, text on dark. |
| **Amber (signal)** | **`#D7AA5A`** | Antique gold = prestige, value, aspiration/achievement. The single highest-chroma element on screen. |
| Amber deep | `#C2954A` | CTA hover / active only. |

**Strict color rules (this is the conversion engine):**
- Amber is reserved for exactly two things: (1) the brand's headline accent words, and (2) the primary CTA. Nothing else — no amber icons, no amber borders, no amber decoration beyond the one signature circle motif. Its pulling-power depends entirely on its rarity (isolation effect).
- Dark sections: Brand Black / Charcoal background, white + bone text. Light sections: Bone background, ink text, white cards. Alternate dark and light bands down each page for rhythm and a "premium" cadence.
- WCAG AA contrast throughout.

### Signature visual devices (from the brand banner — reuse across the site)
- **Dot/bokeh texture:** scattered soft circles in near-black tones (e.g. `#1B1B1B` on `#141414`), varying sizes, low contrast — a quiet background texture on dark bands.
- **Amber arc:** a large partial circle in `#D7AA5A` placed behind cut-out figures or key stats — the brand's hero motif.
- **Duotone photography:** people in high-contrast greyscale, sitting on dark bands, often overlapping the amber arc. Real, candid, GCC-relevant professionals — never cheesy stock.

### Typography
Pair a contemporary **serif** for headlines (editorial warmth, trust — the "wise/grey" feel) with a clean **grotesk sans** for body/UI (progressive, modern).
- Display/headlines: refined serif (e.g. Newsreader, Source Serif, Fraunces). Large, tight leading.
- Body/UI: neutral grotesk (e.g. Inter, Geist). 16–18px body, 60–75 char measure.
- Section eyebrows: ALL-CAPS, letter-spaced, in Ash (e.g. `TALENT ACQUISITION SERVICES`) — matches their existing cadence.

### Components
- **Buttons:** Primary = solid amber `#D7AA5A`, ink text, generous padding, subtle lift on hover (`#C2954A`). Secondary = ink/bone outline. Max one primary button per viewport.
- **Cards:** White on bone, 1px Mist border, soft shadow, ~10px radius. Service cards: outcome headline → one-line benefit → quiet text link.
- **Trust badges:** understated (thin border, small icon, ash label) for guarantees, SLAs, "fees paid by employer," secure checkout, data privacy.
- **Consultant chips:** circular greyscale photo + name + title, reused across pages to keep faces present.

---

## 3. Global layout system
- 12-column grid, max width ~1200–1280px, generous whitespace (the #1 "premium" signal).
- Sticky slim top nav: logo left; right shows a **"For Employers / For Candidates"** context toggle plus one amber CTA that changes by context ("Book a Consultation" / "Browse Jobs").
- Alternate Brand-Black and Bone section bands.
- Footer (dark, dot texture): Dubai, UAE · +971 4 287 8379 · email · social · Terms · Privacy · "Black & Grey HR FZE ©". Candidate reassurance line: *"We never charge jobseekers a placement fee."*
- One dominant CTA per page; supporting actions visually quieter.

---

## 4. Page designs (mapped to AIDA)

### A) HOMEPAGE — the gateway

**ATTENTION (dark hero, dot texture + amber arc + duotone figures, exactly like the banner):**
- Headline in amber: **"Black to Grey. That's the craft."** Sub in white: **"Fast. Precise. Confidential. Human."**
- Two large equal routing tiles as the primary action: **"I need to hire talent →"** / **"I'm looking for a role →"**.

**INTEREST (bone band):**
- Two value tiles: *For Employers* (executive search, volume hiring, employer branding across UAE & GCC) / *For Candidates* (Middle East roles + optional ProCareer services).
- Thin industries + geographies strip: Banking/BFSI · Construction · Healthcare · Technology · Professional Services — UAE · KSA · Qatar · Oman · Bahrain · Kuwait.

**DESIRE (dark proof band):**
- Metrics row (use these demo values; numbers marked DEMO are placeholders for the client to verify):
  - **30** countries headhunted from *(real)*
  - **6** GCC markets served *(real)*
  - **10+** years in the Middle East market *(DEMO — confirm)*
  - **500+** roles filled *(DEMO — confirm)*
  - **200+** client organizations, Fortune 500 to SME *(DEMO — confirm)*
- **Consultant strip:** real faces + names — "Meet the people who'll actually represent you." Give it room; this is the differentiator.
- Testimonial carousel from their real testimonials (HR & Talent leaders; senior candidates), tagged by role/industry.

**ACTION (closing band):**
- Two closers: *Hire top talent → "Book a 30-minute consultation"* / *Advance your career → "Browse active jobs"* + quiet secondary *"Explore ProCareer."*

---

### B) EMPLOYER PAGE — for HR & business leaders

**ATTENTION (dark hero):** *"Fill critical roles in Dubai and the GCC — without putting your employer brand at risk."* Sub uses the tension: hundreds of applicants per role, scarce senior talent, speed pressure. Optional market-context chips (sourced): *UAE staffing market ~USD 8.2B in 2024, ~9.8% CAGR to ~USD 14.2B by 2030 (P&S Market Research); ~48% of UAE firms expanding headcount in 2026 (Cooper Fitch).*

**INTEREST — services as outcomes, structured under the four pillars:**
- **Executive Search** (Confidential · Precise) → "Leaders who can scale your Gulf business."
- **Multiple / Volume Hiring** (Fast) → "High-volume hiring without dropping quality."
- **Employer Branding · World Connect** (Human) → "Amplify your talent story." (EVP, recruitment media, social)
- **BG Global Recruitment** → "Tap global talent pools." (sourced from 30 countries into the GCC)
- **Assessments · DISC** (Precise) → "Reduce the cost of a bad hire."
- **Zoho HR Tech (Authorized Partner)** → "Modernize and automate your HR." (with "Schedule Demo")

**DESIRE:**
- Real testimonials → **case snapshots** (industry → challenge → outcome) using only what the testimonials actually say. No invented numbers.
- Credibility line: Fortune 500s, leading local organizations, and SMEs across the Middle East.
- **Risk-reversal trust row** (badges): named Principal Consultant · **90-day replacement guarantee** *(DEMO — confirm)* · **response within 1 business day** *(DEMO — confirm)*.

**ACTION:**
- Primary: **"Book a strategy call with our Principal Consultant"** (in-person / phone / video).
- Secondary lead magnet: **"Download the Dubai Hiring Playbook"** (gated PDF → capture).

---

### C) CANDIDATE PAGE — two clearly separated paths

> CRITICAL TRUST RULE: the brand promises it never charges jobseekers a recruitment fee. The paid ProCareer products MUST be visually and verbally separated from recruitment, so the site never looks like a pay-to-get-hired scheme.

**ATTENTION (dark hero):** *"Land your next Middle East role with a recruiter who actually knows your market."* Sub surfaces both streams.

**INTEREST — two distinct, visually divided tracks:**

**Track 1 — "Find a job" (FREE — anchor trust here):**
- Prominent "Search active jobs" (industry/location filters) + "Join our Talent Network."
- Reassurance band (kept + strengthened from their live site): *"Our recruitment service is free to candidates. Black & Grey HR's professional fees are paid by the company that hires you — we never charge jobseekers a placement fee."* Add a short note on spotting fraudulent agencies that do charge.

**Track 2 — "ProCareer — invest in your career" (PAID — separate, optional product):**
- Visually set apart (own panel, own sub-brand lockup, divider) with a one-line disclaimer directly above the products: *"ProCareer is optional professional development. It does not buy, influence, or guarantee placement — our recruiters never charge you to get hired."*
- Three product cards (pricing in **AED**, each with deliverables + turnaround):
  - **ProCareer Essentials** — ATS-optimized CV rewrite to UAE standards, cover-letter template, basic LinkedIn alignment.
  - **ProCareer Plus** — Essentials + full LinkedIn optimization + one 30-min career strategy call.
  - **ProCareer Premium (Executive)** — executive CV for leadership roles, senior LinkedIn branding, DISC + 60-min debrief, Gulf target-company mapping.
- Keep **Free CV Review** and **Free DISC Consultation** as top-of-funnel lead magnets that lead into a one-click upgrade to a paid bundle.

**DESIRE:**
- Candidate testimonials moved higher, tagged by profile type (Product Manager, Sales Manager, Architect, Copywriter, Credit Analyst…).
- "Why ProCareer works," from the recruiter's POV: *"Our strategists write from the recruiter's side of the table, after years placing talent across the Middle East."*
- ProCareer trust signals: satisfaction guarantee, sample before/after CV, secure-checkout badges.

**ACTION:**
- Job track: **"Browse active jobs"** (primary) + **"Join the Talent Network"** (secondary).
- ProCareer cards: each has **"Buy now"** → checkout.

---

### D) PROCAREER CHECKOUT
- One-page, mobile-optimized. Clear AED pricing + what's included.
- Local-friendly payment methods (cards, Apple Pay, regional wallets); prominent secure-payment badges.
- Order summary restating deliverables + turnaround. Single amber "Pay securely" CTA.
- Reassurance microcopy: satisfaction guarantee + "ProCareer is career development, not a placement fee."
- Optional subtle upsell ("Add LinkedIn optimization") — never dark-pattern.

---

## 5. Trust & credibility patterns (everywhere)
- Named, photographed consultants recurring across pages.
- Real testimonials only; case snapshots with no fabricated metrics; any unverified figure shown as DEMO until the client confirms.
- Visible guarantees, SLAs, privacy/data handling, and (candidate side) the "free to jobseekers" promise.
- Local cues: AED, regional payment methods, RTL-ready layout for future Arabic.

## 6. Conversion & measurement rules
- One dominant CTA per page; amber for conversion + brand headline only.
- Distinct primary conversions: Employer = book consultation; Candidate = browse jobs / join network; ProCareer = purchase.
- Capture micro-conversions: playbook download, free CV review, talent-network signup → nurture.
- Separate employer/candidate journeys with their own thank-you states for clean analytics.

## 7. Accessibility & responsiveness
- Mobile-first (candidate traffic skews mobile); fast, light, no heavy carousels.
- WCAG AA contrast; keyboard-navigable; amber focus states.
- RTL-ready for future Arabic localization.

## 8. Explicitly avoid
- Agency clichés (handshake stock, "we connect talent with opportunity" wallpaper).
- Purple/teal SaaS gradients, glassmorphism, neon.
- Amber overuse. Walls of text. More than one primary CTA per screen.
- Anything that visually blends the paid ProCareer products with the free recruitment service.

---

### Data status note
Figures marked *(real)* come from Black & Grey HR's own site. Figures marked *(DEMO)* are realistic placeholders for layout only and must be replaced with client-verified numbers before launch. Market-context stats are sourced (P&S Market Research; Cooper Fitch survey).
