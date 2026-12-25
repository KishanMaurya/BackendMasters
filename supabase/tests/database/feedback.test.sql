-- Proves readers can neither write nor read feedback directly, and that admins can read it.
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'reader@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';

insert into public.articles (id, slug, title, category_id) values
  ('00000000-0000-0000-0000-000000000001', 'test-feedback', 'Feedback',
    (select id from public.categories where slug = 'dsa'));

insert into public.article_feedback (article_id, helpful, reason) values
  ('00000000-0000-0000-0000-000000000001', true, null),
  ('00000000-0000-0000-0000-000000000001', false, 'unclear'),
  ('00000000-0000-0000-0000-000000000001', false, 'incorrect');

select throws_ok(
  $$ insert into public.article_feedback (article_id, helpful, reason)
     values ('00000000-0000-0000-0000-000000000001', true, 'unclear') $$,
  '23514', null, 'a yes has no reason'
);
select throws_ok(
  $$ insert into public.article_feedback (article_id, helpful, reason)
     values ('00000000-0000-0000-0000-000000000001', false, 'anything a reader types') $$,
  '23514', null, 'reasons come from the list'
);

set local role anon;
select throws_ok(
  $$ insert into public.article_feedback (article_id, helpful)
     values ('00000000-0000-0000-0000-000000000001', true) $$,
  '42501', null, 'visitors cannot write feedback directly'
);
select throws_ok($$ select * from public.article_feedback $$, '42501', null, 'visitors cannot read it');
select throws_ok(
  $$ select * from public.article_feedback_summary $$,
  '42501', null, 'visitors cannot read the summary'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is_empty($$ select 1 from public.article_feedback $$, 'a reader sees no feedback');
select is_empty($$ select 1 from public.article_feedback_summary $$, 'nor any in the summary');

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select results_eq(
  $$ select helpful, not_helpful, unclear, incorrect, other
     from public.article_feedback_summary where slug = 'test-feedback' $$,
  $$ values (1, 2, 1, 1, 0) $$,
  'an admin sees the counts'
);
select throws_ok(
  $$ delete from public.article_feedback $$,
  '42501', null, 'even an admin cannot remove answers'
);

select * from finish();
rollback;
