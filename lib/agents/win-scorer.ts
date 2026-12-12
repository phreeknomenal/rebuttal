import {
  WinScoreResultSchema,
  DisputeInput,
  ClassificationResult,
  EvidenceAuditResult,
  WinScoreResult,
} from '../schemas'
import { runStructured, type StepOutput } from './structured'
import { DEFAULT_MODEL, type ModelId } from '../models'

export async function scoreWin(
  input: DisputeInput,
  classification: ClassificationResult,
  evidenceAudit: EvidenceAuditResult,
  model: ModelId = DEFAULT_MODEL
): Promise<StepOutput<WinScoreResult>> {
  const criticalGaps = evidenceAudit.missingEvidence
    .filter((e) => e.importance === 'critical')
    .map((e) => e.item)

  return runStructured({
    step: 'Win scorer',
    model,
    schema: WinScoreResultSchema,
    prompt: `You are a chargeback arbitration expert. Score the merchant's win probability.

Dispute type: ${classification.disputeType} (${Math.round(classification.confidence * 100)}% confidence)
Evidence strength: ${evidenceAudit.overallStrength}
${criticalGaps.length > 0 ? `Critical missing evidence: ${criticalGaps.join(', ')}` : 'No critical evidence gaps'}

Merchant: ${input.merchantName} (${input.merchantCategory})
Transaction: $${input.transactionAmount} on ${input.transactionDate}
Customer's claim: ${input.disputeReason}
${input.additionalContext ? `\nAdditional context: ${input.additionalContext}` : ''}
Provide a win probability score (0–100), verdict, brief reasoning, and the key factors.`,
  })
}
