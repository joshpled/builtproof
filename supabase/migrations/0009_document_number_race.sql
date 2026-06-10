-- Fix the per-org document-numbering race.
--
-- The original set_document_number() did `select max(number)+1`. Two documents
-- inserted for the same org concurrently could read the same max and get the same
-- number — and invoice numbers are financial identifiers, so collisions matter.
--
-- Fix: take a per-org transaction-scoped advisory lock before computing the next
-- number. Concurrent inserts for the SAME org serialize on this lock; the second
-- waits until the first commits, so its max() sees the committed row. Inserts for
-- different orgs use different lock keys and never block each other. No schema or
-- data change — purely additive, safe on the shared database.

create or replace function set_document_number()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.number is null or new.number = 0 then
    -- Serialize numbering within this org (held until commit).
    perform pg_advisory_xact_lock(hashtext('document_number:' || new.org_id::text));
    select coalesce(max(number),0)+1 into new.number from documents where org_id = new.org_id;
  end if;
  return new;
end $$;
