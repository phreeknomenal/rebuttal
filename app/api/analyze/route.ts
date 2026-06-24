import { NextRequest } from 'next/server'
import { DisputeInputSchema } from '@/lib/schemas'
import { classifyDispute } from '@/lib/agents/classifier'
import { auditEvidence } from '@/lib/agents/evidence-auditor'
import { scoreWin } from '@/lib/agents/win-scorer'
import { draftResponse } from '@/lib/agents/response-drafter'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const input = DisputeInputSchema.parse(body)

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        )
      }

      try {
        send('step', { step: 'classifier', status: 'running' })
        const classification = await classifyDispute(input)
        send('step', { step: 'classifier', status: 'done', result: classification })

        send('step', { step: 'evidence', status: 'running' })
        const evidenceAudit = await auditEvidence(input, classification)
        send('step', { step: 'evidence', status: 'done', result: evidenceAudit })

        send('step', { step: 'scorer', status: 'running' })
        const winScore = await scoreWin(input, classification, evidenceAudit)
        send('step', { step: 'scorer', status: 'done', result: winScore })

        send('step', { step: 'drafter', status: 'running' })
        let draftLetter = ''
        for await (const chunk of draftResponse(input, classification, evidenceAudit, winScore)) {
          draftLetter += chunk
          send('draft_chunk', { text: chunk })
        }
        send('step', { step: 'drafter', status: 'done' })

        send('complete', { classification, evidenceAudit, winScore, draftLetter })
      } catch (error) {
        send('error', {
          message: error instanceof Error ? error.message : 'Analysis failed',
        })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
