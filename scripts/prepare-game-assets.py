"""Prepare official Chaos Zero Nightmare game assets for the CZN Web Portal.

100% READ-ONLY against game files (bin/appdata/cznlive/gameres/manifest.ssra)
and curated extracted assets (CZN_VietHoa_Project/czn_android_localadb/assets).
Generates ASSET_PROVENANCE.json with full source & output SHA-256 digests.
"""
from __future__ import annotations

import datetime
import hashlib
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

WEB_ROOT = Path(__file__).resolve().parent.parent
PROJECT_ROOT = WEB_ROOT.parent
GAME_RES_DIR = PROJECT_ROOT.parent / "bin" / "appdata" / "cznlive" / "gameres"
ANDROID_ASSETS = PROJECT_ROOT / "czn_android_localadb" / "assets"
PUBLIC_DIR = WEB_ROOT / "public"
ASSETS_OUT = PUBLIC_DIR / "assets"

sys.path.insert(0, str(PROJECT_ROOT / "tools"))
import czn_format  # noqa: E402
import extract_android_game_assets as game_ext  # noqa: E402


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


# Official SSRA archive backgrounds decoded read-only -> WebP (RGB)
SSRA_ART_SPEC: list[tuple[str, str, int]] = [
    ("background/story/bg_captainoffice_night.sct", "art/windows-bridge.webp", 88),
    ("background/bg_zero_system_chaos.sct", "art/android-zerosystem.webp", 88),
    ("background/story/illust_main_part1_ch01_05.sct", "art/ark-storm.webp", 88),
    ("background/story/illust_main_part1new_ch05_01.sct", "art/solar-wings.webp", 88),
]

# Official SSRA archive alpha UI/FX textures decoded read-only -> RGBA PNG
SSRA_UI_ALPHA_SPEC: list[tuple[str, str, str, int]] = [
    ("img/img_season_pass_symbol_zero.sct", "ui/symbol_zero.png", "PNG", 0),
    ("img/deco_arena_hof_circle.sct", "ui/deco_astrolabe_arc.png", "PNG", 0),
]

# Official SSRA raw multi-modal game resources copied verbatim (read-only):
# native H.264 (.mp4) video loop + official GLSL fragment shader (.frag)
SSRA_RAW_MEDIA_SPEC: list[tuple[str, str, str]] = [
    ("video/encounter/fhd/disaster_s02_eternal_flame.mp4", "video/eclipse-rift.mp4", "ssra_game_video"),
    ("system/program/electrocardiogram.frag", "shaders/electrocardiogram.frag", "ssra_game_shader"),
]

# Official extracted UI sprites copied verbatim
UI_FILES = [
    "logo_czn_stacked.png",
    "logo_czn_mark.png",
    "emblem_nightmare.png",
    "btn_round_orange.png",
    "btn_team_manage_black.png",
    "btn_story_option.png",
    "corner_triangle.png",
    "diagonal_stripe.png",
    "diagonal_stripe_bold.png",
    "deco_reticle.png",
    "deco_arrow_line.png",
    "deco_cross_marks.png",
    "divider_line.png",
    "panel_dark.png",
    "ring_off.png",
    "ring_on.png",
    "bg_top_menu_btn.png",
    "progress_fill.png",
]

FONT_FILES = [
    "NotoSans.ttf",
    "Notosans_LICENSE.txt",
    "RobotoCondensed.ttf",
    "RobotoCondensed_OFL.txt",
    "CznSansJP.ttf",
    "CznSansJP_OFL.txt",
]


