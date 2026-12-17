-- The curriculum: numbered modules, each an ordered list of articles taught as lessons.

create table public.curriculum_modules (
  id uuid primary key default gen_random_uuid(),
  -- Shown as "Module 01" and used for ordering. One module per number.
  position smallint not null unique check (position between 1 and 99),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 400),
  -- The track it belongs to, which gives it an illustration.
  category_id uuid not null references public.categories (id) on delete restrict,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint curriculum_modules_published_needs_date
    check (status <> 'published' or published_at is not null)
);

-- An article is a lesson in at most one module, so "Lesson 2 of 3" has one meaning.
create table public.curriculum_lessons (
  module_id uuid not null references public.curriculum_modules (id) on delete cascade,
  article_id uuid not null unique references public.articles (id) on delete cascade,
  position smallint not null check (position between 1 and 50),
  primary key (module_id, article_id),
  unique (module_id, position)
);

create trigger curriculum_modules_set_updated_at before update on public.curriculum_modules
  for each row execute function public.set_updated_at();
create trigger curriculum_modules_set_published_at before insert or update on public.curriculum_modules
  for each row execute function public.set_published_at();

-- RLS, following the pattern in 20261104120200_rls.sql: revoke, then grant back explicitly.
alter table public.curriculum_modules enable row level security;
alter table public.curriculum_lessons enable row level security;

revoke all on public.curriculum_modules, public.curriculum_lessons from anon, authenticated;
grant select on public.curriculum_modules, public.curriculum_lessons to anon, authenticated;
grant insert, update, delete on public.curriculum_modules, public.curriculum_lessons to authenticated;

create policy curriculum_modules_public_read on public.curriculum_modules
  for select to anon, authenticated
  using (status = 'published' and published_at <= now());
create policy curriculum_modules_admin_read on public.curriculum_modules
  for select to authenticated using ((select public.is_admin()));
create policy curriculum_modules_admin_insert on public.curriculum_modules
  for insert to authenticated with check ((select public.is_admin()));
create policy curriculum_modules_admin_update on public.curriculum_modules
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy curriculum_modules_admin_delete on public.curriculum_modules
  for delete to authenticated using ((select public.is_admin()));

-- A lesson is visible when both its module and its article are. The subqueries run under the
-- caller's RLS, so a draft article in a published module stays hidden.
create policy curriculum_lessons_read on public.curriculum_lessons
  for select to anon, authenticated
  using (
    exists (select 1 from public.curriculum_modules m where m.id = module_id)
    and exists (select 1 from public.articles a where a.id = article_id)
  );
create policy curriculum_lessons_admin_insert on public.curriculum_lessons
  for insert to authenticated with check ((select public.is_admin()));
create policy curriculum_lessons_admin_update on public.curriculum_lessons
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy curriculum_lessons_admin_delete on public.curriculum_lessons
  for delete to authenticated using ((select public.is_admin()));

create index curriculum_modules_category_idx on public.curriculum_modules (category_id);

-- Saves a module and its lessons in one transaction. Like save_article, it runs as the caller,
-- leaves the status alone, and refuses to overwrite a newer save.
create function public.save_curriculum_module(
  p_id uuid,
  p_expected_updated_at timestamptz,
  p_position smallint,
  p_slug text,
  p_title text,
  p_description text,
  p_category_id uuid,
  p_article_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_taken text;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can change the curriculum' using errcode = '42501';
  end if;

  if cardinality(p_article_ids) > 50 then
    raise exception 'A module can have at most 50 lessons' using errcode = 'BM422';
  end if;
  if cardinality(p_article_ids) <> (select count(distinct x) from unnest(p_article_ids) x) then
    raise exception 'An article is listed twice' using errcode = 'BM422';
  end if;

  if p_id is null then
    insert into public.curriculum_modules (position, slug, title, description, category_id)
    values (p_position, p_slug, p_title, p_description, p_category_id)
    returning id into v_id;
  else
    update public.curriculum_modules
    set position = p_position,
        slug = p_slug,
        title = p_title,
        description = p_description,
        category_id = p_category_id
    where id = p_id and updated_at = p_expected_updated_at
    returning id into v_id;

    if v_id is null then
      if exists (select 1 from public.curriculum_modules where id = p_id) then
        raise exception 'The module changed since it was opened' using errcode = 'BM409';
      end if;
      raise exception 'Module not found' using errcode = 'BM404';
    end if;
  end if;

  select format('"%s" is already a lesson in module %s', a.title, m.position)
  into v_taken
  from public.curriculum_lessons l
  join public.articles a on a.id = l.article_id
  join public.curriculum_modules m on m.id = l.module_id
  where l.article_id = any (p_article_ids) and l.module_id <> v_id
  limit 1;
  if v_taken is not null then
    raise exception '%', v_taken using errcode = 'BM422';
  end if;

  delete from public.curriculum_lessons where module_id = v_id;
  insert into public.curriculum_lessons (module_id, article_id, position)
  select v_id, article_id, ordinality
  from unnest(p_article_ids) with ordinality as lesson (article_id, ordinality);

  return v_id;
end;
$$;

revoke all on function public.save_curriculum_module(
  uuid, timestamptz, smallint, text, text, text, uuid, uuid[]
) from public, anon;
grant execute on function public.save_curriculum_module(
  uuid, timestamptz, smallint, text, text, text, uuid, uuid[]
) to authenticated;
