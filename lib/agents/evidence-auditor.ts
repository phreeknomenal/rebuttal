import {
  EvidenceAuditResultSchema,
  DisputeInput,
  ClassificationResult,
  EvidenceAuditResult,
} from '../schemas'
import { runStructured, type StepOutput } from './structured'
import { DEFAULT_MODEL, type ModelId } from '../models'

export async function auditEvidence(
  input: DisputeInput,
  classification: ClassificationResult,
  model: ModelId = DEFAULT_MODEL
): Promise<StepOutput<EvidenceAuditResult>> {
  return runStructured({
    step: 'Evidence auditor',
    model,
    schema: EvidenceAuditResultSchema,
    prompt: `You are a chargeback analyst. Audit the evidence for this ${classification.disputeType} dispute.

Merchant: ${input.merchantName} (${input.merchantCategory})
Transaction: $${input.transactionAmount} on ${input.transactionDate}
Customer's claim: ${input.disputeReason}

Evidence the merchant has:
${input.evidenceAvailable.length > 0 ? input.evidenceAvailable.map((e) => `- ${e}`).join('\n') : '- None specified'}
${input.additionalContext ? `\nAdditional context: ${input.additionalContext}` : ''}
Identify the strengths of available evidence, what critical evidence is missing, and the overall case strength.`,
  })
}
