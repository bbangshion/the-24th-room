"""Make responsive Objekt assets from a local, per-image permission manifest."""
import argparse
from collections import defaultdict
from datetime import date
import json
import os
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from PIL import Image, ImageCms, ImageOps

RECIPE = "objekt-webp-1"
SIZES = {"tiny": 96, "standard": 384, "view": 1080}
RIGHTS = frozenset(("web-display", "resize", "color-analysis"))
SLUG = re.compile(r"[a-z0-9][a-z0-9-]{0,119}")
MAX_PIXELS = 40_000_000
FORMATS = frozenset(("JPEG", "PNG", "WEBP", "AVIF"))
SRGB = tuple(
    (n / 255) / 12.92 if n <= 10 else ((n / 255 + 0.055) / 1.055) ** 2.4
    for n in range(256)
)


def file_hash(path):
    digest = sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(262144), b""):
            digest.update(chunk)
    return digest.hexdigest()


def approved_inputs(manifest, root):
    if not isinstance(manifest, dict) or manifest.get("version") != 1:
        raise ValueError("Expected a version 1 permission manifest")
    entries = manifest.get("entries")
    if not isinstance(entries, list):
        raise ValueError("Expected an entries list")
    known = set()
    for item in entries:
        if not isinstance(item, dict):
            raise ValueError("Each entry must be an object")
        slug = item.get("id")
        side = item.get("side")
        if not isinstance(slug, str) or not SLUG.fullmatch(slug) or side not in ("front", "back"):
            raise ValueError("Each entry requires a safe Objekt ID and a front or back side")
        identity = f"{slug}:{side}"
        if identity in known:
            raise ValueError(f"{identity}: duplicate approval")
        known.add(identity)
        rights = item.get("rights")
        grants = rights.get("allow") if isinstance(rights, dict) else None
        if not isinstance(grants, list) or not all(isinstance(grant, str) for grant in grants):
            raise ValueError(f"{identity}: expected a list of permission scopes")
        evidence = rights.get("evidence")
        verified = rights.get("verifiedAt")
        if (
            rights.get("status") != "approved"
            or not RIGHTS.issubset(grants)
            or not isinstance(evidence, str)
            or not evidence.strip()
            or not isinstance(verified, str)
        ):
            raise ValueError(f"{identity}: approval, evidence, and all three permission scopes required")
        try:
            if date.fromisoformat(verified).isoformat() != verified:
                raise ValueError("Expected YYYY-MM-DD")
        except ValueError as error:
            raise ValueError(f"{identity}: invalid approval date") from error
        name = item.get("file")
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"{identity}: local image path required")
        relative = Path(name)
        path = (root / relative).resolve()
        if relative.is_absolute() or ".." in relative.parts or not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f"{identity}: image must be a local file inside the input root")
        yield slug, side, path, {"status": "approved", "verifiedAt": verified, "export": "export" in grants}


def oriented_rgb(path):
    with Image.open(path) as source:
        if source.format not in FORMATS or source.width * source.height > MAX_PIXELS:
            raise ValueError("Unsupported image format or pixel count")
        if getattr(source, "n_frames", 1) != 1:
            raise ValueError("Expected one still image per approved entry")
        oriented = ImageOps.exif_transpose(source)
        has_alpha = "A" in oriented.getbands() or "transparency" in oriented.info
        alpha = oriented.convert("RGBA").getchannel("A") if has_alpha else None
        profile = oriented.info.get("icc_profile")
        if profile:
            source_profile = ImageCms.getOpenProfile(BytesIO(profile))
            reference = oriented if oriented.mode in {"RGB", "L", "CMYK", "LAB"} else oriented.convert("RGB")
            image = ImageCms.profileToProfile(reference, source_profile, ImageCms.createProfile("sRGB"), outputMode="RGB")
        elif oriented.mode == "CMYK":
            raise ValueError("CMYK images require an embedded color profile")
        else:
            image = oriented.convert("RGB")
        if alpha is not None:
            image.putalpha(alpha)
        return image


def quantified_color(image):
    sample = image.copy()
    sample.thumbnail((96, 96), Image.Resampling.BOX)
    sample = sample.convert("RGBA")
    pixels = getattr(sample, "get_flattened_data", sample.getdata)
    buckets = defaultdict(lambda: [0, 0, 0, 0])
    levels = defaultdict(int)
    total = luminance_sum = saturation_sum = neutral = 0
    for red, green, blue, alpha in pixels():
        if alpha == 0:
            continue
        luminance = 0.2126 * SRGB[red] + 0.7152 * SRGB[green] + 0.0722 * SRGB[blue]
        peak, low = max(red, green, blue), min(red, green, blue)
        saturation = (peak - low) / peak if peak else 0
        total += alpha
        neutral += alpha * (peak - low <= 12)
        luminance_sum += luminance * alpha
        saturation_sum += saturation * alpha
        levels[round(luminance * 1000)] += alpha
        bucket = buckets[red >> 5, green >> 5, blue >> 5]
        bucket[0] += alpha
        bucket[1] += red * alpha
        bucket[2] += green * alpha
        bucket[3] += blue * alpha
    if not total:
        raise ValueError("Image has no visible pixels")

    def quantile(fraction):
        mass = 0
        for level, weight in sorted(levels.items()):
            mass += weight
            if mass >= total * fraction:
                return level / 1000
        return 1.0

    def swatch(bucket):
        weight, *sums = bucket
        return {"color": "#" + "".join(f"{round(channel / weight):02x}" for channel in sums),
                "proportion": round(weight / total, 4)}

    ordered = sorted(buckets.values(), key=lambda bucket: (-bucket[0], bucket[1:]))
    palette = [swatch(bucket) for bucket in ordered[:5]]
    low, high = quantile(0.05), quantile(0.95)
    return {
        "source": "approved-image-pixels",
        "dominantColor": palette[0]["color"],
        "palette": palette,
        "luminance": round(luminance_sum / total, 4),
        "saturation": round(saturation_sum / total, 4),
        "contrastP95P05": round((high + 0.05) / (low + 0.05), 3),
        "monochrome": neutral / total >= 0.99,
    }


