"""LP25: every transcript held here leads back to its original. Run: python3 -m unittest scripts/voices/test_originals.py"""
import glob, json, os, unittest

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")


def header(path):
    with open(path, encoding="utf8") as f:
        assert f.readline().strip() == "---", path
        out = {}
        for line in f:
            if line.strip() == "---":
                return out
            k, _, v = line.partition(": ")
            out[k] = v.strip()
    raise AssertionError("no end of header: " + path)


class Originals(unittest.TestCase):
    def test_accounts(self):
        n = 0
        for name in ("spoken-accounts", "federal-writers-life-histories"):
            m = os.path.join(ROOT, "manifests", name + "-manifest.json")
            for p in json.load(open(m, encoding="utf8"))["pulled"] if os.path.exists(m) else []:
                o = header(os.path.join(ROOT, p["file"])).get("original", "")
                self.assertTrue("http" in o or "gap: " in o, p["file"])
                n += 1
        self.assertGreater(n, 0)

    def test_wpa(self):
        files = glob.glob(os.path.join(ROOT, "20-first-person-voices", "slave-narratives-wpa", "*.txt"))
        links = {header(f).get("original", "").split(" ")[0] for f in files}
        self.assertEqual(len(files), 33)
        self.assertEqual(len(links), 33)      # no two volumes lead to the same scans
        self.assertTrue(all(x.startswith("https://www.loc.gov/item/mesn") for x in links))

    def test_machine_hearings(self):
        for f in glob.glob(os.path.join(ROOT, "manifests", "voices", "hearings", "*.json")):
            o = json.load(open(f, encoding="utf8"))["original"]
            self.assertTrue(o["item"].startswith("http") and o["sound"].startswith("http") and len(o["sha256"]) == 64, f)
            self.assertTrue(o["archive_copy"] or o["gap"], f)


if __name__ == "__main__":
    unittest.main()
