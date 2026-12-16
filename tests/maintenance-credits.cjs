const assert = require('node:assert/strict');
const React = require('react');
const ts = require('typescript');
const {renderToStaticMarkup} = require('react-dom/server');
function render(path, props) {
  const source = require('fs').readFileSync('app/dashboard/vehicles/[id]/service/'+path+'.tsx','utf8');
  const {outputText} = ts.transpileModule(source, { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, esModuleInterop: true,
  }});
  const mod = {};
  new Function('exports','require',outputText)(mod,n=>n==='@/app/actions'?{}:require(n));
  return renderToStaticMarkup(React.createElement(mod.default,{vehicleId:'car',...props}));
}
const item = {title:'Discount',quantity:'1',line_amount:-40.72};
const record = {title:'Credit',cost:-40.72,items:[item],warnings:[]};
for (const [path, props, count] of [
  ['items/ServiceItemForm',{item},1],
  ['ServiceRecordForm',{record},1],
  ['imports/[importId]/ImportReviewForm',{initial:{records:[record],warnings:[]}},2],
]) {
  const html = render(path,props);
  const amounts = html.match(/<input[^>]*value="-40.72"[^>]*>/g) || [];
  assert.equal(amounts.length,count);
  for (const input of amounts) {
    assert.doesNotMatch(input,/ min=/);
    assert.match(input,/step="0.01"/);
  }
  if(count===2) assert.match(html,/Odometer <input[^>]*min="0"/);
}
console.log('Signed item, record and import amounts passed.');
