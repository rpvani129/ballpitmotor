import Link from "next/link";
import { createPadSet, createTireSet, updatePadSet, updateTireSet } from "@/app/actions";
import type { Asset } from "./ConsumablesClient";

type Vehicle = { id: string; name: string };

export default function ConsumableForm({ kind, vehicles, asset, preset }: { kind: "tires" | "pads"; vehicles: Vehicle[]; asset?: Asset; preset?: Partial<Asset> }) {
  const values = asset ?? preset;
  const isTire = kind === "tires";
  const action = asset ? (isTire ? updateTireSet : updatePadSet) : (isTire ? createTireSet : createPadSet);
  return <form className="event-form record-form" action={action}>
    {asset && <input type="hidden" name="id" value={asset.id} />}
    <section className="form-section">
      <div className="form-section-number">01</div><div className="form-section-copy"><p className="eyebrow">ASSIGNMENT</p><h2>{asset?.business_id ?? "ID assigned on save"}</h2></div>
      <div className="form-grid">
        <label>Vehicle<select name="vehicle_id" defaultValue={values?.vehicle_id ?? ""} required><option value="">Select vehicle</option>{vehicles.map(vehicle => <option value={vehicle.id} key={vehicle.id}>{vehicle.name}</option>)}</select></label>
        <label>Description<input name="description" defaultValue={values?.description ?? ""} placeholder="Practice set, Nationals scrubs…" /></label>
        {!isTire && <label>Axle<select name="axle" disabled={!!asset} defaultValue={values?.axle ?? "front"}><option value="front">Front</option><option value="rear">Rear</option></select></label>}
        {asset && <label>Status<select name="status" defaultValue={asset.status}><option value="active">Active</option><option value="retired">Retired</option><option value="sold">Sold</option></select></label>}
        <label className="setting-toggle span-2"><input name="is_current" type="checkbox" defaultChecked={values?.is_current ?? false} /> Currently installed on vehicle<small>Choosing this removes the current flag from the other {isTire ? "tire set" : "pad set on this axle"}.</small></label>
      </div>
    </section>
    <section className="form-section">
      <div className="form-section-number">02</div><div className="form-section-copy"><p className="eyebrow">SPECIFICATION</p><h2>Description</h2></div>
      <div className="form-grid">
        <label>Manufacturer<input name="manufacturer" defaultValue={values?.manufacturer ?? ""} required /></label><label>Model<input name="model" defaultValue={values?.model ?? ""} required /></label>
        {isTire && <label>Size<input name="size" defaultValue={values?.size ?? ""} /></label>}<label>Compound<input name="compound" defaultValue={values?.compound ?? ""} /></label>
        <label>Purchased<input name="purchased_on" type="date" defaultValue={values?.purchased_on ?? ""} /></label><label>Previous sessions<input name="starting_sessions" type="number" min="0" defaultValue={values?.starting_sessions ?? 0} /></label>
        <label className="span-2">Notes<textarea name="notes" rows={4} defaultValue={values?.notes ?? ""} /></label>
      </div>
    </section>
    <div className="form-submit"><Link className="button ghost light" href={`/dashboard/consumables?tab=${kind}`}>Cancel</Link><button className="button primary large">{asset ? "Save changes" : `Add ${isTire ? "tire" : "pad"} set`}</button></div>
  </form>;
}
