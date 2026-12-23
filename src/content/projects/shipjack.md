---
title: shipjack
tagline: An online store that AI shopping agents can buy from, with its own AI shopping assistant. You approve every payment, and it ships only to your saved address.
category: Open source
context: Live demo
role: Author
dates: Oct 2026 - Present
status: Live demo, test payments
order: 2.5
featured: false
cover: /projects/media/shipjack-home.jpg
hero: /projects/media/shipjack-home.jpg
heroAlt: The shipjack shopping assistant, ready to find a product, place an order or handle a refund
stack: [Python, FastAPI, LangGraph, Next.js, Postgres, pgvector, Stripe]
links:
  - label: Try the live demo
    href: https://shipjack.vercel.app
  - label: View the code
    href: https://github.com/Srivatsa03/shipjack
  - label: Issue I filed with Google
    href: https://github.com/google-agentic-commerce/AP2/issues/381
flow:
  - name: Ask
    detail: The shopper asks the assistant for something. A router hands the request to a shopping, support or chat agent built with LangGraph.
  - name: Find
    detail: The shopping agent searches the store's products and policy pages by meaning, using pgvector, and proposes one product and a quantity.
  - name: Approve
    detail: Every purchase stops at an approval sheet showing the item, the total and where it ships. Nothing is bought until the shopper says yes.
  - name: Pay
    detail: Checkout and payment are plain code, not the model. Orders settle through Stripe test mode, and idempotency keys make sure a retry never pays twice.
  - name: Ship
    detail: The store operator ships the order from a console, and the chat updates through signed order webhooks.
highlights:
  - value: "90% vs 55%"
    label: "Right product found first, search by meaning vs. keyword search"
  - value: "3 → 60"
    label: "Purchases per second across three servers, with 0 double charges"
  - value: "Live"
    label: "Every visitor gets a private sandbox to try it"
results:
  - value: 90% vs 55%
    label: Queries where the right product came up first, vector search with bge-small vs. keyword search. The same eval found the right policy page 85% of the time.
    source: docs/RETRIEVAL.md
  - value: 3 to about 60
    label: Purchases per second across three server instances under a 300 ms payment API, after per-session locks
    source: docs/LOAD_RESULTS.md
  - value: "0"
    label: Double charges in the processor ledger, including 200 runs where 20 agents paid the same checkout at once
    source: docs/LOAD_RESULTS.md
  - value: 1,000+
    label: Test cases that break one input at a time
    source: README
  - value: 15 min
    label: How long a purchase approval stays open before it expires
    source: README
---

## What it is

A store that AI agents can shop at, plus the store's own shopping assistant. You chat with it, it finds what you want, and it asks you before it buys anything. It runs on OpenAI and Stripe's checkout protocol for agents and Google's payment protocol for agents, with test payments through Stripe.

<!-- highlights -->

## How it's built

The model never touches money. The assistant can only suggest a product and a quantity. Checkout, payment and refunds are plain code, and every purchase waits for the shopper to approve it. If the main model fails it falls back to a second one, and every run is logged so any conversation can be replayed from the store console.

## Something I found

While building it I noticed that Google's payment protocol limits what an agent can spend, but not where the order gets shipped. I reported it to Google as issue #381 and added the missing check in shipjack.

<!-- details -->

## How a purchase works

<!-- flow -->

## The pieces

- **The store** handles checkout, payments, refunds and a searchable knowledge base. Agents reach it over a REST API or as an MCP server.
- **The assistant** is a FastAPI service with LangGraph agents: one for shopping, one for support, one for general chat. The support agent can ask for a refund but can't give one; a store operator approves it.
- **The web app** is Next.js, with a shopper chat and a store console for operators.
- **Postgres with pgvector** holds the store state, conversation history and the event log.

## Picking the search

I didn't guess how product search should work. A small retrieval eval compared keyword, vector and hybrid search across three embedding models. Vector search with bge-small found the right product first 90% of the time and the right policy page 85% of the time, against 55% for keyword search, so that's what the store uses.

## Paying once

A lost response or a retry should never charge someone twice. Each checkout has its own lock, payments carry idempotency keys, and a half-finished payment after a crash is completed from the ledger. Under load, three server instances went from 3 to about 60 purchases per second with zero double charges, counted from the payment ledger, not from the API responses.

## Results

<!-- results -->
