import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import type { z } from 'zod'

export const anthropic = new Anthropic()

interface StructuredRequest<S extends z.ZodType> {
  step: string
  model: string
  schema: S
  prompt: string
}

// Structured outputs instead of a forced tool call: newer models (Sonnet 5.5,
// Opus 5.5) reject tool_choice "tool", and one mechanism across models keeps
// eval comparisons fair.
export async function runStructured<S extends z.ZodType>({
  step,
  model,
  schema,
  prompt,
}: StructuredRequest<S>): Promise<z.infer<S>> {
  const response = await anthropic.messages.parse({
    model,
    max_tokens: 16000,
    messages: [{ role: 'user', content: prompt }],
    output_config: { format: zodOutputFormat(schema) },
  })

  if (response.stop_reason === 'refusal') {
    throw new Error(`${step} was declined by the model`)
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error(`${step} hit the output token limit`)
  }

  return schema.parse(response.parsed_output)
}
