-- Security hardening: SECURITY DEFINER functions were exposed via PostgREST RPC.
-- Trigger functions never need to be callable by API roles.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_document_number() from public, anon, authenticated;

-- auth_org_id() is used inside RLS policies, so the authenticated role must keep
-- EXECUTE. Anon/public do not need it. (Remaining linter WARN here is expected.)
revoke execute on function public.auth_org_id() from public, anon;
grant execute on function public.auth_org_id() to authenticated;
