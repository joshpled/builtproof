-- Dashboard aggregates in one SQL round-trip instead of pulling every jobs/
-- documents/payments row into the app and reducing in JS.
--
-- SECURITY INVOKER (the default): the function runs as the caller, so the existing
-- RLS policies scope every subquery to the caller's own org — no cross-tenant leak,
-- no need to reference auth_org_id() here.

create or replace function dashboard_stats()
returns json language sql stable security invoker set search_path = public as $$
  select json_build_object(
    'open_jobs', (
      select count(*) from jobs
      where status in ('lead','quoted','scheduled','in_progress')
    ),
    'outstanding', (
      select coalesce(sum(total),0) from documents
      where type = 'invoice' and status not in ('paid','void')
    ),
    'collected_lifetime', (
      select coalesce(sum(amount),0) from payments
    ),
    'collected_month', (
      select coalesce(sum(amount),0) from payments
      where paid_at >= date_trunc('month', now())
    ),
    'customer_count', (
      select count(*) from customers
    )
  );
$$;

revoke execute on function dashboard_stats() from public, anon;
grant execute on function dashboard_stats() to authenticated;
