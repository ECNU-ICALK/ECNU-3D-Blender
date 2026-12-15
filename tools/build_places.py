#!/usr/bin/env python3
"""Rebuild the homepage's place search. Run python3 tools/build_places.py."""
import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

# The keys name specific views, not all buildings near a viewpoint.
VIEWS = {
    "中山北路正门": "gate", "群贤堂": "green", "大草坪 · I ♥ ECNU": "green",
    "思群堂": "hall", "办公楼": "office", "丽虹桥北岸": "bridge",
    "三馆前大草坪南缘": "west", "文科大楼": "arts", "数学馆": "math",
    "图书馆": "books", "计算机楼": "computer", "理科大楼": "towers",
    "理科三馆 · 地理馆": "geo", "格致楼": "physics", "老图书馆": "river",
    "共青场": "stadium",
}
# Common short forms, historical names, and the location of the corresponding view.
SYNONYMS = {
    "中山北路正门": ["正门", "中山北路校门", "校门口", "大门"],
    "群贤堂": ["文史楼"], "格致楼": ["物理楼", "原物理楼"],
    "理科大楼": ["计算机学院", "中文系", "双塔"],
    "计算机楼": ["115 教室", "115 阶梯教室"],
    "大草坪 · I ♥ ECNU": ["大草坪", "I love ECNU"],
    "丽虹桥北岸": ["丽虹桥", "丽娃河"], "老图书馆": ["丽娃河"],
    "图书馆": ["逸夫图书馆"], "共青场": ["共青操场"],
    "理科三馆 · 地理馆": ["地理馆", "理科三馆"],
    "思群堂": ["大礼堂"], "河西食堂": ["河西餐厅"],
    "丽娃支河": ["赤水桥"],
}
CAPTIONS = {
    "理科大楼": "计算机科学与技术学院、软件工程学院等",
    "计算机楼": "数据科学与工程学院教务办公点，另有 115 阶梯教室",
    "数学馆": "数据科学与工程学院通讯地址",
    "理科三馆 · 地理馆": "中国现代城市研究中心、地理科学学院部分教师办公室",
    "文科大楼": "教育学部办公与招生联络点",
    "群贤堂": "原文史楼，校史人物展陈",
    "格致楼": "原物理楼，国际学生中心",
    "办公楼": "机关党委、发展规划部及审计处流动工位",
    "思群堂": "大礼堂，1951 年华东师范大学成立典礼会址",
    "中山北路正门": "沿华夏路向西，过丽虹桥前往理科大楼",
    "大草坪 · I ♥ ECNU": "群贤堂前的草坪与立体字",
    "丽虹桥北岸": "从丽虹桥看丽娃河",
    "老图书馆": "丽娃河畔的老图书馆",
    "三馆前大草坪南缘": "从三馆前眺望草坪",
    "共青场": "看台、跑道与接力标记",
    "南操场": "跑道、跳远沙坑和球门",
    "河东篮球场": "模型中的 5 块篮球场地",
    "共青场北侧篮球场": "模型中的 5 块篮球场地",
    "河西半场篮球区": "模型中的 4 块半场",
    "北区网球场": "球场边线、网带与立柱",
    "共青场北侧网球区": "球场边线、网带与立柱",
    "河西排球场": "球网两侧的红白标志杆",
    "共青场北侧羽毛球区": "球场边线、网带与立柱",
    "附校运动区": "球场边线与球网",
    "夏雨岛北侧芦苇丛": "芦竹、芦苇和黑水鸡",
    "夏雨岛南端荷塘": "从荷塘望向丽虹桥",
    "逸夫楼西侧河畔": "河岸与水生植物",
    "丽娃支河": "从赤水桥望向西北侧的支河",
    "夏雨岛西桥": "桥面铺石、栏柱与桥拱",
    "夏雨岛东桥": "桥面铺石、栏柱与桥拱",
    "丽娃支河石桥": "桥面铺石、栏柱与桥拱",
    "夏雨岛木步桥": "桥面板、木纹与固定件",
    "夏雨岛林下木椅": "树下的三人靠背椅",
    "夏雨岛东桥外木椅": "桥边的三人靠背椅",
    "丽娃河东岸木椅": "河边的三人靠背椅",
    "共青场河岸长椅": "河边的三人靠背椅",
    "支河西侧木凳": "河边的低木凳",
    "图书馆前五边形水池": "五边形喷泉与石质池沿",
    "河东球场围网外": "围网旁的自行车停放区",
    "办公楼前花境": "苏铁绿篱与五星花",
    "群贤堂前庭花境": "门廊两侧的花境",
    "河西餐厅东南花坛": "食堂东南侧的秋季花带",
    "思群堂门前广场": "白柱、台阶与门前的石板路",
    "枣阳路老校门内侧": "四柱老校门与石板路",
    "金沙江路门 · 光华路北端": "旧图所示的北侧入口，改造后面貌待核",
    "河西餐厅外侧步道": "步道旁的垃圾分类设施",
}


