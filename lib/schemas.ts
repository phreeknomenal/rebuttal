import { z } from 'zod'

export const DisputeInputSchema = z.object({
  merchantName: z.string(),
  merchantCategory: z.enum([
    'retail',
    'restaurant',
    'software_subscription',
    'travel',
    'healthcare',
    'other',
  ]),
  transactionAmount: z.string(),
  transactionDate: z.string(),
  disputeReason: z.string(),
  evidenceAvailable: z.array(z.string()),
  additionalContext: z.string().optional(),
})

export const ClassificationResultSchema = z.object({
  disputeType: z.enum([
    'friendly_fraud',
    'item_not_received',
    'item_not_as_described',
    'unauthorized_charge',
    'duplicate_charge',
    'subscription_cancellation',
    'credit_not_processed',
    'other',
  ]),
  confidence: z.number().min(0).max(1),
  reasoning: z.string(),
})

export const EvidenceAuditResultSchema = z.object({
  availableStrengths: z.array(z.string()),
  missingEvidence: z.array(
    z.object({
      item: z.string(),
      importance: z.enum(['critical', 'important', 'helpful']),
    })
  ),
  overallStrength: z.enum(['strong', 'moderate', 'weak']),
})

export const WinScoreResultSchema = z.object({
  score: z.number().min(0).max(100),
  verdict: z.enum(['likely_win', 'toss_up', 'likely_loss']),
  reasoning: z.string(),
  keyFactors: z.array(z.string()),
})

export type DisputeInput = z.infer<typeof DisputeInputSchema>
export type ClassificationResult = z.infer<typeof ClassificationResultSchema>
export type EvidenceAuditResult = z.infer<typeof EvidenceAuditResultSchema>
export type WinScoreResult = z.infer<typeof WinScoreResultSchema>

export interface AnalysisResults {
  classification: ClassificationResult
  evidenceAudit: EvidenceAuditResult
  winScore: WinScoreResult
  draftLetter: string
}
