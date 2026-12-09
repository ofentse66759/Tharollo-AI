-- Additional workflow and evidence tables; apply after 001_izwi_core.sql.
create table if not exists campuses(id uuid primary key default gen_random_uuid(),university_id uuid not null references universities(id),name text not null,unique(university_id,name));
create table if not exists departments(id uuid primary key default gen_random_uuid(),university_id uuid references universities(id),name text not null,stakeholder_type text,created_at timestamptz not null default now());
create table if not exists grievance_attachments(id uuid primary key default gen_random_uuid(),grievance_id uuid not null references grievances(id) on delete cascade,storage_key text not null,media_type text,size_bytes bigint,uploaded_by uuid references profiles(id),created_at timestamptz not null default now());
create table if not exists action_plans(id uuid primary key default gen_random_uuid(),grievance_id uuid not null references grievances(id) on delete cascade,title text not null,owner_department uuid references departments(id),created_by uuid references profiles(id),created_at timestamptz not null default now());
create table if not exists resolutions(id uuid primary key default gen_random_uuid(),grievance_id uuid not null references grievances(id) on delete cascade,outcome text not null,confirmed_by_student boolean,confirmed_at timestamptz,created_at timestamptz not null default now());
create table if not exists student_feedback(id uuid primary key default gen_random_uuid(),grievance_id uuid not null references grievances(id) on delete cascade,student_id uuid references profiles(id),satisfied boolean not null,comment text,created_at timestamptz not null default now());
create table if not exists notifications(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id),grievance_id uuid references grievances(id) on delete cascade,channel text not null default 'in_app',body text not null,read_at timestamptz,delivered_at timestamptz,created_at timestamptz not null default now());
create table if not exists historical_protest_events(id bigserial primary key,event_cluster_id text,university_id uuid references universities(id),event_date date,event_year integer,validation_status text,source_record_id bigint references historical_cleaned_records(id),source_url text,unique(event_cluster_id,university_id));
create table if not exists historical_grievances(id bigserial primary key,event_id bigint references historical_protest_events(id),category text,description text,source_url text,validation_status text);
create table if not exists historical_property_damage(id bigserial primary key,event_id bigint references historical_protest_events(id),university_id uuid references universities(id),damage_cost_reported numeric,damage_cost_2025 numeric,cost_scope text,cost_counts_for_event boolean,imputed boolean not null default false,source_url text);
create table if not exists historical_stakeholder_responses(id bigserial primary key,event_id bigint references historical_protest_events(id),stakeholder text,intervention_type text,response_delay_days_reported numeric,resolution_status text,source_url text);
create table if not exists source_evidence(id bigserial primary key,source_url text,title text,source_name text,publication_date date,accessed_at timestamptz,validation_status text,created_at timestamptz not null default now());
create table if not exists model_evaluations(id uuid primary key default gen_random_uuid(),model_name text not null,method text not null,metrics jsonb not null,split_method text,created_at timestamptz not null default now());
create table if not exists operational_alerts(id uuid primary key default gen_random_uuid(),reason text not null,evidence jsonb not null,stakeholder text,next_action text not null,review_status text not null default 'Needs review',generated_at timestamptz not null default now(),reviewed_by uuid references profiles(id));
create table if not exists whatsapp_messages(id uuid primary key default gen_random_uuid(),provider_message_id text not null unique,consent_at timestamptz not null,encrypted_sender_ref text,grievance_id uuid references grievances(id),processing_status text not null,received_at timestamptz not null default now());
create index if not exists event_cluster_idx on historical_protest_events(event_cluster_id);
create index if not exists historical_damage_scope_idx on historical_property_damage(cost_scope,cost_counts_for_event,imputed);
create index if not exists notification_user_created_idx on notifications(user_id,created_at desc);
create or replace function public.can_read_grievance(_case_id uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from grievances g where g.id=_case_id and (
   g.reporter_id=auth.uid()
   or exists(select 1 from grievance_participants p where p.grievance_id=g.id and p.user_id=auth.uid())
   or exists(select 1 from stakeholder_assignments a where a.grievance_id=g.id and a.owner_id=auth.uid())
   or (not g.confidential and exists(select 1 from user_roles r where r.user_id=auth.uid() and r.role in ('src','management','admin') and (r.university_id is null or r.university_id=g.university_id)))
   or (g.confidential and exists(select 1 from user_roles r where r.user_id=auth.uid() and r.role in ('support','admin')))
 ))