def main() -> None:
    if ASSETS_OUT.exists():
        shutil.rmtree(ASSETS_OUT)
    ASSETS_OUT.mkdir(parents=True, exist_ok=True)

    provenance: list[dict] = []
    manifest_path = GAME_RES_DIR / "manifest.ssra"
    manifest_sha = sha256_file(manifest_path)

    # 1. Decode high-res official backgrounds directly from SSRA (read-only)
    archive = czn_format.Archive(GAME_RES_DIR)
    for archive_path, rel_out, quality in SSRA_ART_SPEC:
        finfo = archive.files[archive_path]
        chunks = [c["name"] for c, _, _ in archive.segments(finfo)]
        raw = archive.read_file(archive_path)
        src_sha = sha256_bytes(raw)
        img, meta = game_ext.decode_sct2(raw, archive_path)
        dst = ASSETS_OUT / rel_out
        dst.parent.mkdir(parents=True, exist_ok=True)
        img.convert("RGB").save(dst, format="WEBP", quality=quality, method=6)
        provenance.append({
            "kind": "ssra_decoded_art",
            "source": f"manifest.ssra::{archive_path}",
            "source_chunks": chunks,
            "source_sha256": src_sha,
            "decode": meta,
            "transform": f"decode_sct2 -> RGB WebP (q={quality})",
            "output": f"public/assets/{rel_out}",
            "size_px": list(img.size),
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })
        print(f"SSRA -> {rel_out:36s} {img.size[0]}x{img.size[1]} ({dst.stat().st_size:,} B)")

    # 1b. Decode official alpha UI & loading FX sprites directly from SSRA (read-only)
    for archive_path, rel_out, fmt, quality in SSRA_UI_ALPHA_SPEC:
        finfo = archive.files[archive_path]
        chunks = [c["name"] for c, _, _ in archive.segments(finfo)]
        raw = archive.read_file(archive_path)
        src_sha = sha256_bytes(raw)
        img, meta = game_ext.decode_sct2(raw, archive_path)
        dst = ASSETS_OUT / rel_out
        dst.parent.mkdir(parents=True, exist_ok=True)
        rgba = img.convert("RGBA")
        if fmt == "WEBP":
            rgba.save(dst, format="WEBP", quality=quality, method=6)
            transform_desc = f"decode_sct2 -> RGBA WebP (q={quality})"
        else:
            rgba.save(dst, format="PNG", optimize=True)
            transform_desc = "decode_sct2 -> RGBA PNG (optimize=True)"
        provenance.append({
            "kind": "ssra_decoded_ui_fx",
            "source": f"manifest.ssra::{archive_path}",
            "source_chunks": chunks,
            "source_sha256": src_sha,
            "decode": meta,
            "transform": transform_desc,
            "output": f"public/assets/{rel_out}",
            "size_px": list(img.size),
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })
        print(f"FX   -> {rel_out:36s} {img.size[0]}x{img.size[1]} ({dst.stat().st_size:,} B)")

    # 1c. Copy official game video loops (.mp4) & GLSL shaders (.frag) verbatim (read-only)
    for archive_path, rel_out, kind in SSRA_RAW_MEDIA_SPEC:
        finfo = archive.files[archive_path]
        chunks = [c["name"] for c, _, _ in archive.segments(finfo)]
        raw = archive.read_file(archive_path)
        src_sha = sha256_bytes(raw)
        dst = ASSETS_OUT / rel_out
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(raw)
        provenance.append({
            "kind": kind,
            "source": f"manifest.ssra::{archive_path}",
            "source_chunks": chunks,
            "source_sha256": src_sha,
            "transform": "verbatim extract (read-only)",
            "output": f"public/assets/{rel_out}",
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })
        print(f"RAW  -> {rel_out:36s} ({dst.stat().st_size:,} B)")

    # 2. Convert hero key art (landscape & portrait) to crisp WebP
    for src_name, rel_out, quality in [
        ("anniversary_landscape.jpg", "art/hero-keyart.webp", 90),
        ("anniversary_portrait.png", "art/hero-portrait.webp", 88),
    ]:
        src = ANDROID_ASSETS / src_name
        dst = ASSETS_OUT / rel_out
        dst.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(src) as im:
            im.convert("RGB").save(dst, format="WEBP", quality=quality, method=6)
            dims = list(im.size)
        provenance.append({
            "kind": "hero_keyart",
            "source": f"CZN_VietHoa_Project/czn_android_localadb/assets/{src_name}",
            "source_sha256": sha256_file(src),
            "output": f"public/assets/{rel_out}",
            "size_px": dims,
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })
        print(f"ART  -> {rel_out:36s} {dims[0]}x{dims[1]} ({dst.stat().st_size:,} B)")

    # 3. Brand icon, favicon, and companion chibi
    app_icon_src = ANDROID_ASSETS / "app_icon.png"
    app_icon_sha = sha256_file(app_icon_src)
    brand_dir = ASSETS_OUT / "brand"
    brand_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(app_icon_src) as im:
        icon_256 = im.convert("RGBA").resize((256, 256), Image.Resampling.LANCZOS)
        dst_icon = brand_dir / "app-icon.png"
        icon_256.save(dst_icon, format="PNG", optimize=True)
        provenance.append({
            "kind": "brand_icon",
            "source": "CZN_VietHoa_Project/czn_android_localadb/assets/app_icon.png",
            "source_sha256": app_icon_sha,
            "output": "public/assets/brand/app-icon.png",
            "size_px": [256, 256],
            "bytes": dst_icon.stat().st_size,
            "output_sha256": sha256_file(dst_icon),
        })

        fav_64 = im.convert("RGBA").resize((64, 64), Image.Resampling.LANCZOS)
        dst_fav = PUBLIC_DIR / "favicon.png"
        fav_64.save(dst_fav, format="PNG", optimize=True)
        provenance.append({
            "kind": "favicon",
            "source": "CZN_VietHoa_Project/czn_android_localadb/assets/app_icon.png",
            "source_sha256": app_icon_sha,
            "output": "public/favicon.png",
            "size_px": [64, 64],
            "bytes": dst_fav.stat().st_size,
            "output_sha256": sha256_file(dst_fav),
        })

    comp_src = ANDROID_ASSETS / "companion_still.png"
    with Image.open(comp_src) as im:
        comp_256 = im.convert("RGBA").resize((256, 256), Image.Resampling.LANCZOS)
        dst_comp = brand_dir / "companion.png"
        comp_256.save(dst_comp, format="PNG", optimize=True)
        provenance.append({
            "kind": "companion_mascot",
            "source": "CZN_VietHoa_Project/czn_android_localadb/assets/companion_still.png",
            "source_sha256": sha256_file(comp_src),
            "output": "public/assets/brand/companion.png",
            "size_px": [256, 256],
            "bytes": dst_comp.stat().st_size,
            "output_sha256": sha256_file(dst_comp),
        })

    # 4. Copy official game UI sprites & icons verbatim
    ui_out = ASSETS_OUT / "ui"
    ui_out.mkdir(parents=True, exist_ok=True)
    for name in UI_FILES:
        src = ANDROID_ASSETS / "game_ui" / name
        dst = ui_out / name
        shutil.copy2(src, dst)
        with Image.open(dst) as im:
            dims = list(im.size)
        provenance.append({
            "kind": "game_ui_sprite",
            "source": f"CZN_VietHoa_Project/czn_android_localadb/assets/game_ui/{name}",
            "source_sha256": sha256_file(src),
            "output": f"public/assets/ui/{name}",
            "size_px": dims,
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })

    icons_src_dir = ANDROID_ASSETS / "game_ui" / "icons"
    icons_out_dir = ui_out / "icons"
    icons_out_dir.mkdir(parents=True, exist_ok=True)
    for src in sorted(icons_src_dir.glob("*.png")):
        dst = icons_out_dir / src.name
        shutil.copy2(src, dst)
        with Image.open(dst) as im:
            dims = list(im.size)
        provenance.append({
            "kind": "game_ui_icon",
            "source": f"CZN_VietHoa_Project/czn_android_localadb/assets/game_ui/icons/{src.name}",
            "source_sha256": sha256_file(src),
            "output": f"public/assets/ui/icons/{src.name}",
            "size_px": dims,
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })

    # 6. Copy official game fonts & licenses
    fonts_out = ASSETS_OUT / "fonts"
    fonts_out.mkdir(parents=True, exist_ok=True)
    for name in FONT_FILES:
        src = ANDROID_ASSETS / "fonts" / name
        dst = fonts_out / name
        shutil.copy2(src, dst)
        provenance.append({
            "kind": "game_font",
            "source": f"CZN_VietHoa_Project/czn_android_localadb/assets/fonts/{name}",
            "source_sha256": sha256_file(src),
            "output": f"public/assets/fonts/{name}",
            "bytes": dst.stat().st_size,
            "output_sha256": sha256_file(dst),
        })

    prov_doc = {
        "schema": 1,
        "generated_at": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).isoformat(),
        "read_only_game_archive": True,
        "manifest_ssra_sha256": manifest_sha,
        "asset_count": len(provenance),
        "total_bytes": sum(item["bytes"] for item in provenance),
        "assets": provenance,
    }
    prov_path = WEB_ROOT / "ASSET_PROVENANCE.json"
    prov_path.write_text(json.dumps(prov_doc, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nPrepared {len(provenance)} official game assets ({prov_doc['total_bytes']:,} bytes).")
    print(f"Provenance manifest: {prov_path} (sha256={sha256_file(prov_path)})")


if __name__ == "__main__":
    main()
