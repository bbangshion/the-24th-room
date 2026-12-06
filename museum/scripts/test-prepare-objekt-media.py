import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageDraw

SCRIPT = Path(__file__).with_name("prepare-objekt-media.py")


class ApprovedMediaTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.inputs = self.root / "inputs"
        self.inputs.mkdir()
        self.output = self.root / "output"
        self.manifest = self.root / "approval.json"
        image = Image.new("RGBA", (1800, 900), "#ee342e")
        drawing = ImageDraw.Draw(image)
        drawing.rectangle((1350, 0, 1799, 899), fill="#2869a3")
        drawing.rectangle((1700, 0, 1799, 899), fill=(0, 255, 0, 0))
        image.save(self.inputs / "colors.png")
        Image.new("RGB", (200, 100), "#808080").save(self.inputs / "gray.png")

    def entry(self, identity="test-color", filename="colors.png"):
        return {
            "id": identity, "side": "front", "file": filename,
            "rights": {
                "status": "approved", "allow": ["web-display", "resize", "color-analysis"],
                "evidence": "Synthetic test fixture only", "verifiedAt": "2026-11-28",
            },
        }

    def run_tool(self, entries):
        self.manifest.write_text(json.dumps({"version": 1, "entries": entries}), encoding="utf-8")
        return subprocess.run(
            [sys.executable, str(SCRIPT), "--manifest", str(self.manifest),
             "--input-root", str(self.inputs), "--output", str(self.output)],
            capture_output=True, text=True, timeout=15,
        )

    def read_index(self):
        return json.loads((self.output / "index.json").read_text(encoding="utf-8"))

    def test_responsive_variants_and_color(self):
        entries = [self.entry(), self.entry("test-gray", "gray.png")]
        entries[1]["rights"]["allow"].append("export")
        run = self.run_tool(entries)
        self.assertEqual(run.returncode, 0, run.stderr)
        assets = self.read_index()["assets"]
        color = assets["test-color:front"]
        self.assertEqual(color["color"]["dominantColor"], "#ee342e")
        self.assertFalse(color["color"]["monochrome"])
        self.assertLess(color["color"]["luminance"], 0.35)
        self.assertGreater(color["color"]["saturation"], 0.65)
        self.assertGreater(color["color"]["contrastP95P05"], 1)
        self.assertNotIn("evidence", color["rights"])
        self.assertFalse(color["rights"]["export"])
        for key, dimensions in (("tiny", (96, 48)), ("standard", (384, 192)), ("view", (1080, 540))):
            variant = color["variants"][key]
            path = self.output / variant["src"]
            with Image.open(path) as rendered:
                self.assertEqual(rendered.size, dimensions)
                self.assertEqual(rendered.mode, "RGBA")
                self.assertEqual(rendered.getpixel((rendered.width - 1, rendered.height // 2))[3], 0)
            self.assertEqual(variant["bytes"], path.stat().st_size)
            print(f"{key} {variant['src']} {dimensions[0]}×{dimensions[1]} {variant['bytes']} bytes", flush=True)
        gray = assets["test-gray:front"]
        self.assertTrue(gray["color"]["monochrome"])
        self.assertEqual(gray["color"]["dominantColor"], "#808080")
        self.assertEqual(gray["color"]["saturation"], 0)
        self.assertTrue(gray["rights"]["export"])
        self.assertEqual(gray["variants"]["standard"], gray["variants"]["view"])
        self.assertEqual(len(list(self.output.glob("*.webp"))), 5)

    def test_nonapproved_path_and_alpha_leave_previous_index(self):
        entry = self.entry()
        self.assertEqual(self.run_tool([entry]).returncode, 0)
        index = self.output / "index.json"
        before = index.read_bytes()
        entry["rights"]["allow"].remove("color-analysis")
        self.assertNotEqual(self.run_tool([entry]).returncode, 0)
        self.assertEqual(index.read_bytes(), before)
        escaped = self.root / "outside.png"
        Image.new("RGBA", (10, 10), "#123456").save(escaped)
        self.assertNotEqual(self.run_tool([self.entry(filename="../outside.png")]).returncode, 0)
        self.assertEqual(index.read_bytes(), before)
        Image.new("RGBA", (10, 10), (0, 0, 0, 0)).save(self.inputs / "empty.png")
        self.assertNotEqual(self.run_tool([self.entry(filename="empty.png")]).returncode, 0)
        self.assertEqual(index.read_bytes(), before)

    def test_incremental_integrity_and_output_index(self):
        entries = [self.entry(), self.entry("another-id")]
        first = self.run_tool(entries)
        self.assertEqual(first.returncode, 0, first.stderr)
        self.assertEqual(json.loads(first.stdout)["processed"], 2)
        before = self.read_index()
        self.assertEqual(before["duplicateImageCandidates"], [["test-color:front", "another-id:front"]])
        second = self.run_tool(entries)
        self.assertEqual(second.returncode, 0, second.stderr)
        self.assertEqual(json.loads(second.stdout)["unchanged"], 2)
        self.assertEqual(self.read_index(), before)
        replaced = self.output / before["assets"]["another-id:front"]["variants"]["tiny"]["src"]
        replaced.write_bytes(b"changed")
        fixed = self.run_tool(entries)
        self.assertEqual(fixed.returncode, 0, fixed.stderr)
        self.assertEqual(json.loads(fixed.stdout)["processed"], 1)
        self.assertEqual(self.read_index(), before)
        withheld = self.run_tool(entries[:1])
        self.assertEqual(withheld.returncode, 0, withheld.stderr)
        self.assertNotIn("another-id:front", self.read_index()["assets"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
