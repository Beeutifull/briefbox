@AGENTS.md

# CLAUDE.md — Briefbox repo conventions

Read SPEC.md first. This file is about _how_ we work in this repo.

## Roles

The owner directs, the agent types. **Plan-mode first**: for every feature, present a
plan (spec, edge cases, tests that prove it) and wait for explicit approval before
writing implementation code. Work in small steps — every diff must fit a 10-minute review.

## Folder structure — generic vs. domain

Generic code becomes a template repo after this project. It must never import from,
or be entangled with, domain code. Domain code may import generic code, never the reverse.

```
src/
  app/                      # routes only — thin, delegate to lib/ and features/
    (auth)/                 # login, signup, reset          [GENERIC]
    (app)/dashboard/        # freelancer dashboard          [DOMAIN]
    b/[slug]/               # public intake form            [DOMAIN]
    api/                    # route handlers (webhooks, auth) — thin wrappers
  lib/                      # GENERIC — extracted to template repo later
    auth/                   # Better Auth config + helpers
    billing/                # Stripe client, webhook handlers, plan gating
    db/                     # Drizzle client + generic schema (users, orgs, memberships, subscriptions)
    email/                  # Resend + React Email templates (welcome, reset, generic notify)
    ai/                     # Anthropic client wrapper (timeout, fallback, structured output helper)
    rate-limit/             # Upstash helpers
  features/                 # DOMAIN — stays with the product
    briefs/                 # brief model, statuses, domain schema (briefs table), AI structuring prompt
    intake/                 # public form logic, intake validation schemas
  components/
    ui/                     # shadcn/ui (vendored)          [GENERIC]
```

Rule of thumb: if it survives into the template repo unchanged, it lives in `lib/` or
`components/ui/`. If it mentions "brief" or "intake", it lives in `features/`.

## Stack decisions (locked — do not re-litigate)

See the stack table in SPEC.md. No new dependencies without owner approval.
TypeScript strict, zero `any`, no `@ts-ignore`/`@ts-expect-error` without a comment
stating the reason.

## Process rules

1. **Plan → approval → implementation.** Never skip the approval step.
2. **TDD for business logic** (plan gating, webhook handlers, brief status transitions):
   failing test first, then code. UI/CRUD does not need tests.
3. **CI green after every step.** Typecheck + lint + test run in GitHub Actions on every push.
4. **Critical modules** — auth flow, Stripe webhooks, plan gating: smallest possible
   steps; the owner reads every line. Never batch critical-module changes with anything else.
5. Anything outside the 3 features of SPEC.md → one line in `IDEAS.md`, never code.
6. Secrets are server-side only. Every new env var goes into `.env.example` (with a
   placeholder, never a real value) in the same commit that introduces it.
7. Commits are small and imperative; one logical change per commit.

## Definition of done — per day

A day is done when its row in the SPEC.md timeline is deployed and verifiable on the
live Vercel URL, CI is green, and `.env.example` matches reality. Day 1 specifically:

- [ ] Next.js + TS strict + strict ESLint scaffold, CI green from first commit
- [ ] Drizzle schema: users, orgs, memberships, briefs, subscriptions (+ migration applied on the demo Postgres)
- [ ] Better Auth: signup, login, Google OAuth, password reset, server sessions, protected middleware
- [ ] App shell + empty dashboard behind auth
- [ ] Live URL on Vercel
