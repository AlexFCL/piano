import tempfile
import unittest
from pathlib import Path

from PIL import Image

from piano_chord_renderer import (
    ROOT_ORDER,
    detect_geometry,
    hex_to_rgb,
    load_tonality_colors,
    render_chord,
    triad_labels,
    chord_labels,
    choose_slots,
    note_to_pc,
    ALL_SLOTS,
    SEVENTH_QUALITIES,
)

ROOT = Path(__file__).parent
TEMPLATE = ROOT / "official_template.png"
COLORS = ROOT.parents[1] / "data" / "music-theory" / "tonality-colors.json"


class ChordRendererTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.colors = load_tonality_colors(COLORS)
        cls.template = Image.open(TEMPLATE).convert("RGB")
        cls.geom = detect_geometry(cls.template)

    def render(self, root, quality, inversion, voices=3):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        out = Path(td.name) / "chord.png"
        report = render_chord(TEMPLATE, COLORS, root, quality, inversion, out, voices=voices)
        return Image.open(out).convert("RGB"), report

    def test_palette_has_all_17_runtime_root_spellings(self):
        for root in ROOT_ORDER:
            self.assertIn(root, self.colors)

    def test_all_102_chords_render_with_runtime_palette(self):
        for root in ROOT_ORDER:
            for quality in ("major", "minor"):
                for inversion in (0, 1, 2):
                    with self.subTest(root=root, quality=quality, inversion=inversion):
                        _, report = self.render(root, quality, inversion)
                        self.assertTrue(report["ok"])
                        self.assertEqual(len(report["active_slots"]), 3)
                        self.assertEqual(report["color"], self.colors[root][quality])

    def test_c_major_uses_runtime_major_color(self):
        image, report = self.render("C", "major", 0)
        expected_hex = self.colors["C"]["major"]
        self.assertEqual(report["color"], expected_hex)
        self.assertEqual(report["labels_by_slot"], {"C2": "C", "E2": "E", "G2": "G"})
        self.assertEqual(image.getpixel((365, 180)), hex_to_rgb(expected_hex))

    def test_c_major_inversions_match_existing_chord_logic(self):
        _, first = self.render("C", "major", 1)
        _, second = self.render("C", "major", 2)
        self.assertEqual(first["labels_by_slot"], {"E1": "E", "G1": "G", "C2": "C"})
        self.assertEqual(second["labels_by_slot"], {"G1": "G", "C2": "C", "E2": "E"})

    def test_c_seventh_voicings(self):
        expected = {
            "maj7": (["E", "G", "B"], ["C", "E", "G", "B"]),
            "min7": (["Eb", "G", "Bb"], ["C", "Eb", "G", "Bb"]),
            "7": (["E", "G", "Bb"], ["Bb", "D", "E", "G"]),
            "m7b5": (["Eb", "Gb", "Bb"], ["C", "Eb", "Gb", "Bb"]),
        }
        for quality, variants in expected.items():
            for voices, labels in zip((3, 4), variants):
                self.assertEqual(chord_labels("C", quality, voices), labels)

    def test_all_seventh_positions_and_palette(self):
        count = 0
        neutral_colors = {self.colors[root]["neutral"] for root in ROOT_ORDER}
        self.assertEqual(len(neutral_colors), 1)
        for root in ROOT_ORDER:
            for quality in SEVENTH_QUALITIES:
                for voices in (3, 4):
                    labels = chord_labels(root, quality, voices)
                    self.assertEqual(len(set(map(note_to_pc, labels))), voices)
                    for inversion in range(voices):
                        with self.subTest(root=root, quality=quality, voices=voices, inversion=inversion):
                            image, report = self.render(root, quality, inversion, voices)
                            slots = report["active_slots"]
                            self.assertEqual(image.size, (711, 254))
                            self.assertEqual(len(slots), voices)
                            self.assertEqual(report["labels"], labels[inversion:] + labels[:inversion])
                            self.assertEqual([ALL_SLOTS.index(s) for s in slots], sorted(ALL_SLOTS.index(s) for s in slots))
                            for slot in ALL_SLOTS:
                                if slot in self.geom.white_boxes:
                                    x1, y1, x2, y2 = self.geom.white_boxes[slot]
                                    point = ((x1 + x2) // 2, 180)
                                else:
                                    x1, y1, x2, y2 = self.geom.black_boxes[slot]
                                    point = ((x1 + x2) // 2, 60)
                                if slot not in slots:
                                    self.assertEqual(image.getpixel(point), self.template.getpixel(point))
                                    continue
                                label = report["labels_by_slot"][slot]
                                if quality == "7":
                                    color = self.colors[root]["neutral"]
                                elif label == root:
                                    color = self.colors[root]["base"]
                                else:
                                    upper_pc = (note_to_pc(root) + (4 if quality == "maj7" else 3)) % 12
                                    upper = next(r for r in ROOT_ORDER if note_to_pc(r) == upper_pc)
                                    color = self.colors[upper]["major" if quality == "min7" else "minor"]
                                self.assertEqual(report["colors_by_slot"][slot], color)
                                self.assertEqual(image.getpixel(point), hex_to_rgb(color))
                            count += 1
        self.assertEqual(count, 476)

    def test_invalid_sizes_and_inversions(self):
        with self.assertRaises(ValueError):
            chord_labels("C", "major", 4)
        with self.assertRaises(ValueError):
            choose_slots(chord_labels("C", "maj7", 3), 3)

    def test_theoretical_spelling(self):
        self.assertEqual(triad_labels("Eb", "major"), ["Eb", "G", "Bb"])
        self.assertEqual(triad_labels("D#", "major"), ["D#", "F##", "A#"])
        self.assertEqual(triad_labels("Gb", "major"), ["Gb", "Bb", "Db"])


if __name__ == "__main__":
    unittest.main()
