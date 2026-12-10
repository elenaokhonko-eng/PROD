# FIDReC update: staging log, 10 December 2026

Operator: agent 1. Checker: the update session (agent 2). Runbook: `docs/release/fidrec-update-staging-runbook-2026-12-08.md`
at `d13be445`. Release commit `31340f7db3ff463ab9577688ad30cff3b95a6eed` (`31340f7d`), branch
`release/fidrec-update-2026-12-09-b`. Only the operator edits this file. Counts, versions, hashes and names only.

## Elena's checks before the move (10 Dec)

- Nightly staging backup: Elena, 10 Dec: "the nightly backup has run". The dashboard's date and time were not given.
- Usage warning on the staging organisation: not given.
- OpenAI limit left: not given.

## Setup — passed (10 Dec, SGT morning)

- `C:\guidebuoy-backups\fidrec-update-staging\release-31340f7d`: clone with `core.autocrlf=true`, detached at
  `31340f7db3ff463ab9577688ad30cff3b95a6eed`; `git status --porcelain` empty.
- `pnpm install --frozen-lockfile`: exit 0. A first attempt failed on a Windows file lock (`EBUSY` copying from the pnpm
  store) and was repeated once; the checkout stayed clean.
- Docker 29.6.1 with `postgres:17-alpine`; Supabase CLI 2.116.0; `STANDARDS_PDFTOTEXT` set.
- `HARBOR_PREVIEW_CONFIRM_SUPABASE_REF` = `yqqkkftfddxuxmpxwbcj`; the connection check passed: the connection is bound to
  the staging project. The connection string is in the process environment only.
- Not yet pulled: `denoland/deno:2.1.4` (step 6; the type check is run by the update session).

## Precondition 4 — passed

- Production's live commit, read from Render (Elena's go, 10 Dec): web `guidebuoy-prod-web` and worker
  `guidebuoy-prod-worker` both live on `af196a3d62ee1bc1bbe8bf75412cbcfc8bf7ac44` (deployed 9 Dec 10:32 and 10:34 UTC).
- `git cat-file -e` and `git merge-base --is-ancestor af196a3d… 31340f7d…`: both exit 0. **Contained.**

## Step 2 — the read-only count — passed

Run with `Invoke-StagingQuery` (psql in Docker, `postgres:17-alpine`), inside `begin transaction read only` and rolled
back; the output ends with `ROLLBACK`. First use of the Docker helper on staging: it reaches the same database as
Elena's SQL editor (10 and 175).

| regulatory_documents | regulatory_clauses | legacy_to_copy | misspelt_keys | both_spellings | n06_title_to_fix | n13_title_to_fix |
|---|---|---|---|---|---|---|
| 10 | 175 | 10 | 2 | 0 | 1 | 1 |

- 10 and 175 as expected; `both_spellings` 0, so the key repair cannot hit a duplicate.
- For step 3.4: `legacy_copied` must be 10; all four row repairs apply (two keys, both titles), so
  `misspelt_keys_left`, `n06_wrong_title_left` and `n13_wrong_title_left` must each be 0.
- Backup line: point in time not enabled (Elena, 9 Dec). Today's backup: see "Elena's checks" above.
