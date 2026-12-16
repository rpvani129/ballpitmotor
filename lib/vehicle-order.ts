type Vehicle = { name: string; status: string; business_id: string };
const byNumber = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function compareVehicles(a: Vehicle, b: Vehicle) {
  return Number(b.status === "active") - Number(a.status === "active")
    || byNumber.compare(a.business_id, b.business_id)
    || byNumber.compare(a.name, b.name);
}

export function vehicleFilterNames(events: { vehicles: Vehicle | null }[]) {
  const vehicles = events.flatMap(event => event.vehicles?.name ? [event.vehicles] : []);
  return [...new Set(vehicles.sort(compareVehicles).map(vehicle => vehicle.name))];
}
