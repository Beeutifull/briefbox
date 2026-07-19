# Briefbox — Demo MVP Spec

> Permanent spec. Changes only by explicit decision of the owner, never by drift.

## Purpose

Briefbox is a **demo MVP**, not a market product. It exists to do exactly three jobs:

1. **Proof of speed** — source material for a sales Loom video ("production-grade MVP in days, not months").
2. **Boilerplate source** — the generic parts (auth, billing, emails, db, lib/ai, CI) get extracted into a template repo afterwards.
3. **Public example of production quality** — a live URL and a readable repo a technical friend of a prospect can inspect.

**Deadline: 5 working days.** Whatever works at the end of day 5 is v1.

## Product

AI tool for freelancers: clients submit requests through a public form, AI structures
them into a clean brief, the freelancer manages everything from a dashboard.

**Exactly 3 features. Nothing beyond them.**

### F1 — Public intake form

- Route: `/b/[slug]` (slug belongs to a freelancer/org)
- No auth for the client submitting
- Rate limited (Upstash)
- Zod validation (client + server)

### F2 — AI brief structuring

- Claude API (Sonnet), server-side only, with timeout + fallback
- Structured output: scope, deliverables, deadline, budget, open questions, S/M/L estimate
- UI shows "raw request vs. structured brief" side by side

### F3 — Dashboard + billing

- Brief statuses: new / negotiating / accepted / rejected
- Stripe: Checkout, signature-verified + idempotent webhooks, customer portal
- Plan gating: **Free = 5 briefs/month**, **Pro subscription = unlimited + AI-suggested client reply**

## Stack (decided — not up for debate)

| Concern       | Choice                                                                                  |
| ------------- | --------------------------------------------------------------------------------------- |
| Framework     | Next.js App Router + TypeScript strict (zero `any`)                                     |
| Database      | Postgres (Neon) + Drizzle                                                               |
| Auth          | Better Auth — email+password, Google OAuth, password reset, server-side sessions        |
| Billing       | Stripe — Checkout, webhooks (signature verification + idempotency), customer portal     |
| AI            | Anthropic API (Sonnet), server-side, timeout + fallback                                 |
| Email         | Resend + React Email (welcome, new brief, password reset)                               |
| Errors        | Sentry                                                                                  |
| Tests         | Vitest — business logic only (plan gating, webhook handlers)                            |
| CI            | GitHub Actions (typecheck + lint + test), green from first commit                       |
| Deploy        | Vercel                                                                                  |
| Rate limiting | Upstash                                                                                 |
| UI            | Tailwind + shadcn/ui (components vendored in repo), lucide icons, react-hook-form + Zod |

## Data model

`users`, `orgs`, `memberships`, `briefs`, `subscriptions`.
Generic tables (users, orgs, memberships, subscriptions) live separately from domain tables (briefs) — see CLAUDE.md structure rules.

## Out of scope (goes to IDEAS.md, never to code)

File uploads · teams/multi-user UI · integrations · dark mode · i18n · any kind of code scanning.

## Process rules

1. Per feature: plan first (spec, edge cases, tests that prove it) → owner approval → implementation.
2. TDD for business logic. CI green after every step.
3. Generic (auth/billing/emails/db/lib-ai) and domain (briefs, intake) code never mix in the same files — generic gets extracted to the template repo later.
4. **Critical modules** — auth flow, Stripe webhooks, plan gating: smallest possible steps, every line gets read by the owner.
5. Every diff fits a 10-minute review.
6. Secrets never reach the client; `.env.example` is kept up to date.

## 5-day timeline

| Day   | Goal                                                                                                                                                                                                                                |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | Repo init (Next.js, TS strict, strict ESLint, Drizzle, CI from first commit) → schema → Better Auth complete (signup, login, Google, reset, protected middleware) → app shell + empty dashboard → **live URL on Vercel by tonight** |
| 2–4   | F1 → F2 → F3 (per SPEC-01; each feature: plan → approval → build)                                                                                                                                                                   |
| 5     | Polish, seed data, Loom recording pass                                                                                                                                                                                              |
