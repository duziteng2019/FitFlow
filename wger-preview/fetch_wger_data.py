# -*- coding: utf-8 -*-
"""
wger.de 公开 API 数据采集脚本 (可重复运行, 已下载图片会自动跳过)
------------------------------------------------------------------
产出:
  ~/wger-data/exercises.json    健身动作库 828 条 (中英双语 + 完整许可元数据)
  ~/wger-data/ingredients.json  中文营养食材库 3029 条
  ~/wger-data/images/           动作缩略图 260 张 (文件名: 动作ID_图片ID.ext)

实测事实 (2026-08-02, 采集自 wger.de):
  1. 语言 ID: de=1, en=2, zh=24   —— 需求文档中的 language=8 不存在
  2. 图片许可分布: license=1 (CC-BY-SA 3.0) 88 张, license=2 (CC-BY-SA 4.0) 272 张
     license=3 (CC0) / 4 (CC-BY 4.0) 实际为 0 张 -> 按用户决策放宽至 CC-BY-SA,
     并逐条写入 commercial_safe 字段供业务层取舍
  3. 视频 78 个全部为 license=2, 仅保留元数据不下载
  4. 关键陷阱: exerciseinfo 内嵌的 images[].thumbnails 恒为 null,
     必须单独请求 /exerciseimage/ 端点补全缩略图 URL, 否则会回退下载
     3-6MB 的 AI 生成原图 (实测单张 5.7MB, 全量将超 1.5GB)
  5. /ingredient/search/ 端点已下线 (404); 改用 ?language=24 直接过滤,
     3029 条中文食材仅需 31 次请求, 远优于遍历 306 万条全库
  6. 食材数据源全部为 Open Food Facts, 许可为 ODbL (数据库 share-alike)
"""
import collections
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# ---------------------------------------------------------------- 配置
BASE = "https://wger.de/api/v2"
OUT_DIR = os.path.join(os.path.expanduser("~"), "wger-data")
IMG_DIR = os.path.join(OUT_DIR, "images")
UA = {"User-Agent": "FitFlow-dataset/1.0 (local research; +https://wger.de)"}

LANG_EN, LANG_ZH = 2, 24
LICENSE_NAME = {
    1: "CC-BY-SA 3.0",
    2: "CC-BY-SA 4.0",
    3: "CC0 (Public Domain)",
    4: "CC-BY 4.0",
    5: "ODbL",
}
ALLOWED_MEDIA_LICENSES = {1, 2, 3, 4}
COMMERCIAL_SAFE_LICENSES = {3, 4}

PAGE_SIZE = 100
RATE_SLEEP = 0.6      # 列表请求间隔, 未认证限流约 100 req/min
IMG_SLEEP = 0.25      # 图片下载间隔
MAX_RETRY = 3
BACKOFF = 2           # 退避基数(秒)

STATS = {"requests": 0, "retries": 0, "failures": 0}


