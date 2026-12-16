-- Interview questions get an experience level and cited sources, and lose difficulty.
--
-- Junior, mid and senior say who a question is for, which is what someone practising needs to
-- filter by. Easy, medium and hard stay on DSA problems and articles. Existing rows are mapped
-- easy to junior, medium to mid and hard to senior.

create type public.experience_level as enum ('junior', 'mid', 'senior');

alter table public.interview_questions add column level public.experience_level;

update public.interview_questions
set level = case difficulty
  when 'easy' then 'junior'
  when 'medium' then 'mid'
  else 'senior'
end::public.experience_level;

alter table public.interview_questions
  alter column level set not null,
  alter column level set default 'mid';

-- Each source is {"title": "...", "url": "https://..."}, at most 10 of them.
alter table public.interview_questions
  add column sources jsonb not null default '[]'::jsonb,
  add constraint interview_questions_sources_shape check (
    jsonb_typeof(sources) = 'array'
    and jsonb_array_length(sources) <= 10
    and not jsonb_path_exists(
      sources,
      '$[*] ? (@.type() != "object" || !exists(@.title) || !exists(@.url) || @.title.type() != "string" || @.url.type() != "string" || !(@.url like_regex "^https?://"))'
    )
  );

-- "random" is now a route, alongside "slugs" and "facets".
alter table public.interview_questions
  drop constraint interview_questions_slug_not_reserved,
  add constraint interview_questions_slug_not_reserved
    check (slug not in ('slugs', 'facets', 'random'));

-- Search no longer reads the difficulty of questions, so it is replaced before the column goes.
create or replace function public.search_content(
  p_query text,
  p_category text default null,
  p_tag text default null,
  p_limit integer default 12,
  p_offset integer default 0
)
returns table (
  kind text,
  slug text,
  title text,
  description text,
  category_slug text,
  category_name text,
  difficulty public.difficulty_level,
  rank real,
  total bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with query as (
    select websearch_to_tsquery('english'::regconfig, p_query) as value
  ),
  hits as (
    select 'article' as kind, a.slug, a.title, a.description, c.slug as category_slug,
           c.name as category_name, a.difficulty, ts_rank(a.search, query.value) as rank
    from public.articles a
    join public.categories c on c.id = a.category_id
    cross join query
    where a.status = 'published'
      and a.search @@ query.value
      and (p_category is null or c.slug = p_category)
      and (p_tag is null or exists (
        select 1 from public.article_tags at
        join public.tags t on t.id = at.tag_id
        where at.article_id = a.id and t.slug = p_tag
      ))
    union all
    select 'problem', p.slug, p.title, p.problem_statement, c.slug, c.name, p.difficulty,
           ts_rank(p.search, query.value)
    from public.dsa_problems p
    join public.categories c on c.id = p.category_id
    cross join query
    where p.status = 'published'
      and p.search @@ query.value
      and p_tag is null
      and (p_category is null or c.slug = p_category)
    union all
    select 'question', q.slug, q.title, q.short_answer, c.slug, c.name, null::public.difficulty_level,
           ts_rank(q.search, query.value)
    from public.interview_questions q
    join public.categories c on c.id = q.category_id
    cross join query
    where q.status = 'published'
      and q.search @@ query.value
      and p_tag is null
      and (p_category is null or c.slug = p_category)
  )
  select hits.kind, hits.slug, hits.title, hits.description, hits.category_slug,
         hits.category_name, hits.difficulty, hits.rank, count(*) over () as total
  from hits
  order by hits.rank desc, hits.title, hits.slug
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
$$;

alter table public.interview_questions drop column difficulty;

create index interview_questions_level_idx on public.interview_questions (level)
  where status = 'published';
