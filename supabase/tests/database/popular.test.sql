-- Proves the popular list counts recent views only, and that readers can't see the numbers.
-- Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into public.articles (id, slug, title, category_id) values
  ('00000000-0000-0000-0000-000000000001', 'test-popular-new', 'New',
    (select id from public.categories where slug = 'dsa')),
  ('00000000-0000-0000-0000-000000000002', 'test-popular-old', 'Old',
    (select id from public.categories where slug = 'dsa'));

insert into public.article_views (article_id, viewed_at) values
  ('00000000-0000-0000-0000-000000000001', now()),
  ('00000000-0000-0000-0000-000000000001', now() - interval '89 days'),
  ('00000000-0000-0000-0000-000000000001', now() - interval '91 days'),
  ('00000000-0000-0000-0000-000000000002', now() - interval '91 days');

set local role service_role;
select is(
  (select views from public.popular_articles
    where article_id = '00000000-0000-0000-0000-000000000001'),
  2, 'views from the last 90 days are counted');
select is_empty(
  $$ select 1 from public.popular_articles
    where article_id = '00000000-0000-0000-0000-000000000002' $$,
  'an article with only old views is left out');

set local role anon;
select throws_ok($$ select * from public.popular_articles $$, '42501', null,
  'anon cannot read view counts');
set local role authenticated;
select throws_ok($$ select * from public.popular_articles $$, '42501', null,
  'a signed-in reader cannot read view counts');
reset role;
select has_index('public', 'article_views', 'article_views_article_idx', 'views are indexed by article');

select * from finish();
rollback;
