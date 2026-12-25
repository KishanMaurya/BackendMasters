-- Proves the shared rate-limit counters count correctly and are closed to everyone but the API.
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select is((select allowed from public.rate_limit_hit('test-key', 2, 60000)), true, 'allows the first hit');
select is((select allowed from public.rate_limit_hit('test-key', 2, 60000)), true, 'allows up to the limit');
select ok(
  (select not allowed and retry_after_seconds between 1 and 60
     from public.rate_limit_hit('test-key', 2, 60000)),
  'refuses past the limit and says how long to wait'
);
select is(
  (select allowed from public.rate_limit_hit('other-key', 2, 60000)),
  true,
  'keeps keys apart'
);

-- A window that has ended starts afresh, and pruning removes it.
update public.rate_limit_windows set reset_at = now() - interval '1 second' where key = 'test-key';
select is(
  (select allowed from public.rate_limit_hit('test-key', 2, 60000)),
  true,
  'starts a new window once the old one ends'
);
update public.rate_limit_windows set reset_at = now() - interval '1 second' where key = 'other-key';
select is(public.rate_limit_prune(), 1, 'prunes only windows that have ended');

set local role anon;
select throws_ok(
  $$ select * from public.rate_limit_hit('x', 1, 1000) $$,
  '42501', null, 'visitors cannot count hits'
);
select throws_ok(
  $$ select * from public.rate_limit_windows $$,
  '42501', null, 'visitors cannot read the counters'
);

set local role authenticated;
select throws_ok(
  $$ select public.rate_limit_prune() $$,
  '42501', null, 'signed-in users cannot prune'
);
select throws_ok(
  $$ delete from public.rate_limit_windows $$,
  '42501', null, 'signed-in users cannot touch the counters'
);

select * from finish();
rollback;
