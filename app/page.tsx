'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { DisputeInput } from '@/lib/schemas'

const EVIDENCE_OPTIONS = [
  'Delivery confirmation / tracking number',
  'Signed receipt or proof of delivery',
  'Customer communication records',
  'Terms of service / refund policy',
  'Transaction logs / timestamps',
  'Identity verification (IP, device fingerprint)',
  'Prior purchase history with this customer',
  'Photos or video of item condition',
]

const MERCHANT_CATEGORIES = [
  { value: 'retail', label: 'Retail / E-commerce' },
  { value: 'restaurant', label: 'Restaurant / Food' },
  { value: 'software_subscription', label: 'Software / Subscription' },
  { value: 'travel', label: 'Travel / Hospitality' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'other', label: 'Other' },
]

export default function Home() {
  const router = useRouter()
  const [evidence, setEvidence] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  function toggleEvidence(item: string) {
    setEvidence((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    )
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsSubmitting(true)

    const data = new FormData(e.currentTarget)
    const input: DisputeInput = {
      merchantName: data.get('merchantName') as string,
      merchantCategory: data.get('merchantCategory') as DisputeInput['merchantCategory'],
      transactionAmount: data.get('transactionAmount') as string,
      transactionDate: data.get('transactionDate') as string,
      disputeReason: data.get('disputeReason') as string,
      evidenceAvailable: evidence,
      additionalContext: (data.get('additionalContext') as string) || undefined,
    }

    sessionStorage.setItem('rebuttal_input', JSON.stringify(input))
    router.push('/analyze')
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

      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-slate-900">New Dispute Analysis</h2>
          <p className="text-slate-500 mt-1">
            Enter the dispute details below to generate an AI-powered analysis and response.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Transaction Details */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Transaction Details
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Merchant Name
                </label>
                <input
                  name="merchantName"
                  type="text"
                  required
                  placeholder="e.g. Acme Store"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Merchant Category
                </label>
                <select
                  name="merchantCategory"
                  required
                  defaultValue=""
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="" disabled>
                    Select category
                  </option>
                  {MERCHANT_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Transaction Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                    $
                  </span>
                  <input
                    name="transactionAmount"
                    type="text"
                    required
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 pl-7 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Transaction Date
                </label>
                <input
                  name="transactionDate"
                  type="date"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>
          </section>

          {/* Dispute Details */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Dispute Details
            </h3>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {"Customer's Dispute Reason"}
              </label>
              <textarea
                name="disputeReason"
                required
                rows={4}
                placeholder="Describe the dispute reason as stated by the customer or on the chargeback notice..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Additional Context{' '}
                <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <textarea
                name="additionalContext"
                rows={3}
                placeholder="Prior refund attempts, customer history, special circumstances..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
              />
            </div>
          </section>

          {/* Evidence */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Available Evidence
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Select all evidence types you have access to for this dispute.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {EVIDENCE_OPTIONS.map((item) => (
                <label key={item} className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={evidence.includes(item)}
                    onChange={() => toggleEvidence(item)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-sm text-slate-600 group-hover:text-slate-900 leading-snug">
                    {item}
                  </span>
                </label>
              ))}
            </div>
          </section>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium py-3.5 rounded-xl text-sm transition-colors"
          >
            {isSubmitting ? 'Starting analysis...' : 'Analyze Dispute →'}
          </button>
        </form>
      </main>
    </div>
  )
}
