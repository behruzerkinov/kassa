create table if not exists products (
  id text primary key,
  name text not null,
  price_cents integer not null,
  category text not null,
  stock integer not null default 0,
  archived integer not null default 0
);

create table if not exists sales (
  id text primary key,
  created_at integer not null,
  subtotal_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  method text not null,
  received_cents integer not null,
  change_cents integer not null
);

create table if not exists sale_items (
  sale_id text not null references sales(id) on delete cascade,
  name text not null,
  price_cents integer not null,
  qty integer not null
);

create table if not exists settings (
  key text primary key,
  value text not null
);
