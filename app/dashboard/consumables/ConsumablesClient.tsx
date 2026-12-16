"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { changeInventoryStatus, deleteConsumable } from "@/app/actions";
import DeleteRecordButton from "../DeleteRecordButton";
export type Asset = {
  id: string; description: string | null; business_id: string; vehicle_id: string; manufacturer: string; model: string;
  size?: string | null; compound: string | null; axle?: string; purchased_on: string | null;
  starting_sessions: number | null; status: string; notes: string | null;
  is_current: boolean;
  vehicles: { name: string } | null; loggedSessions: number; totalSessions: number;
};

type Vehicle = { id: string; name: string; status: string };
const base = "/dashboard/consumables";
const key = "grid.inventory.vehicle";
const title = (item: Asset) => item.description || [item.manufacturer, item.model].join(" ");

function Row({ item }: { item: Asset }) {
  const kind = item.axle ? "pads" : "tires";
  const active = item.status === "active";
  const fields = { asset_id: item.id, kind };
  const filter = new URLSearchParams({
    [item.axle ? "pad_set_id" : "tire_set_id"]: item.id,
    consumable: item.business_id,
  });
  return <article className="stock-row">
    <div>
      <strong>{title(item)}</strong>
      <small>{[item.description && [item.manufacturer, item.model].join(" "), item.size,
        item.compound, !active && (item.axle ? item.axle + " pads" : "Tires"), item.business_id].filter(Boolean).join(" · ")}</small>
    </div>
    <span className={active && item.is_current ? "on-car" : ""}>{!active ? item.status : item.is_current ? "Installed" : "Available"}</span>
    <Link href={`/dashboard?${filter}`} title={`${item.loggedSessions} logged + ${item.starting_sessions ?? 0} previous`}>
      {item.totalSessions} sessions ↗
    </Link>
    <details>
      <summary>Actions</summary>
      <div className="stock-actions">
        {active && !item.is_current && <DeleteRecordButton action={changeInventoryStatus} fields={{ ...fields, intent: "install" }} label="Install" className="button primary compact-button" confirmMessage={`Install ${item.business_id} on ${item.vehicles?.name}? The previous set will become available.`} />}
        <Link href={`${base}/${kind}/${item.id}/edit`}>Edit</Link>
        <Link href={`${base}/${kind}/new?copy=${item.id}`}>Duplicate</Link>
        {active && <DeleteRecordButton action={changeInventoryStatus} fields={{ ...fields, intent: "retire" }} label="Retire" className="button ghost compact-button" confirmMessage={`Retire ${item.business_id}? Its history will be kept.`} />}
        <DeleteRecordButton action={deleteConsumable} fields={fields} confirmMessage={`Delete ${item.business_id}? Sets assigned to events cannot be deleted.`} />
      </div>
    </details>
  </article>;
}

function Inventory({ vehicle, tires, pads }: { vehicle: Vehicle; tires: Asset[]; pads: Asset[] }) {
  const groups = [
    { label: "Tires", axle: "", sets: tires },
    { label: "Front pads", axle: "front", sets: pads.filter(x => x.axle === "front") },
    { label: "Rear pads", axle: "rear", sets: pads.filter(x => x.axle === "rear") },
  ];
  const archived = [...tires, ...pads].filter(x => x.status !== "active");
  return <>
    <div className="stock-summary">
      {groups.map(({ label, sets }) => {
        const set = sets.find(x => x.is_current && x.status === "active");
        return <div key={label}><p className="eyebrow">{label} · Installed</p>
          <strong>{set ? title(set) : "None installed"}</strong>
          {set && <small>{set.business_id} · {set.totalSessions} sessions</small>}
        </div>;
      })}
    </div>
    {groups.map(({ label, axle, sets }) => {
      const active = sets.filter(x => x.status === "active").sort((a,b) =>
        Number(b.is_current) - Number(a.is_current) || b.totalSessions - a.totalSessions);
      return <section key={label} className="stock-section">
        <header><h3>{label} ({active.length})</h3>
          {vehicle.status === "active" && <Link className="button primary compact-button" href={`${base}/${axle ? "pads" : "tires"}/new?vehicle=${vehicle.id}&axle=${axle}`}>+ Add {label.toLowerCase()}</Link>}
        </header>
        {active.map(item => <Row key={item.id} item={item} />)}
        {!active.length && <small>No active sets</small>}
      </section>;
    })}
    {!!archived.length && <details className="stock-section"><summary>Retired / sold ({archived.length})</summary>
      {archived.map(item => <Row key={item.id} item={item} />)}
    </details>}
  </>;
}

export default function ConsumablesClient({ initialVehicle, vehicles, tires, pads }: { initialVehicle?: string; vehicles: Vehicle[]; tires: Asset[]; pads: Asset[] }) {
  const cars = vehicles.filter(v => v.status === "active" || [...tires, ...pads].some(x => x.vehicle_id === v.id));
  const [choice, setChoice] = useState(initialVehicle || "");
  useEffect(() => {
    try { if (initialVehicle) localStorage.setItem(key, initialVehicle); setChoice(initialVehicle || localStorage.getItem(key) || ""); } catch { /* Storage disabled */ }
  }, [initialVehicle]);
  const selected = cars.some(v => v.id === choice) ? choice : "all";
  if (!cars.length) return <Link href="/dashboard/vehicles">Add a vehicle to start tracking sets →</Link>;
  return <div className="stock">
    <nav aria-label="Inventory by car">
      {[{ id: "all", name: "All vehicles" }, ...cars].map(v =>
        <button key={v.id} aria-pressed={selected === v.id} onClick={() => {
          setChoice(v.id);
          try { localStorage.setItem(key, v.id); } catch { /* Storage disabled */ }
        }}>{v.name}</button>)}
    </nav>
    {cars.filter(v => selected === "all" || selected === v.id).map(v => {
      const own = (x: Asset) => x.vehicle_id === v.id;
      const content = <Inventory vehicle={v} tires={tires.filter(own)} pads={pads.filter(own)} />;
      return selected === "all"
        ? <details className="section-block" key={v.id}><summary>{v.name} · {[...tires, ...pads].filter(x => own(x) && x.status === "active").length} active sets</summary>{content}</details>
        : <section className="section-block" key={v.id}><h2>{v.name}</h2>{content}</section>;
    })}
  </div>;
}
