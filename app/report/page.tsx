'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnalysisResults } from '@/lib/schemas'

const DISPUTE_TYPE_LABELS: Record<string, string> = {
  friendly_fraud: 'Friendly Fraud',
  item_not_received: 'Item Not Received',
  item_not_as_described: 'Item Not as Described',
  unauthorized_charge: 'Unauthorized Charge',
  duplicate_charge: 'Duplicate Charge',
  subscription_cancellation: 'Subscription Cancellation',
  credit_not_processed: 'Credit Not Processed',
  other: 'Other',
}

export default function ReportPage() {
  const router = useRouter()
  const [results, setResults] = useState<AnalysisResults | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const json = sessionStorage.getItem('rebuttal_results')
    if (!json) {
      router.push('/')
      return
    }
    setResults(JSON.parse(json))
  }, [router])

  async function copyLetter() {
    if (!results) return
    await navigator.clipboard.writeText(results.draftLetter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!results) return null

  const { classification, evidenceAudit, winScore, draftLetter } = results

  const scoreTheme =
    winScore.score >= 70
      ? { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: 'bg-emerald-500' }
      : winScore.score >= 40
      ? { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500' }
      : { text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', bar: 'bg-rose-500' }

  const strengthTheme = {
    strong: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    moderate: 'text-amber-700 bg-amber-50 border-amber-200',
    weak: 'text-rose-700 bg-rose-50 border-rose-200',
  }[evidenceAudit.overallStrength]

  const importanceBadge = {
    critical: 'text-rose-700 bg-rose-50',
    important: 'text-amber-700 bg-amber-50',
    helpful: 'text-slate-600 bg-slate-100',
  }

  const verdictLabel = {
    likely_win: 'Likely Win',
    toss_up: 'Toss-Up',
    likely_loss: 'Likely Loss',
  }[winScore.verdict]

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white">
        <div className="max-w-3xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight">rebuttal</h1>
            <span className="text-slate-400 text-sm">AI-powered chargeback intelligence</span>
          </div>
          <button
            onClick={() => router.push('/')}
            className="text-slate-400 hover:text-white text-sm transition-colors"
          >
            ← New Analysis
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Dispute Analysis Report</h2>
          <p className="text-slate-500 mt-1">
            {DISPUTE_TYPE_LABELS[classification.disputeType]} —{' '}
            {Math.round(classification.confidence * 100)}% confidence
          </p>
        </div>

        {/* Win Probability */}
        <div className={`bg-white rounded-xl border p-6 ${scoreTheme.border}`}>
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Win Probability
              </p>
              <p className={`text-5xl font-bold mt-1.5 ${scoreTheme.text}`}>{winScore.score}%</p>
              <p className={`text-sm font-semibold mt-1 ${scoreTheme.text}`}>{verdictLabel}</p>
            </div>
            <span
              className={`text-xs font-medium px-3 py-1.5 rounded-full border ${scoreTheme.text} ${scoreTheme.bg} ${scoreTheme.border}`}
            >
              {DISPUTE_TYPE_LABELS[classification.disputeType]}
            </span>
          </div>

          <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-5">
            <div
              className={`h-full rounded-full ${scoreTheme.bar}`}
              style={{ width: `${winScore.score}%` }}
            />
          </div>

          <p className="text-sm text-slate-600 mb-4">{winScore.reasoning}</p>

          {winScore.keyFactors.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Key Factors
              </p>
              <ul className="space-y-1.5">
                {winScore.keyFactors.map((factor, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <span className="text-slate-400 mt-0.5 flex-shrink-0">•</span>
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Evidence Assessment */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Evidence Assessment
            </h3>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${strengthTheme}`}>
              {evidenceAudit.overallStrength.charAt(0).toUpperCase() +
                evidenceAudit.overallStrength.slice(1)}{' '}
              Case
            </span>
          </div>

          {evidenceAudit.availableStrengths.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Strengths
              </p>
              <ul className="space-y-1.5">
                {evidenceAudit.availableStrengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <svg
                      className="h-4 w-4 text-emerald-500 mt-0.5 flex-shrink-0"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {evidenceAudit.missingEvidence.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Missing Evidence
              </p>
              <ul className="space-y-2">
                {evidenceAudit.missingEvidence.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full mt-0.5 flex-shrink-0 ${importanceBadge[item.importance]}`}
                    >
                      {item.importance}
                    </span>
                    <span className="text-sm text-slate-600">{item.item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Rebuttal Letter */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Rebuttal Letter
            </h3>
            <button
              onClick={copyLetter}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"
            >
              {copied ? '✓ Copied' : 'Copy Letter'}
            </button>
          </div>
          <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-mono bg-slate-50 rounded-lg p-4 max-h-96 overflow-y-auto">
            {draftLetter}
          </div>
        </div>
      </main>
    </div>
  )
}
