alter table public.tire_sets add column description text;
alter table public.pad_sets add column description text;

create table public.inventory_numbers (
  workspace_id uuid references public.workspaces(id) on delete cascade,
  prefix text not null,
  last_number bigint not null,
  primary key (workspace_id,prefix)
);
alter table public.inventory_numbers enable row level security;
revoke all on public.inventory_numbers from public, anon, authenticated;

-- Preserve imported IDs and reserve their numbers. Existing records stay untouched.
insert into public.inventory_numbers
select workspace_id, split_part(code,'-',1), max(split_part(code,'-',2)::bigint)
from (
  select workspace_id, upper(business_id) code from public.pad_sets
  union all select workspace_id, upper(business_id) from public.tire_sets
) s where code ~ '^(T|FP|RP)-[0-9]{1,15}$'
group by 1,2;

create function public.number_inventory_set() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  code text := upper(new.business_id);
  series text;
  n bigint;
begin
  if code is not null and btrim(code) <> '' then
    if code ~ '^(T|FP|RP)-[0-9]{1,15}$' then
      insert into public.inventory_numbers as counters values
        (new.workspace_id,split_part(code,'-',1),split_part(code,'-',2)::bigint)
      on conflict (workspace_id,prefix) do update
        set last_number = greatest(counters.last_number,excluded.last_number);
    end if;
    return new;
  end if;
  if tg_table_name = 'tire_sets' then series := 'T';
  elsif new.axle = 'front' then series := 'FP';
  else series := 'RP';
  end if;
  insert into public.inventory_numbers as counters values (new.workspace_id,series,1)
  on conflict (workspace_id,prefix) do update set last_number = counters.last_number + 1
  returning last_number into n;
  new.business_id := series || '-' || lpad(n::text,greatest(4,length(n::text)),'0');
  return new;
end $$;
revoke all on function public.number_inventory_set() from public, anon, authenticated;
create trigger number_tires before insert or update of business_id on public.tire_sets
  for each row execute function public.number_inventory_set();
create trigger number_pads before insert or update of business_id on public.pad_sets
  for each row execute function public.number_inventory_set();
