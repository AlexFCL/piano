// Shared runtime catalog; image filenames match the canonical Python renderer.
const roots = ["C", "D", "E", "F", "G", "A", "B", "C#", "Db", "D#", "Eb", "F#", "Gb", "G#", "Ab", "A#", "Bb"];
const qualities = {
    majeur: { displaySuffix: "", imageSlug: "majeur", voices: [3] },
    mineur: { displaySuffix: " mineur", imageSlug: "mineur", voices: [3] },
    maj7: { displaySuffix: "maj7", imageSlug: "maj7", voices: [3, 4] },
    min7: { displaySuffix: "min7", imageSlug: "min7", voices: [3, 4] },
    "7": { displaySuffix: "7", imageSlug: "7", voices: [3, 4] },
    m7b5: { displaySuffix: "m7b5", imageSlug: "m7b5", voices: [3, 4] }
};
const inversions = {
    fond: { label: "position fondamentale", index: 0 },
    "1er": { label: "1er renversement", index: 1 },
    "2eme": { label: "2e renversement", index: 2 },
    "3eme": { label: "3e renversement", index: 3 }
};
function buildChordPool(activeRoots, activeQualities, activeVoices, activeInversions) {
    return activeRoots.flatMap(root => activeQualities.flatMap(quality =>
        activeVoices.map(Number).filter(voices => qualities[quality].voices.includes(voices))
            .flatMap(voices => activeInversions.filter(inversion => inversions[inversion].index < voices)
                .map(inversion => ({ root, quality, voices, inversion, key: [root, quality, voices, inversion].join("|") })))
    ));
}
function getImagePath(chord) {
    const quality = qualities[chord.quality];
    const size = quality.voices.length > 1 ? "-" + chord.voices : "";
    return "images/Chords/" + encodeURIComponent(chord.root + "-" + quality.imageSlug + size + "-" + chord.inversion + ".png");
}
if (typeof module !== "undefined" && module.exports) {
    module.exports = { roots, qualities, inversions, buildChordPool, getImagePath };
}
