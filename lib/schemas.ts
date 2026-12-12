import { z } from 'zod'
import { ALLOWED_MODELS, DEFAULT_MODEL } from './models'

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

// Request body for /api/analyze: the dispute plus an optional model override.
export const AnalyzeRequestSchema = DisputeInputSchema.extend({
  model: z.enum(ALLOWED_MODELS).default(DEFAULT_MODEL),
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
  ]).describe('The primary classification of this dispute'),
  confidence: z.number().min(0).max(1).describe('Confidence score from 0 to 1'),
  reasoning: z.string().describe('Brief explanation of why this classification was chosen'),
})

export const EvidenceAuditResultSchema = z.object({
  availableStrengths: z
    .array(z.string())
    .describe('Specific strengths derived from the evidence the merchant has on hand'),
  missingEvidence: z.array(
    z.object({
      item: z.string(),
      importance: z.enum(['critical', 'important', 'helpful']),
    })
  ).describe('Evidence the merchant should obtain to strengthen the case'),
  overallStrength: z
    .enum(['strong', 'moderate', 'weak'])
    .describe("Overall strength of the merchant's current evidence position"),
})

export const WinScoreResultSchema = z.object({
  score: z.number().min(0).max(100).describe('Win probability 0–100'),
  verdict: z.enum(['likely_win', 'toss_up', 'likely_loss']),
  reasoning: z.string().describe('Explanation of the score'),
  keyFactors: z.array(z.string()).describe('Key factors driving the win/loss probability'),
})

export type DisputeInput = z.infer<typeof DisputeInputSchema>
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>
export type ClassificationResult = z.infer<typeof ClassificationResultSchema>
export type EvidenceAuditResult = z.infer<typeof EvidenceAuditResultSchema>
export type WinScoreResult = z.infer<typeof WinScoreResultSchema>

export interface AnalysisResults {
  classification: ClassificationResult
  evidenceAudit: EvidenceAuditResult
  winScore: WinScoreResult
  draftLetter: string
}
