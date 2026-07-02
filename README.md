# Rebuttal

AI-powered chargeback dispute analysis and response generation. Enter a dispute case, and a 4-step agent pipeline classifies the dispute, audits your evidence, scores your win probability, and drafts a ready-to-submit rebuttal letter.

**Live demo:** [rebuttal-m99l.vercel.app](https://rebuttal-m99l.vercel.app/)

## How It Works

Each dispute runs through a sequential AI pipeline:

```
Input → Classifier → Evidence Auditor → Win Scorer → Response Drafter → Report
```

1. **Classifier** — Identifies the dispute type (friendly fraud, item not received, unauthorized charge, etc.) using structured tool use
2. **Evidence Auditor** — Reviews available evidence against what's needed to win, flags critical gaps
3. **Win Probability Scorer** — Produces a 0–100 score and verdict (Likely Win / Toss-Up / Likely Loss) with key factors
4. **Response Drafter** — Streams a complete, professional rebuttal letter ready to submit to the card network

The pipeline view shows each step completing in real time. The report page presents the full analysis with color-coded win probability, evidence assessment, and a copyable draft letter.

## Tech Stack

- **Framework** — Next.js 16 (App Router)
- **Language** — TypeScript
- **AI** — Anthropic SDK (`claude-sonnet-4-6`) with structured tool use + streaming
- **Validation** — Zod for typed structured outputs from the LLM
- **Styling** — Tailwind CSS
- **Deploy** — Vercel

## Try It

No sample data is seeded, so use a case like this to see the full pipeline in action:

| Field | Value |
|-------|-------|
| Merchant Name | Acme Software Co. |
| Merchant Category | Software / Subscription |
| Transaction Amount | 49.99 |
| Transaction Date | Any date in the last 30 days |
| Customer's Dispute Reason | "I didn't authorize this charge" |
| Additional Context | Customer has an active account and logged in the day of the charge |
| Available Evidence | Check "Customer communication records," "Transaction logs / timestamps," and "Identity verification (IP, device fingerprint)" |

This combination reads as friendly fraud with strong contradicting evidence, so it exercises the full range of the pipeline — classification, evidence gap analysis, a high win-probability score, and a complete drafted rebuttal letter.

## Setup

```bash
git clone https://github.com/phreeknomenal/rebuttal
cd rebuttal
npm install
cp env.example .env.local
# Add your Anthropic API key to .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture Notes

The API route (`/api/analyze`) streams Server-Sent Events to the client as each pipeline step completes. This lets the UI show live step progress without polling. The final drafter step streams text chunks directly so the letter appears word-by-word in real time.

Structured outputs (steps 1–3) use Anthropic's tool use with `tool_choice: { type: 'tool' }` to force a schema-conforming JSON response, validated at runtime with Zod.
