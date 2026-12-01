-- U-7 (approvals Part 6, C-1; approved by Elena, 1 Dec 2026). Applying this to any hosted database is a separate go.
--
-- A statement is read for a date when every clause it rests on is, on that date, in the wording recorded for it. For a
-- card scheme statement that is not enough: an edition with identical clauses would take the statement without anyone
-- having read it against that edition. A scheme statement now also needs a recorded 'unchanged' review against the
-- edition each clause is read from. Every other statement carries over identical wording as before.
--
-- Only the function's condition changes: same name, columns, ownership and grants.

CREATE OR REPLACE FUNCTION public.get_statement_as_of_v1(p_statement_key text, p_on_date date)
RETURNS TABLE (
  statement_id uuid, statement_key text, revision integer, framework text, applies_to_instrument text[], text text,
  clause_keys text[], clauses_as_of date, approved_by text, approved_at timestamptz
)
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT s.id, s.statement_key, s.revision, s.framework, s.applies_to_instrument, s.text, s.clause_keys,
    s.clauses_as_of, s.approved_by, s.approved_at
  FROM public.definition_statements s
  WHERE s.statement_key = p_statement_key
    AND s.status = 'approved'
    AND NOT EXISTS (
      SELECT 1 FROM unnest(s.clause_keys) k
      WHERE NOT EXISTS (
        SELECT 1 FROM public.get_clause_as_of_v1(k, p_on_date) c
        JOIN public.definition_statement_clauses l
          ON l.statement_id = s.id AND l.clause_key = c.clause_key AND l.text_sha256 = c.text_sha256
        WHERE s.framework <> 'scheme'
          OR EXISTS (
            SELECT 1 FROM public.standard_dependant_reviews r
            WHERE r.statement_id = s.id AND r.version_id = c.version_id AND r.outcome = 'unchanged'
          )
      )
    )
  ORDER BY s.revision DESC
  LIMIT 1
$$;
