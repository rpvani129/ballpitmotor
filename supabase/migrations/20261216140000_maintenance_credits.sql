-- Allow signed invoice amounts and individual credits. Keep mileage checks intact.
alter table public.maintenance_record_items
  drop constraint if exists maintenance_record_items_line_amount_check;
alter table public.maintenance_records
  drop constraint if exists maintenance_records_cost_check;
