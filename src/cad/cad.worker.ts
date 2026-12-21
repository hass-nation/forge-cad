/// <reference lib="webworker" />

import type { DesignGraph } from './designGraph'
import { evaluateDesignGraph, type EvaluationSession } from './evaluateDesignGraph'
import { OpenCascadeKernel } from './openCascadeKernel'

type NativeShape = { delete(): void }
type EvaluateRequest = { id: string; type: 'evaluate'; graph: DesignGraph }
type DisposeRequest = { id: string; type: 'dispose' }
type WorkerRequest = EvaluateRequest | DisposeRequest

const sessions = new Map<string, EvaluationSession<NativeShape>>()
let kernelPromise: ReturnType<typeof OpenCascadeKernel.create> | undefined

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data

  if (request.type === 'dispose') {
    sessions.get(request.id)?.dispose()
    sessions.delete(request.id)
    self.postMessage({ id: request.id, type: 'disposed' })
    return
  }

  try {
    sessions.get(request.id)?.dispose()
    sessions.delete(request.id)

    kernelPromise ??= OpenCascadeKernel.create()
    const kernel = await kernelPromise
    const evaluation = evaluateDesignGraph(request.graph, kernel)

    if (!evaluation.ok) {
      self.postMessage({ id: request.id, type: 'error', error: evaluation })
      return
    }

    sessions.set(request.id, evaluation)
    self.postMessage({
      id: request.id,
      type: 'evaluated',
      hash: evaluation.hash,
      // Triangulation and transferable mesh buffers are the next kernel increment.
      capabilities: { exactBrep: true, mesh: false, step: false },
    })
  } catch (cause) {
    self.postMessage({
      id: request.id,
      type: 'error',
      error: {
        code: 'worker_error',
        message: cause instanceof Error ? cause.message : 'CAD worker failed',
      },
    })
  }
}