$$;
alter table grievance_attachments enable row level security; alter table action_tasks enable row level security; alter table notifications enable row level security; alter table historical_raw_records enable row level security; alter table historical_cleaned_records enable row level security; alter table whatsapp_messages enable row level security;
create policy own_notifications_read on notifications for select using(user_id=auth.uid());
create policy own_attachments_read on grievance_attachments for select using(exists(select 1 from grievances g where g.id=grievance_id and (g.reporter_id=auth.uid() or exists(select 1 from grievance_participants p where p.grievance_id=g.id and p.user_id=auth.uid()))));
-- All remaining tables default-deny browser roles; access is granted only by explicit policy.
alter table universities enable row level security; alter table campuses enable row level security; alter table departments enable row level security;
alter table stakeholder_assignments enable row level security; alter table stakeholder_responses enable row level security; alter table action_plans enable row level security;
alter table grievance_status_history enable row level security; alter table resolutions enable row level security; alter table student_feedback enable row level security;
alter table source_evidence enable row level security; alter table model_evaluations enable row level security; alter table operational_alerts enable row level security;
alter table historical_protest_events enable row level security; alter table historical_grievances enable row level security; alter table historical_property_damage enable row level security; alter table historical_stakeholder_responses enable row level security; alter table audit_logs enable row level security;
create policy university_reference_authenticated on universities for select using(auth.role()='authenticated');
create policy campus_reference_authenticated on campuses for select using(auth.role()='authenticated');
create policy department_reference_authenticated on departments for select using(auth.role()='authenticated');
create policy historical_events_authenticated on historical_protest_events for select using(auth.role()='authenticated');
create policy historical_grievances_authenticated on historical_grievances for select using(auth.role()='authenticated');
create policy historical_damage_authenticated on historical_property_damage for select using(auth.role()='authenticated');
create policy historical_responses_authenticated on historical_stakeholder_responses for select using(auth.role()='authenticated');
create policy source_evidence_authenticated on source_evidence for select using(auth.role()='authenticated');
create policy own_feedback_read on student_feedback for select using(student_id=auth.uid());
create policy own_feedback_insert on student_feedback for insert with check(student_id=auth.uid());
create policy own_audit_read on audit_logs for select using(actor_id=auth.uid());
create policy case_assignments_read on stakeholder_assignments for select using(can_read_grievance(grievance_id));
create policy case_responses_read on stakeholder_responses for select using(can_read_grievance(grievance_id) and (student_visible or exists(select 1 from user_roles r where r.user_id=auth.uid() and r.role in ('src','management','admin','support'))));
create policy case_tasks_read on action_tasks for select using(can_read_grievance(grievance_id));
create policy case_status_read on grievance_status_history for select using(can_read_grievance(grievance_id));
create policy case_resolution_read on resolutions for select using(can_read_grievance(grievance_id));
create policy case_plans_read on action_plans for select using(can_read_grievance(grievance_id));
create policy case_management_write_task on action_tasks for all using(can_read_grievance(grievance_id) and exists(select 1 from user_roles r join grievances g on g.id=action_tasks.grievance_id where r.user_id=auth.uid() and r.role in ('management','src','admin') and (r.university_id is null or r.university_id=g.university_id))) with check(can_read_grievance(grievance_id) and exists(select 1 from user_roles r join grievances g on g.id=action_tasks.grievance_id where r.user_id=auth.uid() and r.role in ('management','src','admin') and (r.university_id is null or r.university_id=g.university_id)));
create policy case_management_write_response on stakeholder_responses for insert with check(can_read_grievance(grievance_id) and exists(select 1 from user_roles r join grievances g on g.id=stakeholder_responses.grievance_id where r.user_id=auth.uid() and r.role in ('management','src','admin','support') and (r.university_id is null or r.university_id=g.university_id)));
create policy case_management_write_status on grievance_status_history for insert with check(can_read_grievance(grievance_id) and exists(select 1 from user_roles r join grievances g on g.id=grievance_status_history.grievance_id where r.user_id=auth.uid() and r.role in ('management','src','admin') and (r.university_id is null or r.university_id=g.university_id)));
create policy case_resolution_insert on resolutions for insert with check(can_read_grievance(grievance_id));
-- Raw imports, model evaluation, operational alert administration and WhatsApp content
-- remain service-role-only until an institution assigns explicit administrator policies.
