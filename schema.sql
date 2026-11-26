-- KOMPAK: skema database Supabase idempotensial (bisa dijalankan berulang kali tanpa error).
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text not null default '',
  role text not null default 'siswa',
  created_at timestamptz default now()
);

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('siswa','guru','admin'));

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null, code text not null unique,
  created_at timestamptz default now()
);

create table if not exists public.class_members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null unique references public.profiles(id) on delete cascade,
  joined_at timestamptz default now()
);

create table if not exists public.questionnaire_responses (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  answers jsonb not null, updated_at timestamptz default now()
);

create table if not exists public.unit_progress (
  student_id uuid references public.profiles(id) on delete cascade,
  unit int check (unit between 1 and 5),
  answers jsonb not null, completed boolean not null default true,
  updated_at timestamptz default now(),
  primary key (student_id, unit)
);

create table if not exists public.reflections (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  answers jsonb not null, updated_at timestamptz default now()
);

create table if not exists public.student_feedback (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  teacher_name text not null default '',
  message text not null,
  created_at timestamptz default now()
);

-- Keamanan: Akun baru dari pendaftaran umum SELALU dipaksa menjadi siswa
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''), 'siswa')
  on conflict (id) do update set
    email = excluded.email,
    full_name = case when excluded.full_name <> '' then excluded.full_name else profiles.full_name end;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fungsi bantu peran dan kepemilikan kelas
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create or replace function public.is_teacher() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role in ('guru','admin')) $$;

create or replace function public.owns_class(cid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from classes where id = cid and (teacher_id = auth.uid() or public.is_admin())) $$;

create or replace function public.in_class(cid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from class_members where class_id = cid and student_id = auth.uid()) $$;

create or replace function public.teaches_student(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from class_members m join classes c on c.id = m.class_id
                 where m.student_id = sid and (c.teacher_id = auth.uid() or public.is_admin())) $$;

