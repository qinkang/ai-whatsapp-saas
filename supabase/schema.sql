-- 多租户基础表
create table if not exists tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

create table if not exists branches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  name text not null,
  timezone text default 'Asia/Shanghai',
  created_at timestamptz default now()
);

create table if not exists users (
  id uuid primary key,
  tenant_id uuid references tenants(id) on delete cascade,
  role text check (role in ('platform','owner','manager','agent')) default 'agent',
  branch_ids uuid[] default '{}',
  created_at timestamptz default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  phone text not null,
  name text,
  created_at timestamptz default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  contact_id uuid references contacts(id) on delete cascade,
  session_token text,
  status text default 'open',
  created_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete cascade,
  external_message_id text,
  direction text check (direction in ('inbound','outbound')),
  sender text,
  recipient text,
  content text,
  is_ai boolean default false,
  status text default 'pending',
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

create table if not exists conversions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete cascade,
  session_token text,
  type text check (type in ('trial_booked','payment_captured','other')),
  amount numeric,
  currency text default 'CNY',
  source_message_id uuid references messages(id),
  attribution_source text,
  created_at timestamptz default now()
);

-- 文档与向量
create extension if not exists vector;
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references tenants(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  title text not null,
  content text,
  tags text[] default '{}',
  created_at timestamptz default now()
);

create table if not exists document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  tenant_id uuid references tenants(id) on delete cascade,
  branch_id uuid references branches(id) on delete cascade,
  chunk text,
  embedding vector(1536),
  embedding_model text default 'text-embedding-3-small',
  created_at timestamptz default now()
);
create index if not exists idx_document_chunks_embedding on document_chunks using ivfflat (embedding vector_cosine_ops) with (lists=100);

-- RAG 日志与反馈
create table if not exists rag_logs (
  id bigint generated always as identity primary key,
  tenant_id uuid references tenants(id),
  branch_id uuid references branches(id),
  conversation_id uuid references conversations(id),
  message_id uuid references messages(id),
  hit_ratio numeric,
  latency_ms integer,
  used_docs uuid[],
  model_version text,
  created_at timestamptz default now()
);

create table if not exists model_feedback (
  id bigint generated always as identity primary key,
  rag_log_id bigint references rag_logs(id) on delete cascade,
  conversion_id uuid references conversions(id),
  success boolean,
  notes text,
  created_at timestamptz default now()
);

-- 事件日志视图，供监控使用
create or replace view v_events as
select tenant_id, branch_id, 'message' as type, created_at from messages
union all
select tenant_id, branch_id, 'conversion' as type, created_at from conversions
union all
select tenant_id, branch_id, 'rag' as type, created_at from rag_logs;

-- RLS 策略
alter table tenants enable row level security;
alter table branches enable row level security;
alter table users enable row level security;
alter table contacts enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table conversions enable row level security;
alter table documents enable row level security;
alter table document_chunks enable row level security;
alter table rag_logs enable row level security;
alter table model_feedback enable row level security;

create policy tenants_self on tenants using (auth.jwt() ->> 'role' = 'platform');
create policy branches_by_tenant on branches using (tenant_id = auth.jwt() ->> 'tenant_id');
create policy users_by_tenant on users using (tenant_id = auth.jwt() ->> 'tenant_id' or auth.jwt() ->> 'role' = 'platform');
create policy contacts_by_scope on contacts using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy conversations_by_scope on conversations using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy messages_by_scope on messages using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy conversions_by_scope on conversions using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy documents_by_scope on documents using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy document_chunks_by_scope on document_chunks using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy rag_logs_by_scope on rag_logs using (tenant_id = auth.jwt() ->> 'tenant_id' and branch_id = any(string_to_array(auth.jwt() ->> 'branch_ids', ',')::uuid[]));
create policy model_feedback_by_scope on model_feedback using (exists(select 1 from rag_logs r where r.id = rag_log_id and r.tenant_id = auth.jwt() ->> 'tenant_id'));

-- 事件记录函数
create or replace function log_event(event_type text, payload jsonb, conversation uuid)
returns void language plpgsql security definer as $$
begin
  insert into messages (id, tenant_id, branch_id, conversation_id, direction, content, metadata)
  select gen_random_uuid(), c.tenant_id, c.branch_id, conversation, 'outbound', event_type, payload
  from conversations c where c.id = conversation;
end;$$;

