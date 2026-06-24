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
        content: `You are a chargeback specialist. Classify this dispute:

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
