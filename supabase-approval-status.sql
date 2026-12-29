-- Synchronize client review decisions with project status.
-- Run once in the Supabase SQL Editor after the existing migrations.
begin;
create or replace function public.sync_client_review_status()
returns trigger language plpgsql security definer set search_path = '' as $$
declare project_uuid uuid;
begin
  if TG_TABLE_NAME = 'client_concepts' then
    update public.client_projects set status = 'Awaiting Approval' where id = NEW.project_id;
  else
    select project_id into project_uuid from public.client_concepts where id = NEW.concept_id;
    update public.client_projects
    set status = case when NEW.decision = 'approved' then 'Approved' else 'Changes Requested' end
    where id = project_uuid;
  end if;
  return NEW;
end;
$$;
revoke all on function public.sync_client_review_status() from public;
drop trigger if exists sync_review_decision on public.client_approvals;
create trigger sync_review_decision after insert or update of decision on public.client_approvals
for each row execute function public.sync_client_review_status();
drop trigger if exists sync_new_concept on public.client_concepts;
create trigger sync_new_concept after insert on public.client_concepts
for each row execute function public.sync_client_review_status();
commit;