-- Siswa bergabung kelas lewat kode
create or replace function public.join_class(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare cid uuid; cname text;
begin
  if not exists(select 1 from profiles where id = auth.uid() and role = 'siswa') then
    raise exception 'Hanya siswa yang dapat bergabung ke kelas.'; end if;
  select id, name into cid, cname from classes where code = upper(trim(p_code));
  if cid is null then raise exception 'Kode kelas tidak ditemukan.'; end if;
  insert into class_members(class_id, student_id) values (cid, auth.uid())
    on conflict (student_id) do update set class_id = excluded.class_id, joined_at = now();
  return cname;
end $$;
revoke execute on function public.join_class(text) from anon, public;
grant execute on function public.join_class(text) to authenticated;

-- Fungsi administrator untuk mengubah peran akun
create or replace function public.admin_set_role(p_user_id uuid, p_role text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Hanya administrator yang diizinkan.'; end if;
  if p_role not in ('siswa','guru','admin') then raise exception 'Peran tidak valid.'; end if;
  update public.profiles set role = p_role where id = p_user_id;
end $$;

create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Hanya administrator yang diizinkan.'; end if;
  if p_user_id = auth.uid() then raise exception 'Tidak dapat menghapus akun sendiri.'; end if;
  delete from auth.users where id = p_user_id;
end $$;

revoke execute on function public.admin_set_role(uuid, text) from anon, public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
revoke execute on function public.admin_delete_user(uuid) from anon, public;
grant execute on function public.admin_delete_user(uuid) to authenticated;
-- Catatan: pembuatan akun Guru BK dilakukan aplikasi lewat signup native Supabase,
-- lalu perannya diubah memakai admin_set_role(). Tidak ada fungsi pembuat user manual.

-- Fungsi administrator dan Guru BK untuk reset kata sandi akun
create or replace function public.reset_user_password(p_identifier text, p_new_password text)
returns text
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  v_raw text := lower(trim(coalesce(p_identifier, '')));
  v_uid uuid;
  v_role text;
  v_name text;
  v_email text;
begin
  if not public.is_teacher() then
    raise exception 'Hanya Administrator atau Guru BK yang diizinkan.';
  end if;
  if v_raw = '' then
    raise exception 'Masukkan NIS atau email akun terlebih dahulu.';
  end if;
  if length(coalesce(p_new_password, '')) < 6 then
    raise exception 'Kata sandi baru minimal 6 karakter.';
  end if;

  if v_raw ~ '^[0-9]{3,20}$' then
    select id, role, full_name, email into v_uid, v_role, v_name, v_email
    from public.profiles
    where email in ('siswa_' || v_raw || '@kompak.online', v_raw || '@siswa.kompak.id')
    limit 1;
  else
    if not public.is_admin() then
      raise exception 'Guru BK hanya dapat mereset kata sandi siswa menggunakan NIS.';
    end if;
    select id, role, full_name, email into v_uid, v_role, v_name, v_email
    from public.profiles
    where lower(email) = v_raw
    limit 1;
  end if;

  if v_uid is null then
    raise exception 'Akun tidak ditemukan. Periksa kembali NIS atau email yang dimasukkan.';
  end if;
  if v_role = 'admin' then
    raise exception 'Tidak dapat mereset kata sandi akun Administrator dari menu ini.';
  end if;

  if not public.is_admin() then
    if v_role <> 'siswa' or not public.teaches_student(v_uid) then
      raise exception 'Siswa dengan NIS tersebut tidak berada di kelas bimbingan Anda.';
    end if;
  else
    if v_role not in ('siswa', 'guru') then
      raise exception 'Peran akun tidak valid untuk reset kata sandi.';
    end if;
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_new_password, extensions.gen_salt('bf')),
      updated_at = now()
  where id = v_uid;

  return coalesce(nullif(trim(v_name), ''), v_email);
end $$;

revoke execute on function public.reset_user_password(text, text) from anon, public;
grant execute on function public.reset_user_password(text, text) to authenticated;

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.questionnaire_responses enable row level security;
alter table public.unit_progress enable row level security;
alter table public.reflections enable row level security;
alter table public.student_feedback enable row level security;

-- profiles policies
drop policy if exists p_sel on public.profiles;
create policy p_sel on public.profiles for select to authenticated
  using (id = auth.uid() or public.teaches_student(id) or public.is_admin());

drop policy if exists p_upd on public.profiles;
create policy p_upd on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists p_del on public.profiles;
create policy p_del on public.profiles for delete to authenticated
  using (public.is_admin());

-- classes policies
drop policy if exists c_sel on public.classes;
create policy c_sel on public.classes for select to authenticated
  using (teacher_id = auth.uid() or public.in_class(id) or public.is_admin());

drop policy if exists c_ins on public.classes;
create policy c_ins on public.classes for insert to authenticated
  with check ((teacher_id = auth.uid() and public.is_teacher()) or public.is_admin());

drop policy if exists c_del on public.classes;
create policy c_del on public.classes for delete to authenticated
  using (teacher_id = auth.uid() or public.is_admin());

-- class_members policies
drop policy if exists m_sel on public.class_members;
create policy m_sel on public.class_members for select to authenticated
  using (student_id = auth.uid() or public.owns_class(class_id) or public.is_admin());

-- jawaban siswa policies
do $$ declare t text; begin
  foreach t in array array['questionnaire_responses','unit_progress','reflections'] loop
    execute format('drop policy if exists %I on public.%I', t||'_sel', t);
    execute format('drop policy if exists %I on public.%I', t||'_ins', t);
    execute format('drop policy if exists %I on public.%I', t||'_upd', t);
    execute format('create policy %I on public.%I for select to authenticated using (student_id = auth.uid() or public.teaches_student(student_id) or public.is_admin())', t||'_sel', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (student_id = auth.uid())', t||'_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid())', t||'_upd', t);
  end loop;
end $$;

-- feedback guru ke siswa policies
drop policy if exists fb_sel on public.student_feedback;
create policy fb_sel on public.student_feedback for select to authenticated
  using (student_id = auth.uid() or teacher_id = auth.uid() or public.teaches_student(student_id) or public.is_admin());

drop policy if exists fb_ins on public.student_feedback;
create policy fb_ins on public.student_feedback for insert to authenticated
  with check ((teacher_id = auth.uid() and public.teaches_student(student_id)) or public.is_admin());

drop policy if exists fb_del on public.student_feedback;
create policy fb_del on public.student_feedback for delete to authenticated
  using (teacher_id = auth.uid() or public.is_admin());

-- Menjadikan akun sebagai Administrator di SQL Editor:
--   update public.profiles set role = 'admin', full_name = 'Fahri Arifin' where email = 'fahri.arifin@kompak.online';
