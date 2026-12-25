-- The most read articles lately. Older views still count towards the dashboard's total, but not
-- here, or the first articles published would stay on top for good.

create view public.popular_articles with (security_invoker = true) as
select article_id, count(*)::integer as views, max(viewed_at) as last_viewed_at
from public.article_views
where viewed_at > now() - interval '90 days'
group by article_id;

-- Only the API's server key reads this. The website is told the order, never the numbers.
revoke all on public.popular_articles from public, anon, authenticated;
grant select on public.popular_articles to service_role;
