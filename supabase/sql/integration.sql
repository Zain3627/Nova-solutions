-- Website <-> pipeline integration (NOVA-TACTICAL-ANALYSIS docs/integration):
-- the pressing tables keep the half (1 or 2) each press happened in, as the
-- pipeline writes it (Tactical_analysis/pressing.py); the report uses it.
--
-- Safe to re-run.

alter table public.pressing_engagements add column if not exists half smallint check (half in (1, 2));
alter table public.pressing_chains      add column if not exists half smallint check (half in (1, 2));
