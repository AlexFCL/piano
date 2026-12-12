const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { roots, qualities, inversions, buildChordPool, getImagePath } = require("../js/chord_catalog.js");
const all = buildChordPool(roots, Object.keys(qualities), [3, 4], Object.keys(inversions));
assert.equal(all.length, 578);
assert.equal(new Set(all.map(c => c.key)).size, 578);
assert.equal(new Set(all.map(getImagePath)).size, 578);
assert.equal(buildChordPool(roots, ["majeur", "mineur"], [3, 4], Object.keys(inversions)).length, 102);
assert.equal(buildChordPool(["C"], ["maj7", "min7", "7", "m7b5"], [3], ["3eme"]).length, 0);
assert.equal(buildChordPool(["C"], ["majeur", "mineur"], [4], Object.keys(inversions)).length, 0);
assert.equal(buildChordPool(["C"], ["maj7", "min7", "7", "m7b5"], [4], ["3eme"]).length, 4);
assert.equal(getImagePath({root:"C#", quality:"maj7", voices:4, inversion:"3eme"}), "images/Chords/C%23-maj7-4-3eme.png");
for (const chord of all) {
    assert.ok(fs.existsSync(path.resolve(__dirname, "..", decodeURIComponent(getImagePath(chord)))), getImagePath(chord));
}
console.log("578 valid, unique runtime combinations and image paths.");
