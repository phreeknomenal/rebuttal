import Anthropic from '@anthropic-ai/sdk'
import {
  WinScoreResultSchema,
  DisputeInput,
  ClassificationResult,
  EvidenceAuditResult,
  WinScoreResult,
} from '../schemas'

const anthropic = new Anthropic()

export async function scoreWin(
  input: DisputeInput,
  classification: ClassificationResult,
  evidenceAudit: EvidenceAuditResult
): Promise<WinScoreResult> {
  const criticalGaps = evidenceAudit.missingEvidence
    .filter((e) => e.importance === 'critical')
    .map((e) => e.item)

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    tools: [
      {
        name: 'score_win',
        description: "Score the merchant's likelihood of winning this chargeback dispute",
        input_schema: {
          type: 'object' as const,
          properties: {
            score: {
              type: 'number',
              description: 'Win probability 0–100',
            },
            verdict: {
              type: 'string',
              enum: ['likely_win', 'toss_up', 'likely_loss'],
            },
            reasoning: {
              type: 'string',
              description: 'Explanation of the score',
            },
            keyFactors: {
              type: 'array',
              items: { type: 'string' },
              description: 'Key factors driving the win/loss probability',
            },
          },
          required: ['score', 'verdict', 'reasoning', 'keyFactors'],
        },
      },
    ],
    tool_choice: { type: 'tool', name: 'score_win' },
    messages: [
      {
        role: 'user',
        content: `You are a chargeback arbitration expert. Score the merchant's win probability.

Dispute type: ${classification.disputeType} (${Math.round(classification.confidence * 100)}% confidence)
Evidence strength: ${evidenceAudit.overallStrength}
${criticalGaps.length > 0 ? `Critical missing evidence: ${criticalGaps.join(', ')}` : 'No critical evidence gaps'}

Merchant: ${input.merchantName} (${input.merchantCategory})
Transaction: $${input.transactionAmount} on ${input.transactionDate}
Customer's claim: ${input.disputeReason}
${input.additionalContext ? `\nAdditional context: ${input.additionalContext}` : ''}
Provide a win probability score (0–100), verdict, brief reasoning, and the key factors.`,
      },
    ],
  })

  const toolBlock = response.content.find((b) => b.type === 'tool_use')
  if (!toolBlock || toolBlock.type !== 'tool_use') {
    throw new Error('Win scorer returned no structured output')
  }

  return WinScoreResultSchema.parse(toolBlock.input)
}
