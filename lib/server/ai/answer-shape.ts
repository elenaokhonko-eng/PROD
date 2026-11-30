// Why a document's reading can come back with no payments is not yet known (29 Nov 2026). This describes such an answer
// by its size and why the model stopped; nothing from the document or the answer itself.

type ModelResponse = { status?: string; incomplete_details?: { reason?: string } | null; usage?: { output_tokens?: number } | null }

export function emptyAnswerShape(schemaName: string, parsed: unknown, response: unknown, rawText: string) {
  if (schemaName !== "facts_document") return null
  const payments = (parsed as { transactions?: unknown } | null)?.transactions
  if (Array.isArray(payments) && payments.length) return null
  const { status, incomplete_details, usage } = (response ?? {}) as ModelResponse
  return {
    status: status ?? null,
    stopReason: incomplete_details?.reason ?? null,
    outputTokens: usage?.output_tokens ?? null,
    outputChars: rawText.length,
  }
}
