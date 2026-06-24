'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { DisputeInput } from '@/lib/schemas'

type StepId = 'classifier' | 'evidence' | 'scorer' | 'drafter'
type StepStatus = 'pending' | 'running' | 'done'

const STEPS: { id: StepId; label: string; description: string }[] = [
  {
    id: 'classifier',
    label: 'Classifying dispute type',
    description: 'Identifying the nature of the chargeback',
  },
  {
    id: 'evidence',
    label: 'Auditing evidence',
    description: 'Reviewing available evidence against case requirements',
  },
  {
    id: 'scorer',
    label: 'Scoring win probability',
    description: 'Calculating likelihood of a successful rebuttal',
  },
  {
    id: 'drafter',
    label: 'Drafting response letter',
    description: 'Generating a tailored rebuttal document',
  },
]

export default function AnalyzePage() {
  const router = useRouter()
  const [statuses, setStatuses] = useState<Record<StepId, StepStatus>>({
    classifier: 'pending',
    evidence: 'pending',
    scorer: 'pending',
    drafter: 'pending',
  })
  const [draftText, setDraftText] = useState('')
  const [isDone, setIsDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const inputJson = sessionStorage.getItem('rebuttal_input')
    if (!inputJson) {
      router.push('/')
      return
    }

    runAnalysis(JSON.parse(inputJson) as DisputeInput)
  }, [router])

  async function runAnalysis(input: DisputeInput) {
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })

      if (!response.body) throw new Error('No response stream')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const blocks = buffer.split('\n\n')
        buffer = blocks.pop() ?? ''

        for (const block of blocks) {
          const eventMatch = block.match(/^event: (.+)$/m)
          const dataMatch = block.match(/^data: (.+)$/m)
          if (!dataMatch) continue

          const eventType = eventMatch?.[1] ?? 'message'
          const data = JSON.parse(dataMatch[1])

          if (eventType === 'step') {
            setStatuses((prev) => ({ ...prev, [data.step]: data.status }))
          } else if (eventType === 'draft_chunk') {
            setDraftText((prev) => prev + data.text)
          } else if (eventType === 'complete') {
            sessionStorage.setItem('rebuttal_results', JSON.stringify(data))
            setIsDone(true)
          } else if (eventType === 'error') {
            setError(data.message)
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white">
        <div className="max-w-3xl mx-auto px-6 py-6">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight">rebuttal</h1>
            <span className="text-slate-400 text-sm">AI-powered chargeback intelligence</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Analyzing Dispute</h2>
          <p className="text-slate-500 mt-1">Running your dispute through a 4-step AI pipeline.</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-5 py-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {STEPS.map((step) => (
            <div key={step.id} className="flex items-center gap-4 px-6 py-4">
              <StepIndicator status={statuses[step.id]} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">{step.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>
              </div>
              <StatusBadge status={statuses[step.id]} />
            </div>
          ))}
        </div>

        {draftText && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
              Draft Response Letter
            </h3>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap font-mono bg-slate-50 rounded-lg p-4 max-h-80 overflow-y-auto">
              {draftText}
              {statuses.drafter === 'running' && (
                <span className="inline-block w-1.5 h-4 bg-indigo-500 ml-0.5 animate-pulse align-middle" />
              )}
            </div>
          </div>
        )}

        {isDone && (
          <button
            onClick={() => router.push('/report')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3.5 rounded-xl text-sm transition-colors"
          >
            View Full Report →
          </button>
        )}
      </main>
    </div>
  )
}

function StepIndicator({ status }: { status: StepStatus }) {
  if (status === 'done') {
    return (
      <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
        <svg
          className="h-4 w-4 text-emerald-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
    )
  }
  if (status === 'running') {
    return (
      <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
        <div className="h-4 w-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    )
  }
  return (
    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
      <div className="h-2.5 w-2.5 rounded-full bg-slate-300" />
    </div>
  )
}

function StatusBadge({ status }: { status: StepStatus }) {
  if (status === 'done')
    return (
      <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full flex-shrink-0">
        Done
      </span>
    )
  if (status === 'running')
    return (
      <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full flex-shrink-0">
        Running
      </span>
    )
  return (
    <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full flex-shrink-0">
      Pending
    </span>
  )
}
