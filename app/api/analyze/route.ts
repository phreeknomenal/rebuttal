import { NextRequest } from 'next/server'
import { AnalyzeRequestSchema } from '@/lib/schemas'
import { classifyDispute } from '@/lib/agents/classifier'
import { auditEvidence } from '@/lib/agents/evidence-auditor'
import { scoreWin } from '@/lib/agents/win-scorer'
import { draftResponse } from '@/lib/agents/response-drafter'

export async function POST(request: NextRequest) {
  const parsed = AnalyzeRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return Response.json({ error: 'Invalid request', issues: parsed.error.issues }, { status: 400 })
  }
  const { model, ...input } = parsed.data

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
        const { result: classification, usage: classifierUsage } = await classifyDispute(input, model)
        send('step', { step: 'classifier', status: 'done', result: classification, usage: classifierUsage })

        send('step', { step: 'evidence', status: 'running' })
        const { result: evidenceAudit, usage: evidenceUsage } = await auditEvidence(input, classification, model)
        send('step', { step: 'evidence', status: 'done', result: evidenceAudit, usage: evidenceUsage })

        send('step', { step: 'scorer', status: 'running' })
        const { result: winScore, usage: scorerUsage } = await scoreWin(input, classification, evidenceAudit, model)
        send('step', { step: 'scorer', status: 'done', result: winScore, usage: scorerUsage })

        send('step', { step: 'drafter', status: 'running' })
        let draftLetter = ''
        const drafter = draftResponse(input, classification, evidenceAudit, winScore, model)
        let chunk = await drafter.next()
        while (!chunk.done) {
          draftLetter += chunk.value
          send('draft_chunk', { text: chunk.value })
          chunk = await drafter.next()
        }
        send('step', { step: 'drafter', status: 'done', usage: chunk.value })

        send('complete', { model, classification, evidenceAudit, winScore, draftLetter })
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
