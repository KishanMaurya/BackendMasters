-- Proves who can see and change the curriculum. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

-- Fixtures, created as the privileged test role.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'curriculum-admin@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'curriculum-reader@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';

insert into public.articles (id, slug, title, category_id, status, published_at) values
  ('00000000-0000-0000-0000-0000000000c1', 'cur-live-1', 'Live one',
    (select id from public.categories where slug = 'hld'), 'published', now() - interval '1 hour'),
  ('00000000-0000-0000-0000-0000000000c2', 'cur-live-2', 'Live two',
    (select id from public.categories where slug = 'hld'), 'published', now() - interval '1 hour'),
  ('00000000-0000-0000-0000-0000000000c3', 'cur-draft', 'Draft lesson',
    (select id from public.categories where slug = 'hld'), 'draft', null);

insert into public.curriculum_modules (id, position, slug, title, category_id, status) values
  ('00000000-0000-0000-0000-0000000000e1', 91, 'cur-published', 'Published module',
    (select id from public.categories where slug = 'hld'), 'published'),
  ('00000000-0000-0000-0000-0000000000e2', 92, 'cur-draft-module', 'Draft module',
    (select id from public.categories where slug = 'hld'), 'draft');

insert into public.curriculum_lessons (module_id, article_id, position) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1', 1),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c3', 2),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c2', 1);

-- Structure
select ok(
  (select published_at is not null from public.curriculum_modules
   where id = '00000000-0000-0000-0000-0000000000e1'),
  'publishing a module stamps its date'
);
select throws_ok(
  $$ insert into public.curriculum_lessons (module_id, article_id, position) values
     ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c1', 2) $$,
  '23505', null, 'an article is a lesson in one module only'
);
select throws_ok(
  $$ insert into public.curriculum_modules (position, slug, title, category_id) values
     (91, 'cur-same-number', 'Same number', (select id from public.categories where slug = 'hld')) $$,
  '23505', null, 'module numbers are unique'
);

-- Visitors
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is(
  (select array_agg(slug order by slug) from public.curriculum_modules where slug like 'cur-%'),
  array['cur-published'], 'visitors see published modules only'
);
select is(
  (select array_agg(article_id::text) from public.curriculum_lessons
   where module_id = '00000000-0000-0000-0000-0000000000e1'),
  array['00000000-0000-0000-0000-0000000000c1'], 'a draft article is not a visible lesson'
);
select is_empty(
  $$ select 1 from public.curriculum_lessons where module_id = '00000000-0000-0000-0000-0000000000e2' $$,
  'lessons of a draft module are hidden'
);
select throws_ok(
  $$ insert into public.curriculum_modules (position, slug, title, category_id) values
     (93, 'cur-anon', 'Nope', (select id from public.categories where slug = 'hld')) $$,
  '42501', null, 'visitors cannot create modules'
);
select throws_ok(
  $$ select public.save_curriculum_module(null, null, 93::smallint, 'cur-anon', 'Nope', '',
       (select id from public.categories where slug = 'hld'), '{}') $$,
  '42501', null, 'visitors cannot call the save function'
);

-- A signed-in reader
set local role authenticated;
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000b1"}', true);

select throws_ok(
  $$ select public.save_curriculum_module(null, null, 93::smallint, 'cur-reader', 'Nope', '',
       (select id from public.categories where slug = 'hld'), '{}') $$,
  '42501', null, 'readers cannot save modules'
);
update public.curriculum_modules set title = 'Changed' where slug = 'cur-published';
delete from public.curriculum_lessons where module_id = '00000000-0000-0000-0000-0000000000e1';
select set_config('request.jwt.claims',
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000a1"}', true);
select is(
  (select title from public.curriculum_modules where slug = 'cur-published'),
  'Published module', 'readers cannot rename a module'
);
select is(
  (select count(*)::int from public.curriculum_lessons
   where module_id = '00000000-0000-0000-0000-0000000000e1'),
  2, 'readers cannot remove lessons'
);

-- The administrator
select is(
  (select count(*)::int from public.curriculum_modules where slug like 'cur-%'),
  2, 'administrators see draft modules'
);

select lives_ok(
  $$ select public.save_curriculum_module(
       '00000000-0000-0000-0000-0000000000e1',
       (select updated_at from public.curriculum_modules where id = '00000000-0000-0000-0000-0000000000e1'),
       91::smallint, 'cur-published', 'Renamed', 'About it',
       (select id from public.categories where slug = 'hld'),
       array['00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000c1']::uuid[]) $$,
  'administrators save a module and its lessons'
);
select is(
  (select array_agg(article_id::text order by position) from public.curriculum_lessons
   where module_id = '00000000-0000-0000-0000-0000000000e1'),
  array['00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000c1'],
  'lessons are stored in the order given'
);
select throws_ok(
  $$ select public.save_curriculum_module(
       '00000000-0000-0000-0000-0000000000e1', '2000-01-01', 91::smallint, 'cur-published',
       'Stale', '', (select id from public.categories where slug = 'hld'), '{}') $$,
  'BM409', null, 'a stale save is refused'
);
select throws_ok(
  $$ select public.save_curriculum_module(
       '00000000-0000-0000-0000-0000000000e1',
       (select updated_at from public.curriculum_modules where id = '00000000-0000-0000-0000-0000000000e1'),
       91::smallint, 'cur-published', 'Renamed', '',
       (select id from public.categories where slug = 'hld'),
       array['00000000-0000-0000-0000-0000000000c2']::uuid[]) $$,
  'BM422', '"Live two" is already a lesson in module 92',
  'an article in another module is refused, by name'
);
select throws_ok(
  $$ select public.save_curriculum_module(
       '00000000-0000-0000-0000-0000000000e1',
       (select updated_at from public.curriculum_modules where id = '00000000-0000-0000-0000-0000000000e1'),
       91::smallint, 'cur-published', 'Renamed', '',
       (select id from public.categories where slug = 'hld'),
       array['00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1']::uuid[]) $$,
  'BM422', 'An article is listed twice', 'an article listed twice is refused'
);

select * from finish();
rollback;