# ---------------------------------------------------------------- HTTP
def http_get(url, binary=False, timeout=45):
    """带重试与指数退避的 GET。失败抛出最后一次异常。"""
    last_err = None
    for attempt in range(1, MAX_RETRY + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read()
            STATS["requests"] += 1
            return raw if binary else json.loads(raw.decode("utf-8"))
        except Exception as exc:  # noqa: BLE001 - 网络层需宽捕获
            last_err = exc
            STATS["retries"] += 1
            wait = BACKOFF * attempt
            if getattr(exc, "code", None) == 429:   # 触发限流, 加倍等待
                wait = max(wait, 10)
            if attempt < MAX_RETRY:
                print(f"    ! 第 {attempt} 次失败 ({exc}), {wait}s 后重试")
                time.sleep(wait)
    STATS["failures"] += 1
    raise last_err


def paginate(endpoint, extra=""):
    """按 offset 翻页拉取全部结果, 遇空页或无 next 停止。"""
    items, offset, total = [], 0, None
    while True:
        url = f"{BASE}/{endpoint}/?format=json&limit={PAGE_SIZE}&offset={offset}{extra}"
        try:
            data = http_get(url)
        except Exception as exc:  # noqa: BLE001
            print(f"    ! 分页 offset={offset} 最终失败, 跳过: {exc}")
            offset += PAGE_SIZE
            if total is not None and offset >= total:
                break
            continue
        results = data.get("results") or []
        if not results:
            break
        items.extend(results)
        total = data.get("count", total)
        print(f"    {len(items)}/{total}", end="\r", flush=True)
        if not data.get("next"):
            break
        offset += PAGE_SIZE
        time.sleep(RATE_SLEEP)
    print(f"    {len(items)}/{total}  完成")
    return items


# ---------------------------------------------------------------- 工具
TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")
CN_RE = re.compile(r"[\u4e00-\u9fff]")


def clean_html(text):
    if not text:
        return ""
    text = TAG_RE.sub(" ", text)
    text = (text.replace("&nbsp;", " ").replace("&amp;", "&")
                .replace("&lt;", "<").replace("&gt;", ">").replace("&#39;", "'"))
    return WS_RE.sub(" ", text).strip()


def pick_translation(translations, lang_id):
    for t in translations or []:
        if t.get("language") == lang_id:
            return t
    return None


def license_block(obj):
    lic = obj.get("license")
    return {
        "license_id": lic,
        "license_name": LICENSE_NAME.get(lic, f"unknown({lic})"),
        "license_author": obj.get("license_author") or "",
        "license_title": obj.get("license_title") or "",
        "license_object_url": obj.get("license_object_url") or "",
        "commercial_safe": lic in COMMERCIAL_SAFE_LICENSES,
    }


def ext_from_url(url, default=".png"):
    ext = os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
    return ext if ext in (".png", ".jpg", ".jpeg", ".gif", ".webp") else default


# ---------------------------------------------------------------- 动作库
def fetch_image_index():
    """
    关键修正: exerciseinfo 内嵌的 images[].thumbnails 恒为 null,
    必须单独拉 /exerciseimage/ 取缩略图 URL, 否则会回退下载 5MB 级原图。
    实测 360 张图中 355 张有 small 缩略图。
    """
    print("[0/4] 建立图片缩略图索引 (exerciseimage)...")
    idx = {im.get("id"): (im.get("thumbnails") or {}) for im in paginate("exerciseimage")}
    have = sum(1 for v in idx.values() if v.get("small"))
    print(f"    索引 {len(idx)} 张, 其中 {have} 张含 small 缩略图")
    return idx


def build_exercises(thumb_index):
    print("[1/4] 拉取动作数据 (exerciseinfo)...")
    raw_items = paginate("exerciseinfo")

    rows = []
    img_license_counter = collections.Counter()
    vid_license_counter = collections.Counter()
    zh_name_hits = zh_desc_hits = dropped_images = 0

    for it in raw_items:
        tr_en = pick_translation(it.get("translations"), LANG_EN)
        tr_zh = pick_translation(it.get("translations"), LANG_ZH)

        name_en = (tr_en or {}).get("name", "").strip()
        name_zh = (tr_zh or {}).get("name", "").strip()
        desc_en = clean_html((tr_en or {}).get("description", ""))
        desc_zh = clean_html((tr_zh or {}).get("description", ""))
        if name_zh:
            zh_name_hits += 1
        if desc_zh:
            zh_desc_hits += 1

        # --- 图片: 许可过滤 + 主图优先 ---
        kept_images = []
        for im in it.get("images", []) or []:
            lic = im.get("license")
            img_license_counter[lic] += 1
            if lic not in ALLOWED_MEDIA_LICENSES:
                dropped_images += 1
                continue
            thumbs = im.get("thumbnails") or thumb_index.get(im.get("id")) or {}
            kept_images.append({
                "image_id": im.get("id"),
                "is_main": bool(im.get("is_main")),
                "url_small": thumbs.get("small") or "",
                "url_medium": thumbs.get("medium") or "",
                "url_original": im.get("image") or "",
                "is_ai_generated": bool(im.get("is_ai_generated")),
                **license_block(im),
            })
        kept_images.sort(key=lambda x: (not x["is_main"], x["image_id"] or 0))

        # --- 视频: 同规则过滤, 仅存元数据 ---
        kept_videos = []
        for vd in it.get("videos", []) or []:
            lic = vd.get("license")
            vid_license_counter[lic] += 1
            if lic not in ALLOWED_MEDIA_LICENSES:
                continue
            kept_videos.append({
                "video_id": vd.get("id"),
                "url": vd.get("video") or "",
                "duration": vd.get("duration"),
                "size": vd.get("size"),
                **license_block(vd),
            })

        cat = it.get("category") or {}
        rows.append({
            "id": it.get("id"),
            "uuid": it.get("uuid", ""),
            "name": name_en or name_zh,
            "name_en": name_en,
            "name_zh": name_zh,
            "description": desc_en or desc_zh,
            "description_en": desc_en,
            "description_zh": desc_zh,
            "category": cat.get("name", ""),
            "category_id": cat.get("id"),
            "muscles": [{"id": m.get("id"), "name": m.get("name", ""),
                         "name_en": m.get("name_en", "")} for m in it.get("muscles") or []],
            "muscles_secondary": [{"id": m.get("id"), "name": m.get("name", ""),
                                   "name_en": m.get("name_en", "")}
                                  for m in it.get("muscles_secondary") or []],
            "equipment": [{"id": e.get("id"), "name": e.get("name", "")}
                          for e in it.get("equipment") or []],
            "images": kept_images,
            "videos": kept_videos,
            "image_local_path": "",           # 下载后回填
            "image_license_id": None,
            "license_author": "",
            "exercise_license_id": it.get("license"),
            "exercise_license_author": it.get("license_author") or "",
            "source_url": f"https://wger.de/en/exercise/{it.get('id')}/view/",
        })

    meta = {
        "img_license_counter": img_license_counter,
        "vid_license_counter": vid_license_counter,
        "zh_name_hits": zh_name_hits,
        "zh_desc_hits": zh_desc_hits,
        "dropped_images": dropped_images,
    }
    return rows, meta


def download_images(rows):
    """下载每个动作的首选图 (small 优先, 回退 medium)。失败跳过不中断。"""
    print("[2/4] 下载动作图片...")
    os.makedirs(IMG_DIR, exist_ok=True)
    targets = [r for r in rows if r["images"]]
    ok = skipped = failed = no_thumb = 0

    for idx, row in enumerate(targets, 1):
        img = row["images"][0]                     # 已按 is_main 排序
        # 仅下载缩略图: 原图为 AI 生成大图(实测 3-6MB/张), 明确不下载以省空间
        url = img["url_small"] or img["url_medium"]
        if not url:
            no_thumb += 1
            row["image_note"] = "no_thumbnail_available (原图过大, 已跳过下载)"
            row["image_license_id"] = img["license_id"]
            row["license_author"] = img["license_author"]
            continue

        fname = f"{row['id']}_{img['image_id']}{ext_from_url(url)}"
        fpath = os.path.join(IMG_DIR, fname)

        if os.path.exists(fpath) and os.path.getsize(fpath) > 0:
            skipped += 1
        else:
            try:
                blob = http_get(url, binary=True, timeout=60)
                with open(fpath, "wb") as fh:
                    fh.write(blob)
                ok += 1
            except Exception as exc:  # noqa: BLE001
                print(f"    ! 图片下载失败 exercise={row['id']} image={img['image_id']}: {exc}")
                failed += 1
                continue
            time.sleep(IMG_SLEEP)

        row["image_local_path"] = os.path.join("images", fname).replace("\\", "/")
        row["image_license_id"] = img["license_id"]
        row["license_author"] = img["license_author"]

        if idx % 40 == 0:
            print(f"    {idx}/{len(targets)}")

    print(f"    新下载 {ok} / 已存在 {skipped} / 失败 {failed} / 无缩略图跳过 {no_thumb}")
    return {"ok": ok, "skipped": skipped, "failed": failed,
            "no_thumb": no_thumb, "targets": len(targets)}


# ---------------------------------------------------------------- 食材库
def build_ingredients():
    print("[3/4] 拉取中文营养食材 (language=24)...")
    raw = paginate("ingredient", extra=f"&language={LANG_ZH}")
    rows = []
    for it in raw:
        rows.append({
            "id": it.get("id"),
            "name": it.get("name", ""),
            "common_name": it.get("common_name") or "",
            "brand": it.get("brand") or "",
            "energy": it.get("energy"),                       # kcal / 100g
            "protein": it.get("protein"),
            "carbohydrates": it.get("carbohydrates"),
            "carbohydrates_sugar": it.get("carbohydrates_sugar"),
            "fat": it.get("fat"),
            "fat_saturated": it.get("fat_saturated"),
            "fiber": it.get("fiber"),
            "sodium": it.get("sodium"),
            "is_vegan": it.get("is_vegan"),
            "is_vegetarian": it.get("is_vegetarian"),
            "weight_units": [{"name": w.get("name", ""), "gram": w.get("gram")}
                             for w in it.get("weight_units") or []],
            "source_name": it.get("source_name") or "",
            "source_url": it.get("source_url") or "",
            "has_chinese_name": bool(CN_RE.search(it.get("name") or "")
                                     or CN_RE.search(it.get("common_name") or "")),
            **license_block(it),
        })
    return rows


# ---------------------------------------------------------------- 校验
def verify(path, required_fields, label):
    print(f"\n--- 校验 {label} ---")
    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    assert isinstance(data, list), f"{label} 顶层必须是数组"
    print(f"  JSON 可加载: 是 | 顶层类型: 数组 | 条目数: {len(data)}")

    missing = collections.Counter()
    for row in data:
        for f in required_fields:
            if f not in row:
                missing[f] += 1
    print("  字段缺失: " + (str(dict(missing)) if missing
                            else f"无 (全部 {len(required_fields)} 个必需字段 100% 存在)"))

    nulls = {f: sum(1 for r in data if r.get(f) in (None, "", [])) for f in required_fields}
    print("  空值统计: " + str({k: v for k, v in nulls.items() if v}))

    print("  前 3 条样例:")
    for row in data[:3]:
        preview = {k: row.get(k) for k in required_fields[:7]}
        print("    " + json.dumps(preview, ensure_ascii=False)[:290])
    return data


# ---------------------------------------------------------------- 主流程
def main():
    t0 = time.time()
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(IMG_DIR, exist_ok=True)

    thumb_index = fetch_image_index()
    exercises, meta = build_exercises(thumb_index)
    img_stats = download_images(exercises)

    ex_path = os.path.join(OUT_DIR, "exercises.json")
    with open(ex_path, "w", encoding="utf-8") as fh:
        json.dump(exercises, fh, ensure_ascii=False, indent=1)
    print(f"    写入 {ex_path}")

    ingredients = build_ingredients()
    ing_path = os.path.join(OUT_DIR, "ingredients.json")
    with open(ing_path, "w", encoding="utf-8") as fh:
        json.dump(ingredients, fh, ensure_ascii=False, indent=1)
    print(f"    写入 {ing_path}")

    # ---------------- 统计 ----------------
    print("\n" + "=" * 64)
    print("采集统计")
    print("=" * 64)
    print(f"动作总数            : {len(exercises)}")
    n = max(len(exercises), 1)
    print(f"  含中文名           : {meta['zh_name_hits']} ({meta['zh_name_hits'] / n * 100:.1f}%)")
    print(f"  含中文描述         : {meta['zh_desc_hits']} ({meta['zh_desc_hits'] / n * 100:.1f}%)")
    print(f"  有图动作           : {img_stats['targets']}")
    print(f"\n图片许可分布 (API 原始 {sum(meta['img_license_counter'].values())} 张):")
    for lic, cnt in sorted(meta["img_license_counter"].items(), key=lambda x: (x[0] or 0)):
        tag = "商用安全" if lic in COMMERCIAL_SAFE_LICENSES else "需署名 + 同协议共享"
        print(f"  license={lic:<2} {LICENSE_NAME.get(lic, '?'):<22} {cnt:>4} 张  [{tag}]")
    print(f"  按许可丢弃         : {meta['dropped_images']} 张")
    print(f"  本地图片           : 新下载 {img_stats['ok']} / 复用 {img_stats['skipped']} "
          f"/ 失败 {img_stats['failed']} / 无缩略图跳过 {img_stats['no_thumb']}")
    if os.path.isdir(IMG_DIR):
        files = [f for f in os.listdir(IMG_DIR) if os.path.isfile(os.path.join(IMG_DIR, f))]
        total_bytes = sum(os.path.getsize(os.path.join(IMG_DIR, f)) for f in files)
        print(f"  图片目录           : {len(files)} 张, {total_bytes / 1024 / 1024:.1f} MB, "
              f"平均 {total_bytes / max(len(files), 1) / 1024:.0f} KB")

    vids = sum(len(r["videos"]) for r in exercises)
    print(f"\n视频 (API 原始 {sum(meta['vid_license_counter'].values())} 个, 保留 {vids} 个, 仅存元数据):")
    for lic, cnt in sorted(meta["vid_license_counter"].items(), key=lambda x: (x[0] or 0)):
        print(f"  license={lic:<2} {LICENSE_NAME.get(lic, '?'):<22} {cnt:>4} 个")

    print(f"\n食材总数            : {len(ingredients)}")
    m = max(len(ingredients), 1)
    zh_named = sum(1 for r in ingredients if r["has_chinese_name"])
    with_energy = sum(1 for r in ingredients if r["energy"] is not None)
    print(f"  名称含中文字符     : {zh_named} ({zh_named / m * 100:.1f}%)")
    print(f"  含热量数据         : {with_energy} ({with_energy / m * 100:.1f}%)")
    src = collections.Counter(r["source_name"] or "(空)" for r in ingredients)
    print(f"  数据来源 Top3      : {dict(src.most_common(3))}")
    ing_lic = collections.Counter(r["license_id"] for r in ingredients)
    print("  食材许可分布       : "
          + ", ".join(f"{LICENSE_NAME.get(k, k)}={v}"
                      for k, v in sorted(ing_lic.items(), key=lambda x: (x[0] or 0))))

    print(f"\n网络请求            : 成功 {STATS['requests']} / 重试 {STATS['retries']} "
          f"/ 彻底失败 {STATS['failures']}")
    print(f"耗时                : {time.time() - t0:.1f}s")

    # ---------------- 校验 ----------------
    verify(ex_path,
           ["id", "name", "name_en", "name_zh", "description", "category", "muscles",
            "equipment", "image_local_path", "license_author", "image_license_id"],
           "exercises.json")
    verify(ing_path,
           ["id", "name", "common_name", "brand", "energy", "protein",
            "carbohydrates", "fat", "fiber", "sodium", "is_vegan",
            "is_vegetarian", "weight_units", "source_name"],
           "ingredients.json")

    print("\n全部完成。输出目录: " + OUT_DIR)


if __name__ == "__main__":
    main()
