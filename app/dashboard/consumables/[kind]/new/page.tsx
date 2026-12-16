import { compareVehicles } from "@/lib/vehicle-order";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ConsumableForm from "../../ConsumableForm";

export default async function NewConsumablePage({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<Record<string, string>> }) {
  const { kind } = await params; const query = await searchParams;
  if (kind !== "tires" && kind !== "pads") notFound();
  const supabase = await createClient();
  const { data: vehicles } = await supabase.from("vehicles").select("id,name,business_id,status").eq("status", "active");
  const { data: source } = query.copy
    ? await supabase.from(kind === "tires" ? "tire_sets" : "pad_sets").select("*").eq("id", query.copy).single()
    : { data: null };
  if (query.copy && !source) notFound();
  const preset = source ? {
    vehicle_id: source.vehicle_id, axle: source.axle, manufacturer: source.manufacturer,
    model: source.model, size: source.size, compound: source.compound, description: source.description,
  } : { vehicle_id: query.vehicle, axle: query.axle === "rear" ? "rear" : "front" };
  return <main className="dashboard-main"><Link className="back-link" href={`/dashboard/consumables?tab=${kind}`}>← Tires + pads</Link><section className="page-title compact-title"><p className="eyebrow">NEW INVENTORY</p><h1>Add {kind === "tires" ? "tire" : "pad"} set</h1><p>{source ? "Specifications copied. This set starts available with zero sessions." : "A new ID will be assigned automatically."}</p></section>{query.error && <p className="alert">That set could not be saved. Check the required fields.</p>}<ConsumableForm preset={preset} kind={kind} vehicles={(vehicles ?? []).sort(compareVehicles)} /></main>;
}
