import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def rgb_to_hsv_np(rgb):
    arr = rgb.astype(np.float32) / 255.0
    r = arr[..., 0]
    g = arr[..., 1]
    b = arr[..., 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    mask_r = (delta > 1e-6) & (cmax == r)
    mask_g = (delta > 1e-6) & (cmax == g)
    mask_b = (delta > 1e-6) & (cmax == b)

    h[mask_r] = (60.0 * ((g[mask_r] - b[mask_r]) / delta[mask_r])) % 360.0
    h[mask_g] = (60.0 * (((b[mask_g] - r[mask_g]) / delta[mask_g]) + 2.0)) % 360.0
    h[mask_b] = (60.0 * (((r[mask_b] - g[mask_b]) / delta[mask_b]) + 4.0)) % 360.0

    s = np.where(cmax > 1e-6, delta / np.maximum(cmax, 1e-6), 0.0)
    v = cmax
    return h, s, v


def load_budgets(dna_path):
    default_budgets = {
        "whitespaceRatio": [0.35, 0.68],
        "brandColorAreaPct": [3.0, 18.0],
        "minIconPaletteDiversity": 3,
        "maxOrphanVoidScore": 0.28,
        "minCardCanvasLuminanceDelta": 2.5,
    }
    if dna_path.exists():
        data = json.loads(dna_path.read_text(encoding="utf-8"))
        return data.get("budgets", default_budgets)
    return default_budgets


def analyze_image(image_path, budgets):
    img = Image.open(image_path).convert("RGB")
    rgb = np.asarray(img, dtype=np.uint8)
    height, width, _ = rgb.shape

    h, s, v = rgb_to_hsv_np(rgb)
    lum = (
        0.2126 * rgb[..., 0].astype(np.float32)
        + 0.7152 * rgb[..., 1].astype(np.float32)
        + 0.0722 * rgb[..., 2].astype(np.float32)
    )

    gx = np.abs(np.diff(lum, axis=1, append=lum[:, -1:]))
    gy = np.abs(np.diff(lum, axis=0, append=lum[-1:, :]))
    grad = gx + gy

    is_dark = float(np.median(lum)) < 90.0
    if is_dark:
        neutral_bg = (s < 0.14) & (v < 0.24) & (grad < 12.0)
    else:
        neutral_bg = (s < 0.08) & (v > 0.88) & (grad < 12.0)
    whitespace_ratio = float(np.mean(neutral_bg))

    brand_mask = (s >= 0.25) & (v >= 0.25)
    brand_color_area_pct = float(np.mean(brand_mask) * 100.0)

    y1 = int(height * 0.12)
    y2 = int(height * 0.75)
    region_h = h[y1:y2, :]
    region_s = s[y1:y2, :]
    region_v = v[y1:y2, :]
    chromatic = (region_s >= 0.18) & (region_v >= 0.25)
    chromatic_hues = region_h[chromatic]
    bucket_shares = {}
    diverse_buckets = []
    total_chromatic = int(chromatic_hues.size)
    if total_chromatic > 0:
        bins = np.floor(chromatic_hues / 30.0).astype(np.int32) % 12
        counts = np.bincount(bins, minlength=12)
        for idx in range(12):
            share_pct = float((counts[idx] / total_chromatic) * 100.0)
            bucket_shares[str(idx * 30)] = round(share_pct, 2)
            if counts[idx] / total_chromatic >= 0.0025 and counts[idx] >= 25:
                diverse_buckets.append(idx)
    icon_palette_diversity = len(diverse_buckets)

    wy1 = int(height * 0.18)
    wy2 = int(height * 0.68)
    band_h = max(24, int(height * 0.032))
    x_left_end = int(width * 0.60)
    x_margin = int(width * 0.04)
    x_right_start = int(width * 0.65)
    x_right_end = int(width * 0.96)

    content_bands = 0
    void_bands = 0
    for by in range(wy1, wy2 - band_h + 1, band_h):
        band_grad = grad[by : by + band_h, :]
        band_lum = lum[by : by + band_h, :]
        base_lum = float(np.median(band_lum[:, x_margin:x_right_end]))
        band_diff = np.abs(band_lum - base_lum)
        active = (band_grad > 12.0) | (band_diff > 10.0)

        left_density = float(np.mean(active[:, x_margin:x_left_end]))
        right_density = float(np.mean(active[:, x_right_start:x_right_end]))

        if left_density >= 0.05:
            content_bands += 1
            if right_density < 0.025 and (left_density - right_density) >= 0.04:
                void_bands += 1

    orphan_void_score = float(void_bands / content_bands) if content_bands > 0 else 0.0

    gy1 = int(height * 0.12)
    gy2 = int(height * 0.88)
    gutter_w = max(4, int(width * 0.035))
    gutter_left = lum[gy1:gy2, :gutter_w]
    gutter_right = lum[gy1:gy2, width - gutter_w :]
    gutter_pixels = np.concatenate([gutter_left.ravel(), gutter_right.ravel()])
    canvas_median = float(np.median(gutter_pixels))

    interior_lum = lum[gy1:gy2, int(width * 0.08) : int(width * 0.92)]
    interior_s = s[gy1:gy2, int(width * 0.08) : int(width * 0.92)]
    interior_g = grad[gy1:gy2, int(width * 0.08) : int(width * 0.92)]
    card_candidates = interior_lum[(interior_s < 0.06) & (interior_g < 4.0)]
    if card_candidates.size > 50:
        if is_dark:
            card_median = float(np.percentile(card_candidates, 75))
        else:
            card_median = float(np.percentile(card_candidates, 85))
    else:
        card_median = float(np.percentile(interior_lum, 85))
    card_canvas_delta = float(abs(card_median - canvas_median))

    ws_min, ws_max = budgets["whitespaceRatio"]
    bc_min, bc_max = budgets["brandColorAreaPct"]
    min_div = int(budgets["minIconPaletteDiversity"])
    max_void = float(budgets["maxOrphanVoidScore"])
    min_delta = float(budgets["minCardCanvasLuminanceDelta"])

    score = 100.0
    diagnostics = []

    if whitespace_ratio < ws_min:
        penalty = min(22.0, (ws_min - whitespace_ratio) * 120.0 + 4.0)
        score -= penalty
        diagnostics.append(
            f"whitespaceRatio {whitespace_ratio:.3f} below {ws_min:.2f} (screen feels crowded)"
        )
    elif whitespace_ratio > ws_max:
        penalty = min(18.0, (whitespace_ratio - ws_max) * 100.0 + 3.0)
        score -= penalty
        diagnostics.append(
            f"whitespaceRatio {whitespace_ratio:.3f} above {ws_max:.2f} (screen feels overly sparse)"
        )

    if brand_color_area_pct < bc_min:
        penalty = min(24.0, (bc_min - brand_color_area_pct) * 8.0 + 4.0)
        score -= penalty
        diagnostics.append(
            f"brandColorAreaPct {brand_color_area_pct:.2f}% below {bc_min:.1f}% (monochrome visual energy)"
        )
    elif brand_color_area_pct > bc_max:
        penalty = min(22.0, (brand_color_area_pct - bc_max) * 2.5 + 4.0)
        score -= penalty
        diagnostics.append(
            f"brandColorAreaPct {brand_color_area_pct:.2f}% above {bc_max:.1f}% (excessive chromatic saturation)"
        )

    if icon_palette_diversity < min_div:
        penalty = min(26.0, (min_div - icon_palette_diversity) * 12.0)
        score -= penalty
        diagnostics.append(
            f"iconPaletteDiversity {icon_palette_diversity} below {min_div} (monochrome icon grid)"
        )

    if orphan_void_score > max_void:
        penalty = min(28.0, (orphan_void_score - max_void) * 65.0 + 6.0)
        score -= penalty
        diagnostics.append(
            f"orphanVoidScore {orphan_void_score:.3f} above {max_void:.2f} (asymmetric right-side row voids)"
        )

    if card_canvas_delta < min_delta:
        penalty = min(16.0, (min_delta - card_canvas_delta) * 5.0 + 3.0)
        score -= penalty
        diagnostics.append(
            f"cardCanvasLuminanceDelta {card_canvas_delta:.2f} below {min_delta:.1f} (flat invisible card elevation)"
        )

    overall_score = int(round(max(0.0, min(100.0, score))))

    return {
        "file": str(image_path),
        "dimensions": [width, height],
        "mode": "dark" if is_dark else "light",
        "whitespaceRatio": round(whitespace_ratio, 4),
        "brandColorAreaPct": round(brand_color_area_pct, 2),
        "iconPaletteDiversity": icon_palette_diversity,
        "orphanVoidScore": round(orphan_void_score, 4),
        "cardCanvasLuminanceDelta": round(card_canvas_delta, 2),
        "overallScore": overall_score,
        "diagnostics": diagnostics,
        "meta": {
            "contentBands": content_bands,
            "voidBands": void_bands,
            "canvasMedianLum": round(canvas_median, 2),
            "cardMedianLum": round(card_median, 2),
            "activeHueBinsDeg": [idx * 30 for idx in diverse_buckets],
            "hueBucketSharesPct": bucket_shares,
        },
    }


def main():
    if len(sys.argv) < 2:
        sys.stderr.write("Usage: analyze-screenshot.py <image.png> [image2.png ...]\n")
        sys.exit(1)

    repo_root = Path(__file__).resolve().parents[2]
    budgets = load_budgets(repo_root / "visual-dna" / "enterprise-mobile.json")

    results = []
    for arg in sys.argv[1:]:
        p = Path(arg)
        if not p.exists():
            sys.stderr.write(f"Missing file: {p}\n")
            sys.exit(1)
        results.append(analyze_image(p, budgets))

    output = results[0] if len(results) == 1 else results
    print(json.dumps(output, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
