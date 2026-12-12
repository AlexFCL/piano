const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const html = read("chords.html");
const buttons = [...html.matchAll(/<button[^>]*data-filter-group="([^"]+)" data-value="([^"]+)"[^>]*>/g)].map(m => {
    let active = m[0].includes("is-active");
    return {dataset:{filterGroup:m[1],value:m[2]},disabled:m[0].includes(" disabled"),
        classList:{contains:()=>active,toggle:(_,v)=>{active=v}},
        setAttribute(){},addEventListener(_,fn){this.click=()=>{if(!this.disabled)fn();}}};
});
const elements = new Map();
const document = {getElementById(id){if(!elements.has(id))elements.set(id,{value:"",classList:{toggle(){}},setAttribute(){},removeAttribute(){},addEventListener(){}});return elements.get(id);},querySelectorAll(){return buttons;}};
const window = {location:{search:""},setTimeout(){return 1;}};
const api = new Function("document","window","URLSearchParams","Image","clearTimeout",read("js/chord_catalog.js")+"\n"+read("js/chords_script.js")+"\nreturn {buildPool,getActiveValues};")(document,window,URLSearchParams,class{},()=>{});
const click = (g,v) => buttons.find(b=>b.dataset.filterGroup===g&&b.dataset.value===v).click();
const third = buttons.find(b=>b.dataset.value==="3eme");
assert.deepEqual(api.getActiveValues("voices"),["3"]);
assert.equal(api.buildPool().length,102);
click("voices","4");
assert.deepEqual(api.getActiveValues("voices"),["4"]);
assert.ok(api.buildPool().length>0 && api.buildPool().every(c=>c.voices===4));
assert.equal(third.disabled,false);
click("voices","4");
assert.deepEqual(api.getActiveValues("voices"),["4"]);
click("inversion","3eme");click("inversion","fond");click("inversion","1er");click("inversion","2eme");
assert.ok(api.buildPool().every(c=>c.inversion==="3eme"&&c.voices===4));
click("voices","3");
assert.deepEqual(api.getActiveValues("voices"),["3"]);
assert.equal(third.disabled,true);
assert.ok(api.buildPool().length>0 && api.buildPool().every(c=>c.voices===3&&c.inversion!=="3eme"));
click("voices","3");
assert.deepEqual(api.getActiveValues("voices"),["3"]);
console.log("Exclusive modes, valid pools, third inversion and fallback: PASS");
