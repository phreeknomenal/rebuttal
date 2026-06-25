import Anthropic from '@anthropic-ai/sdk'
import {
  EvidenceAuditResultSchema,
  DisputeInput,
  ClassificationResult,
  EvidenceAuditResult,
} from '../schemas'

const anthropic = new Anthropic()

export async function auditEvidence(
  input: DisputeInput,
  classification: ClassificationResult
): Promise<EvidenceAuditResult> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    tools: [
      {
        name: 'audit_evidence',
        description: 'Audit the strength of evidence available for this chargeback dispute',
        input_schema: {
          type: 'object' as const,
          properties: {
            availableStrengths: {
              type: 'array',
              items: { type: 'string' },
              description: 'Specific strengths derived from the evidence the merchant has on hand',
            },
            missingEvidence: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  item: { type: 'string' },
                  importance: { type: 'string', enum: ['critical', 'important', 'helpful'] },
                },
                required: ['item', 'importance'],
              },
              description: 'Evidence the merchant should obtain to strengthen the case',
            },
            overallStrength: {
              type: 'string',
              enum: ['strong', 'moderate', 'weak'],
              description: 'Overall strength of the merchant\'s current evidence position',
            },
          },
          required: ['availableStrengths', 'missingEvidence', 'overallStrength'],
        },
      },
    ],
    tool_choice: { type: 'tool', name: 'audit_evidence' },
    messages: [
      {
        role: 'user',
        content: `You are a chargeback analyst. Audit the evidence for this ${classification.disputeType} dispute.

Merchant: ${input.merchantName} (${input.merchantCategory})
Transaction: $${input.transactionAmount} on ${input.transactionDate}
Customer's claim: ${input.disputeReason}

Evidence the merchant has:
${input.evidenceAvailable.length > 0 ? input.evidenceAvailable.map((e) => `- ${e}`).join('\n') : '- None specified'}
${input.additionalContext ? `\nAdditional context: ${input.additionalContext}` : ''}
Identify the strengths of available evidence, what critical evidence is missing, and the overall case strength.`,
      },
    ],
  })

  const toolBlock = response.content.find((b) => b.type === 'tool_use')
  if (!toolBlock || toolBlock.type !== 'tool_use') {
    throw new Error('Evidence auditor returned no structured output')
  }

  return EvidenceAuditResultSchema.parse(toolBlock.input)
}
