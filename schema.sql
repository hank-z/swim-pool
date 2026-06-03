create table students (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  phone text default '',
  remaining_classes integer default 0,
  created_at timestamptz default now()
);

create table class_logs (
  id uuid default gen_random_uuid() primary key,
  student_id uuid references students(id) on delete cascade,
  type text not null check (type in ('add', 'deduct')),
  amount integer not null check (amount > 0),
  note text default '',
  created_at timestamptz default now()
);

create index idx_class_logs_student_id on class_logs(student_id);
