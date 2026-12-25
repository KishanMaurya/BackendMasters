-- "Was this article helpful?" Answers are a yes or no and, for no, a reason from a fixed list.
-- There's no free text and nothing about the reader, so there's nothing personal to look after.

create table public.article_feedback (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  helpful boolean not null,
  reason text check (reason in ('unclear', 'incomplete', 'incorrect', 'level', 'other')),
  created_at timestamptz not null default now(),
  constraint article_feedback_reason_is_for_no check (reason is null or not helpful)
);

create index article_feedback_article_idx on public.article_feedback (article_id);

-- Like views: written only by the API's server key, and readable by admins.
alter table public.article_feedback enable row level security;
revoke all on public.article_feedback from public, anon, authenticated;
grant select on public.article_feedback to authenticated;
grant select, insert on public.article_feedback to service_role;

create policy article_feedback_admin_read on public.article_feedback
  for select to authenticated using ((select public.is_admin()));

-- One row for each article with feedback. It runs as whoever asks, so the policy above applies.
create view public.article_feedback_summary with (security_invoker = true) as
select
  a.id as article_id,
  a.slug,
  a.title,
  count(*) filter (where f.helpful)::integer as helpful,
  count(*) filter (where not f.helpful)::integer as not_helpful,
  count(*) filter (where f.reason = 'unclear')::integer as unclear,
  count(*) filter (where f.reason = 'incomplete')::integer as incomplete,
  count(*) filter (where f.reason = 'incorrect')::integer as incorrect,
  count(*) filter (where f.reason = 'level')::integer as level,
  count(*) filter (where f.reason = 'other')::integer as other
from public.article_feedback f
join public.articles a on a.id = f.article_id
group by a.id;

revoke all on public.article_feedback_summary from public, anon, authenticated;
grant select on public.article_feedback_summary to authenticated;
