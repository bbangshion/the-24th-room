export function workerTask<Request, Reply>(worker: Worker, request: Request, signal: AbortSignal, timeout: number, transfer: Transferable[] = []) {
  return new Promise<Reply>((resolve, reject) => {
    const end = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      worker.terminate()
    }
    const abort = () => { end(); reject(signal.reason ?? new DOMException('Aborted', 'AbortError')) }
    const fail = (error: unknown) => { end(); reject(error) }
    const timer = setTimeout(() => fail(new Error('Worker timed out')), timeout)
    if (signal.aborted) { abort(); return }
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = (event: MessageEvent<Reply>) => { end(); resolve(event.data) }
    worker.onerror = () => fail(new Error('Worker unavailable'))
    worker.onmessageerror = () => fail(new Error('Invalid worker reply'))
    try { worker.postMessage(request, transfer) }
    catch (error) { fail(error) }
  })
}