def asset_name(identity, original_hash, size):
    return f"{identity.replace(':', '-')}.{RECIPE}.{original_hash[:16]}.{size}.webp"


def reusable(record, identity, content_hash, output):
    if not isinstance(record, dict) or record.get("originalSha256") != content_hash:
        return False
    sizes = record.get("variants")
    if not isinstance(sizes, dict) or set(sizes) != set(SIZES):
        return False
    pixel_hash = record.get("pixelSha256")
    color = record.get("color")
    if not isinstance(pixel_hash, str) or not re.fullmatch(r"[0-9a-f]{64}", pixel_hash):
        return False
    if not isinstance(color, dict) or color.get("source") != "approved-image-pixels":
        return False
    for name, limit in SIZES.items():
        variant = sizes[name]
        try:
            longest = min(limit, max(record["width"], record["height"]))
            filename = asset_name(identity, content_hash, longest)
            path = output / filename
            if variant["src"] != filename or not path.is_file() or file_hash(path) != variant["sha256"]:
                return False
        except (KeyError, TypeError, OSError):
            return False
    return True


def image_hash(image):
    digest = sha256(f"{image.width}x{image.height}:".encode())
    for top in range(0, image.height, 64):
        strip = image.crop((0, top, image.width, min(image.height, top + 64)))
        digest.update(strip.convert("RGBA").tobytes())
    return digest.hexdigest()


def create_assets(image, identity, content_hash, staging):
    files = {}
    variants = {}
    for level, limit in SIZES.items():
        edge = min(limit, max(image.size))
        if edge not in files:
            variant = image.copy()
            variant.thumbnail((edge, edge), Image.Resampling.LANCZOS, reducing_gap=3)
            filename = asset_name(identity, content_hash, edge)
            path = staging / filename
            variant.save(path, format="WEBP", quality=85, alpha_quality=100, method=4, exact=True)
            files[edge] = {
                "src": filename, "width": variant.width, "height": variant.height,
                "bytes": path.stat().st_size, "sha256": file_hash(path),
            }
        variants[level] = files[edge]
    return variants


def prepare(manifest, input_root, output):
    approved = list(approved_inputs(manifest, input_root.resolve()))
    index = output / "index.json"
    expected = {"recipe": RECIPE, "assets": {}}
    previous = {}
    if index.is_file():
        try:
            old = json.loads(index.read_text(encoding="utf-8"))
            if isinstance(old, dict) and old.get("recipe") == RECIPE and isinstance(old.get("assets"), dict):
                previous = old["assets"]
        except (OSError, ValueError):
            pass
    changed = 0
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent, prefix="objekt-media-") as temporary:
        staging = Path(temporary)
        for slug, side, file, rights in approved:
            identity = f"{slug}:{side}"
            content_hash = file_hash(file)
            if reusable(previous.get(identity), identity, content_hash, output):
                expected["assets"][identity] = {**previous[identity], "rights": rights}
                continue
            try:
                image = oriented_rgb(file)
                palette = quantified_color(image)
                pixel_hash = image_hash(image)
                variants = create_assets(image, identity, content_hash, staging)
            except (ValueError, OSError, ImageCms.PyCMSError) as error:
                raise ValueError(f"{identity}: {error}") from error
            expected["assets"][identity] = {
                "id": slug, "side": side, "width": image.width, "height": image.height,
                "rights": rights, "originalSha256": content_hash, "pixelSha256": pixel_hash,
                "color": palette, "variants": variants,
            }
            changed += 1
        duplicate_groups = defaultdict(list)
        for identity, record in expected["assets"].items():
            duplicate_groups[record["pixelSha256"]].append(identity)
        expected["duplicateImageCandidates"] = [names for names in duplicate_groups.values() if len(names) > 1]
        index_candidate = staging / "index.json"
        index_candidate.write_text(json.dumps(expected, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        output.mkdir(parents=True, exist_ok=True)
        for path in staging.glob("*.webp"):
            os.replace(path, output / path.name)
        os.replace(index_candidate, index)
    return {"entries": len(approved), "processed": changed, "unchanged": len(approved) - changed,
            "duplicateImageCandidates": len(expected["duplicateImageCandidates"])}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True, help="local permission JSON")
    parser.add_argument("--input-root", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    arguments = parser.parse_args()
    try:
        manifest = json.loads(arguments.manifest.read_text(encoding="utf-8"))
        result = prepare(manifest, arguments.input_root, arguments.output)
    except (ValueError, OSError) as error:
        parser.exit(1, f"{error}\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
