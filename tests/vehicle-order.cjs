const assert = require("node:assert/strict");
const { compareVehicles, vehicleFilterNames } = require("../lib/vehicle-order.ts");
const car = (name, business_id, status = "active") => ({ name, business_id, status });
const cars = [
  car("Ball Caddy", "VEH-005"), car("Sold", "VEH-000", "sold"),
  car("Later", "VEH-10"), car("Golf Ball", "VEH-001"),
  car("Retired", "VEH-009", "retired"), car("Cheese Ball", "VEH-2"),
];
const expected = ["Golf Ball", "Cheese Ball", "Ball Caddy", "Later", "Sold", "Retired"];
assert.deepEqual([...cars].sort(compareVehicles).map(v => v.name), expected);
const events = [...cars, null, cars[0]].map(vehicles => ({vehicles}));
assert.deepEqual(vehicleFilterNames(events), expected);
assert.equal(events[0].vehicles.name, "Ball Caddy");
console.log("Vehicle priority, numeric IDs and event filters passed.");