def rows(file):
    section = ""
    for line in file.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            section = line[3:].strip()
        if section == "待定位资料" or not line.startswith("| "):
            continue
        fields = [cell.strip() for cell in line.split("|")[1:-1]]
        if fields[0] in ("校图号", "---"):
            continue
        fields[1] = re.sub(r"\[([^]]+)\]\([^)]+\)", r"\1", fields[1])
        yield section, fields


def build(repo):
    docs = repo / "docs"
    units = defaultdict(list)
    for section, (tag, title, unit, kind, *_) in rows(docs / "UNITS.md"):
        units[section, tag, title].append((unit, kind))
    areas = {p["name"]: p for p in json.loads((repo / "web/src/atlas.json").read_text(encoding="utf-8"))}
    years = (repo / "lesson/src/times.js").read_text(encoding="utf-8")
    spots = set(re.findall(r"^\s*(\w+):\[", years.split("export const spots={", 1)[1].split("}", 1)[0], re.M))
    if not spots.issuperset(VIEWS.values()) or "[2026," not in years:
        raise ValueError("Update view keys and year to match lesson/src/times.js")
    result = []
    for section, (tag, title, source, *_) in rows(docs / "ATLAS.md"):
        area = areas[title]["area"]
        if areas[title]["tag"] != (tag if tag != "—" else ""):
            raise ValueError(f"Map number mismatch for {title}")
        refs = units.pop((section, tag, title), [])
        aliases = [unit for unit, _ in refs] + SYNONYMS.get(title, [])
        parts = []
        if tag != "—":
            aliases.extend([tag, "校图" + tag, "校图号" + tag])
            parts.append("校图 " + tag)
        if area != "室外":
            parts.append(area)
            aliases.append(area)
        if source == "仅标位置":
            parts.append("旧校图标记，现况待核")
        elif title in CAPTIONS:
            parts.append(CAPTIONS[title])
        elif refs:
            unit, kind = refs[0]
            parts.append((unit + " · " if unit != title else "") + kind)
        else:
            parts.append(source)
        if title in VIEWS:
            url = f"./lesson/?spot={VIEWS[title]}&year=2026"
        else:
            file = "UNITS" if refs else "ATLAS"
            url = f"https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/docs/{file}.md#{section}"
        detail = " · ".join(parts)
        if len(detail) > 45:
            raise ValueError(f"Shorten caption for {title}")
        result.append(dict(title=title, section=section, aliases=list(dict.fromkeys(aliases)), detail=detail, url=url))
    if units or len(result) != 123 or len({r["title"] for r in result}) != 123:
        raise ValueError("Check place names, unit links and location count against docs/ATLAS.md")
    return result


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[1])
    args.add_argument("--output", type=Path)
    opts = args.parse_args()
    dest = opts.output or opts.repo / "docs/home/places.json"
    data = build(opts.repo)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text("[\n" + ",\n".join(json.dumps(row, ensure_ascii=False) for row in data) + "\n]\n", encoding="utf-8")
    print(f"{len(data)} places, {sum(x['url'].startswith('./lesson/') for x in data)} with campus views")
