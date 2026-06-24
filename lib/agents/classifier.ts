import Anthropic from '@anthropic-ai/sdk'
import { ClassificationResultSchema, DisputeInput, ClassificationResult } from '../schemas'

const anthropic = new Anthropic()

export async function classifyDispute(input: DisputeInput): Promise<ClassificationResult> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    tools: [
      {
        name: 'classify_dispute',
        description: 'Classify the chargeback dispute type based on the merchant and customer context',
        input_schema: {
          type: 'object' as const,
          properties: {
            disputeType: {
              type: 'string',
              enum: [
                'friendly_fraud',
                'item_not_received',
                'item_not_as_described',
                'unauthorized_charge',
                'duplicate_charge',
                'subscription_cancellation',
                'credit_not_processed',
                'other',
              ],
              description: 'The primary classification of this dispute',
            },
            confidence: {
              type: 'number',
              description: 'Confidence score from 0 to 1',
            },
            reasoning: {
              type: 'string',
              description: 'Brief explanation of why this classification was chosen',
            },
          },
          required: ['disputeType', 'confidence', 'reasoning'],
        },
      },
    ],
    tool_choice: { type: 'tool', name: 'classify_dispute' },
    messages: [
      {
        role: 'user',
        content: `You are a chargeback specialist. Classify this dispute using the definitions below.

Classification guide:
- friendly_fraud: Customer received the goods/service and used them, but denies the charge or claims non-receipt. No cancellation claim involved.
- item_not_received: Customer genuinely claims goods were never delivered (no evidence of receipt or use).
- item_not_as_described: Customer received something materially different from what was advertised.
- unauthorized_charge: Customer claims their payment method was used without their knowledge (card stolen, account hacked).
- duplicate_charge: Customer was billed more than once for the same transaction.
- subscription_cancellation: Customer claims they cancelled a recurring subscription before the charge, regardless of whether they actually followed the cancellation process. Use this even if the cancellation was improper or the customer continued using the service.
- credit_not_processed: Customer returned goods or was promised a refund that never appeared.
- other: Does not fit any category above.

Dispute to classify:
Merchant: ${input.merchantName} (${input.merchantCategory})
Transaction: $${input.transactionAmount} on ${input.transactionDate}
Customer's claim: ${input.disputeReason}${input.additionalContext ? `\nAdditional context: ${input.additionalContext}` : ''}

Identify the dispute type, your confidence (0–1), and brief reasoning.`,
      },
    ],
  })

  const toolBlock = response.content.find((b) => b.type === 'tool_use')
  if (!toolBlock || toolBlock.type !== 'tool_use') {
    throw new Error('Classifier returned no structured output')
  }

  return ClassificationResultSchema.parse(toolBlock.input)
}
