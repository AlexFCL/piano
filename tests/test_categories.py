import json
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlparse


ROOT = Path(__file__).resolve().parents[1]
CATEGORIES_PATH = ROOT / "data" / "categories.json"

EXPECTED_ORDER = ["basse", "piano", "theorie"]


class CategoryMetadataTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.categories = json.loads(CATEGORIES_PATH.read_text(encoding="utf-8"))

    def test_home_categories_are_complete_and_ordered(self):
        self.assertEqual([item["id"] for item in self.categories], EXPECTED_ORDER)

        for item in self.categories:
            for key in ("id", "title", "description", "icon", "href"):
                self.assertTrue(item.get(key), f"{item.get('id', '?')}: champ {key} manquant")

        ids = [item["id"] for item in self.categories]
        hrefs = [item["href"] for item in self.categories]
        self.assertEqual(len(ids), len(set(ids)), "Identifiant de catégorie dupliqué")
        self.assertEqual(len(hrefs), len(set(hrefs)), "Route de catégorie dupliquée")

    def test_every_home_route_points_to_an_existing_page(self):
        missing = []
        for item in self.categories:
            target = urlparse(item["href"]).path
            if not (ROOT / target).is_file():
                missing.append(target)
        self.assertEqual(missing, [])

    def test_studio_routes_and_catalogues(self):
        routes = {item["id"]: item["href"] for item in self.categories}
        self.assertEqual(routes["basse"], "bass.html")
        self.assertEqual(routes["theorie"], "theory.html")
        for path in ("bass/repertoire.json", "bass/backings.json", "bass/exercices.json",
                     "data/exercises/theorie.json"):
            self.assertIsInstance(json.loads((ROOT / path).read_text(encoding="utf-8")), list)
        for asset in ("style.css", "catalog.js", "core.js", "studio.js", "app.js", "studio.webp"):
            self.assertTrue((ROOT / "bass" / asset).is_file(), asset)

    def test_generic_categories_match_their_query_and_exercise_file(self):
        generic = [item for item in self.categories if urlparse(item["href"]).path == "category.html"]
        self.assertEqual({item["id"] for item in generic}, {"piano"})

        for item in generic:
            parsed = urlparse(item["href"])
            query = parse_qs(parsed.query)
            self.assertEqual(parsed.path, "category.html")
            self.assertEqual(query.get("category"), [item["id"]])
            self.assertEqual(item["exerciseFile"], "data/exercises/piano.json")
            exercises = json.loads((ROOT / item["exerciseFile"]).read_text(encoding="utf-8"))
            self.assertEqual([x["href"] for x in exercises],
                             ["chords.html", "scale_library.html", "scale_training.html"])
            for exercise in exercises:
                self.assertTrue((ROOT / exercise["href"]).is_file(), exercise["href"])


if __name__ == "__main__":
    unittest.main()
