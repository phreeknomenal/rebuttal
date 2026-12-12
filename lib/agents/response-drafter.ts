import { DisputeInput, ClassificationResult, EvidenceAuditResult, WinScoreResult } from '../schemas'
import { anthropic, type StepUsage } from './structured'
import { DEFAULT_MODEL, type ModelId } from '../models'

const DISPUTE_TYPE_LABELS: Record<string, string> = {
  friendly_fraud: 'Friendly Fraud',
  item_not_received: 'Item Not Received',
  item_not_as_described: 'Item Not as Described',
  unauthorized_charge: 'Unauthorized Charge',
  duplicate_charge: 'Duplicate Charge',
  subscription_cancellation: 'Subscription Cancellation',
  credit_not_processed: 'Credit Not Processed',
  other: 'Dispute',
}

export async function* draftResponse(
  input: DisputeInput,
  classification: ClassificationResult,
  evidenceAudit: EvidenceAuditResult,
  winScore: WinScoreResult,
  model: ModelId = DEFAULT_MODEL
): AsyncGenerator<string, StepUsage> {
  const startedAt = performance.now()
  const stream = anthropic.messages.stream({
    model,
    max_tokens: 16000,
    messages: [
      {
        role: 'user',
        content: `You are a chargeback response specialist. Draft a professional rebuttal letter for this dispute.

Dispute type: ${DISPUTE_TYPE_LABELS[classification.disputeType]}
Merchant: ${input.merchantName}
Transaction: $${input.transactionAmount} on ${input.transactionDate}

Evidence strengths:
${evidenceAudit.availableStrengths.length > 0 ? evidenceAudit.availableStrengths.map((s) => `- ${s}`).join('\n') : '- Limited evidence on hand'}

Customer's claim: ${input.disputeReason}${input.additionalContext ? `\nAdditional context: ${input.additionalContext}` : ''}

Write a complete, ready-to-submit rebuttal letter that:
- Opens with today's date and "Re: Chargeback Dispute Response"
- States the merchant's position clearly and concisely
- References the specific evidence that counters the customer's claim
- Uses formal, professional language appropriate for bank/card network review
- Closes with a clear request to reverse the chargeback and merchant contact info placeholder

Format as a clean, complete letter. Do not include placeholders for evidence — describe the evidence as if it is attached.`,
      },
    ],
  })

  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      yield event.delta.text
    }
  }

  const message = await stream.finalMessage()
  if (message.stop_reason === 'refusal') {
    throw new Error('Response drafter was declined by the model')
  }
  return {
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    durationMs: Math.round(performance.now() - startedAt),
  }
}
