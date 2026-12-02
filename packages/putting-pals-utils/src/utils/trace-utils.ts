import { type Span, SpanStatusCode, trace } from "@opentelemetry/api";

const tracer = trace.getTracer("@putting-pals/putting-pals-utils");

/**
 * Runs `fn` inside an active span, so the spans it creates (database queries,
 * outgoing fetches) nest under it. A failure marks the span as an error and is
 * rethrown. A no-op when no OpenTelemetry SDK is registered.
 */
export function withSpan<T>(
  name: string,
  attributes: Record<string, string | number | boolean>,
  fn: (span: Span) => Promise<T>,
): Promise<T> {
  return tracer.startActiveSpan(name, { attributes }, async (span) => {
    try {
      return await fn(span);
    } catch (err) {
      span.recordException(err instanceof Error ? err : String(err));
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: err instanceof Error ? err.message : String(err),
      });
      throw err;
    } finally {
      span.end();
    }
  });
}

/**
 * Exports buffered spans. Jobs end with `process.exit()`, which skips the
 * SDK's own `beforeExit` flush, so call this first or the run's spans are lost.
 */
export async function flushTraces(): Promise<void> {
  const provider = trace.getTracerProvider() as {
    getDelegate?: () => { forceFlush?: () => Promise<void> };
  };
  try {
    await provider.getDelegate?.().forceFlush?.();
  } catch (err) {
    // biome-ignore lint/suspicious/noConsole: error logging
    console.error("Failed to flush traces", err);
  }
}
