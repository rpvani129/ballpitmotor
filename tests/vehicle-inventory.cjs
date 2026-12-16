const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
const fs = require("node:fs");
function render(component, props) {
  const source = fs.readFileSync("app/dashboard/consumables/" + component + ".tsx", "utf8");
  const code = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText;
  const exports = {};
  new Function("exports", "require", code)(exports, name =>
    name === "@/app/actions" ? {} : name === "../DeleteRecordButton" ? () => null : require(name));
  return renderToStaticMarkup(React.createElement(exports.default, props));
}
const vehicles = ["Golf Ball", "Cheese Ball"].map((name,i) => ({ id: String(i), name, status: "active" }));
const tire = { id: "abc", vehicle_id: "0", description: "Practice", manufacturer: "Test",
  model: "RR", business_id: "GB-TIRE-004", status: "active", is_current: true, totalSessions: 15 };
const props = { vehicles, tires: [tire, {...tire,id:"def",vehicle_id:"1",description:"Wet set"}],
  pads: [{...tire,id:"pad",description:"Old pads",axle:"rear",status:"retired",is_current:false}] };
const html = render("ConsumablesClient", {...props,initialVehicle:"0"});
assert.match(html,/Practice/);
assert.doesNotMatch(html,/Wet set/);
assert.match(html,/15 sessions/);
assert.match(html,/tire_set_id=abc/);
assert.match(html,/Retired \/ sold \(1\)/);
assert.match(html,/vehicle=0&amp;axle=rear/);
assert.match(render("ConsumablesClient",props),/Wet set/);
const form = render("ConsumableForm",{vehicles,kind:"pads",preset:{vehicle_id:"1",axle:"rear"}});
assert.doesNotMatch(form,/name="business_id"/);
assert.match(form,/value="rear" selected/);
assert.match(form,/value="1" selected/);
assert.match(form,/name="starting_sessions"[^>]*value="0"/);
console.log("Vehicle grouping, history, archive and add defaults passed.");
