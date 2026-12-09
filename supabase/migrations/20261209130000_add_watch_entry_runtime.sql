-- Minutes watched for the entry: the film's runtime, the episode's, or the
-- whole season's. Filled from TMDB on insert, backfilled from Réglages.
alter table public.watch_entries add column runtime_minutes integer;
