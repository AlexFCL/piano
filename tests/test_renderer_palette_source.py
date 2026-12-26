from __future__ import annotations

import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PALETTE = ROOT / "data" / "music-theory" / "tonality-colors.json"

RENDERERS = [
    ROOT / "tools" / "piano_chord_renderer",
    ROOT / "tools" / "piano_scale_renderer",
]


class RendererPaletteSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.palette = json.loads(PALETTE.read_text(encoding="utf-8"))

    def test_runtime_palette_is_structurally_complete(self):
        self.assertEqual(len(self.palette), 12)
        for family, cfg in self.palette.items():
            self.assertTrue(cfg["aliases"], family)
            for key in ("base", "major", "minor", "neutral"):
                self.assertRegex(cfg[key], r"^#[0-9A-Fa-f]{6}$", f"{family}:{key}")

    def test_all_renderer_code_reads_canonical_palette(self):
        for renderer in RENDERERS:
            source = next(renderer.glob("piano_*_renderer.py")).read_text(encoding="utf-8")
            self.assertIn("tonality-colors.json", source, renderer.name)
            self.assertIn("load_tonality_colors", source, renderer.name)
            self.assertIn("fill_hex = colors[root][quality]", source, renderer.name)

    def test_aliases_identify_exactly_one_family(self):
        owners = {}
        for family, cfg in self.palette.items():
            aliases = cfg["aliases"]
            self.assertIsInstance(aliases, list)
            for alias in aliases:
                self.assertIsInstance(alias, str)
                self.assertTrue(alias.strip(), family)
                self.assertNotIn(alias, owners, f"Duplicate alias: {alias}")
                owners[alias] = family
            for spelling in family.split("/"):
                self.assertIn(spelling, aliases, family)

    def test_dominant_sevenths_share_one_neutral_color(self):
        self.assertEqual(len({cfg["neutral"].upper() for cfg in self.palette.values()}), 1)

    def test_palette_covers_both_scale_catalogs(self):
        aliases = {alias for cfg in self.palette.values() for alias in cfg["aliases"]}
        for filename in ("scales.json", "pentatonic_scales.json"):
            path = ROOT / "tools" / "piano_scale_renderer" / filename
            scales = json.loads(path.read_text(encoding="utf-8"))
            self.assertTrue(scales, filename)
            for name in scales:
                with self.subTest(catalog=filename, scale=name):
                    self.assertIn(name.split()[0], aliases)

    def test_palette_covers_chord_roots(self):
        aliases = {alias for cfg in self.palette.values() for alias in cfg["aliases"]}
        roots = set("CDEFGAB") | {"C#", "Db", "D#", "Eb", "F#", "Gb", "G#", "Ab", "A#", "Bb"}
        self.assertFalse(roots - aliases, f"Missing chord roots: {sorted(roots - aliases)}")

    def test_no_legacy_red_orange_references_in_renderers(self):
        forbidden = ("#c53650", "#f68c1f", "rouge", "orange")
        for renderer in RENDERERS:
            for path in renderer.rglob("*"):
                if not path.is_file() or path.suffix.lower() not in {".py", ".md", ".json", ".txt"}:
                    continue
                text = path.read_text(encoding="utf-8").lower()
                for token in forbidden:
                    self.assertNotIn(token, text, f"{token} found in {path.relative_to(ROOT)}")

    def test_renderer_unit_tests_resolve_expected_colors_from_runtime_palette(self):
        chord_tests = (ROOT / "tools" / "piano_chord_renderer" / "test_renderer.py").read_text(encoding="utf-8")
        scale_tests = (ROOT / "tools" / "piano_scale_renderer" / "test_renderer.py").read_text(encoding="utf-8")
        pentatonic_tests = (ROOT / "tools" / "piano_scale_renderer" / "test_pentatonic_renderer.py").read_text(encoding="utf-8")
        for text in (chord_tests, scale_tests, pentatonic_tests):
            self.assertIn("tonality-colors.json", text)
            self.assertIn("load_tonality_colors", text)


if __name__ == "__main__":
    unittest.main()
