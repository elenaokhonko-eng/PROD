// What the case analysis asks the model to send back (run_case_extract_v4). With 11 files the reply outgrew its cap and
// the call failed as "malformed JSON" (staging, 29 Nov 2026): the model was repeating a list the server already holds.

/** The template without the list of files, which the server sets itself, so the reply does not grow with them. */
export function templateForModel<T extends { evidence_status: Record<string, unknown> }>(template: T) {
  const { documents_present: _list, ...status } = template.evidence_status;
  return { ...template, evidence_status: status };
}

/** The provider says it stopped because the reply reached its cap. */
export function cutOffAtCap(payload: unknown): boolean {
  const reply = payload as { status?: string; incomplete_details?: { reason?: string } } | null;
  return reply?.status === "incomplete" && reply.incomplete_details?.reason === "max_output_tokens";
}
