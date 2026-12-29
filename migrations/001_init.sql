create table if not exists statements (
  id text primary key,
  vault_label text not null,
  statement_json text not null,
  head_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists statements_created_at_idx on statements (created_at desc);
