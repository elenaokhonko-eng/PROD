-- Tests for 20261206120000_standards_scheme_statement_reviews.sql (U-7, approvals Part 6, C-1 and C-3, approved by
-- Elena on 1 Dec 2026). Synthetic data only; everything is rolled back.
-- Run after all migrations: psql -v ON_ERROR_STOP=1 -f scripts/sql/tests/test_standards_scheme_statement_reviews.sql
-- Covers: a card scheme statement counts for an edition only where its review against that edition is recorded, even
-- where the clauses are word for word the same; a review recorded afterwards counts; a reworded or retired review does
-- not; other statements still carry over identical wording as before.

BEGIN;

DO $$
DECLARE
  c_vec constant public.vector := array_fill(0.01::real, ARRAY[1536])::public.vector;
  c_sha constant text := repeat('b', 64);
  v_doc uuid;
  v_other uuid;
  v_e1 uuid;
  v_e2 uuid;
  v_e3 uuid;
  v_g1 uuid;
  v_g2 uuid;
  v_scheme uuid;
  v_plain uuid;
  v_rev integer;
BEGIN
  INSERT INTO public.standard_documents (document_key, title, publisher, binding_level, card_scheme, instrument_scope)
  VALUES ('test.scheme_rules', 'Synthetic scheme rules', 'Synthetic scheme', 'scheme_rule', 'visa', '{sg_card}')
  RETURNING id INTO v_doc;
  INSERT INTO public.standard_document_versions (document_id, version_label, effective_from, provenance)
  VALUES (v_doc, 'edition 1', '2025-01-01', 'publisher_site') RETURNING id INTO v_e1;
  INSERT INTO public.standard_clauses (version_id, clause_key, text_content, text_sha256, embedding, embedding_model)
  VALUES (v_e1, 'test.scheme_rules/1.1', 'Synthetic scheme condition.', '', c_vec, 'synthetic');

  INSERT INTO public.definition_statements (statement_key, framework, applies_to_instrument, text, clause_keys)
  VALUES ('test.scheme.condition', 'scheme', '{sg_card}', 'Synthetic scheme statement.', '{test.scheme_rules/1.1}')
  RETURNING id INTO v_scheme;
  INSERT INTO public.standard_dependant_reviews (version_id, statement_id, outcome, reviewed_by)
  VALUES (v_e1, v_scheme, 'unchanged', 'synthetic reviewer');
  UPDATE public.standard_document_versions
  SET status = 'verified', source_url = 'https://example.test/s1.pdf', snapshot_path = 'synthetic/s1.pdf',
      content_sha256 = c_sha, retrieved_at = now(), verified_by = 'synthetic reviewer', verified_at = now()
  WHERE id = v_e1;
  UPDATE public.definition_statements
  SET status = 'approved', approved_by = 'synthetic reviewer', approved_at = now(), clauses_as_of = '2025-03-01'
  WHERE id = v_scheme;

  -- Edition 2, word for word the same, verified without any review of the statement against it.
  INSERT INTO public.standard_document_versions (document_id, version_label, effective_from, provenance, supersedes_version_id)
  VALUES (v_doc, 'edition 2', '2025-07-01', 'publisher_site', v_e1) RETURNING id INTO v_e2;
  INSERT INTO public.standard_clauses (version_id, clause_key, text_content, text_sha256, embedding, embedding_model)
  VALUES (v_e2, 'test.scheme_rules/1.1', 'Synthetic scheme condition.', '', c_vec, 'synthetic');
  UPDATE public.standard_document_versions
  SET status = 'verified', source_url = 'https://example.test/s2.pdf', snapshot_path = 'synthetic/s2.pdf',
      content_sha256 = c_sha, retrieved_at = now(), verified_by = 'synthetic reviewer', verified_at = now()
  WHERE id = v_e2;

  IF NOT EXISTS (SELECT 1 FROM public.get_statement_as_of_v1('test.scheme.condition', '2025-03-01')) THEN
    RAISE EXCEPTION 'the reviewed edition does not print the statement';
  END IF;
  IF EXISTS (SELECT 1 FROM public.get_statement_as_of_v1('test.scheme.condition', '2025-08-01')) THEN
    RAISE EXCEPTION 'a statement not reviewed for this edition printed for it';
  END IF;
  IF EXISTS (SELECT 1 FROM public.get_statement_for_case_v1('test.scheme.condition', '2025-08-01', '2025-09-01')) THEN
    RAISE EXCEPTION 'the case lookup printed a statement not reviewed for the edition';
  END IF;

  -- The review recorded afterwards: the edition now prints it.
  INSERT INTO public.standard_dependant_reviews (version_id, statement_id, outcome, reviewed_by)
  VALUES (v_e2, v_scheme, 'unchanged', 'synthetic reviewer');
  SELECT revision INTO v_rev FROM public.get_statement_as_of_v1('test.scheme.condition', '2025-08-01');
  IF v_rev IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'a reviewed edition does not print the statement'; END IF;

  -- Edition 3, same words, reviewed as reworded: revision 1 does not print for it.
  INSERT INTO public.standard_document_versions (document_id, version_label, effective_from, provenance, supersedes_version_id)
  VALUES (v_doc, 'edition 3', '2026-01-01', 'publisher_site', v_e2) RETURNING id INTO v_e3;
  INSERT INTO public.standard_clauses (version_id, clause_key, text_content, text_sha256, embedding, embedding_model)
  VALUES (v_e3, 'test.scheme_rules/1.1', 'Synthetic scheme condition.', '', c_vec, 'synthetic');
  INSERT INTO public.standard_dependant_reviews (version_id, statement_id, outcome, reviewed_by)
  VALUES (v_e3, v_scheme, 'reworded', 'synthetic reviewer');
  UPDATE public.standard_document_versions
  SET status = 'verified', source_url = 'https://example.test/s3.pdf', snapshot_path = 'synthetic/s3.pdf',
      content_sha256 = c_sha, retrieved_at = now(), verified_by = 'synthetic reviewer', verified_at = now()
  WHERE id = v_e3;
  IF EXISTS (SELECT 1 FROM public.get_statement_as_of_v1('test.scheme.condition', '2026-02-01')) THEN
    RAISE EXCEPTION 'a statement reviewed as reworded printed for that edition';
  END IF;

  -- Any other statement still carries over identical wording without a new review, as before.
  INSERT INTO public.standard_documents (document_key, title, publisher, binding_level, applies_to, instrument_scope)
  VALUES ('test.plain', 'Synthetic guideline', 'Synthetic regulator', 'guideline', '{bank}', '{account_transfer}')
  RETURNING id INTO v_other;
  INSERT INTO public.standard_document_versions (document_id, version_label, effective_from, provenance)
  VALUES (v_other, 'v1', '2025-01-01', 'publisher_site') RETURNING id INTO v_g1;
  INSERT INTO public.standard_clauses (version_id, clause_key, text_content, text_sha256, embedding, embedding_model)
  VALUES (v_g1, 'test.plain/1', 'Synthetic duty.', '', c_vec, 'synthetic');
  UPDATE public.standard_document_versions
  SET status = 'verified', source_url = 'https://example.test/g1.pdf', snapshot_path = 'synthetic/g1.pdf',
      content_sha256 = c_sha, retrieved_at = now(), verified_by = 'synthetic reviewer', verified_at = now()
  WHERE id = v_g1;
  INSERT INTO public.definition_statements (statement_key, framework, applies_to_instrument, text, clause_keys)
  VALUES ('test.plain.duty', 'eupg', '{account_transfer}', 'Synthetic statement.', '{test.plain/1}')
  RETURNING id INTO v_plain;
  UPDATE public.definition_statements
  SET status = 'approved', approved_by = 'synthetic reviewer', approved_at = now(), clauses_as_of = '2025-03-01'
  WHERE id = v_plain;
  INSERT INTO public.standard_document_versions (document_id, version_label, effective_from, provenance, supersedes_version_id)
  VALUES (v_other, 'v2', '2025-07-01', 'publisher_site', v_g1) RETURNING id INTO v_g2;
  INSERT INTO public.standard_clauses (version_id, clause_key, text_content, text_sha256, embedding, embedding_model)
  VALUES (v_g2, 'test.plain/1', 'Synthetic duty.', '', c_vec, 'synthetic');
  UPDATE public.standard_document_versions
  SET status = 'verified', source_url = 'https://example.test/g2.pdf', snapshot_path = 'synthetic/g2.pdf',
      content_sha256 = c_sha, retrieved_at = now(), verified_by = 'synthetic reviewer', verified_at = now()
  WHERE id = v_g2;
  IF NOT EXISTS (SELECT 1 FROM public.get_statement_as_of_v1('test.plain.duty', '2025-08-01')) THEN
    RAISE EXCEPTION 'a statement that is not a scheme statement stopped carrying over';
  END IF;

  RAISE NOTICE 'standards scheme statement review tests passed';
END;
$$;

ROLLBACK;
