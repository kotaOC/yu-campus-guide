"""
山口大学シラバス スクレイパー（時間割アプリ用）
================================================

アプリで使うために、シラバス詳細ページから以下だけを抜き出します。
- 授業コード
- 年度
- 科目名
- 英語名
- 担当教員
- 開講学部
- 開講期
- 曜日
- 時限
- 曜日時限
- 単位数
- 詳細URL

使い方:
  uv run python yamaguchi_syllabus_scraper.py detail --lct_cd 3261112050 --year 2026
  uv run python yamaguchi_syllabus_scraper.py detail --lct_cd 3261112050 --year 2026 -o subject.json
"""

import argparse
import json
import re
import time
from dataclasses import asdict, dataclass
from typing import Optional

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://www.kyoumu.jimu.yamaguchi-u.ac.jp"
DETAIL_URL = f"{BASE_URL}/Portal/Public/SyllabusV2/DetailMain.aspx"
SLEEP_SEC = 1.5

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; YU-Syllabus-App/1.0)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "ja,en;q=0.9",
}

DAY_MAP = {
    "月": "月曜日",
    "火": "火曜日",
    "水": "水曜日",
    "木": "木曜日",
    "金": "金曜日",
    "土": "土曜日",
    "日": "日曜日",
}


@dataclass
class TimetableSubject:
    lct_cd: str = ""
    year: int = 2026
    subject_name: str = ""
    subject_name_en: str = ""
    teacher: str = ""
    faculty: str = ""
    semester: str = ""
    day: str = ""
    period: str = ""
    day_period: str = ""
    credits: str = ""
    detail_url: str = ""


def clean_teacher(text: str) -> str:
    """古賀  毅[KOGA Tsuyoshi] → 古賀 毅"""
    text = re.sub(r"\[.*?\]", "", text)
    text = text.replace("　", " ")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def split_day_period(day_period: str) -> tuple[str, str]:
    """火5～8 → 火曜日, 5～8 / 月曜日 3時限 → 月曜日, 3"""
    s = day_period.strip().replace(" ", "")
    if not s:
        return "", ""

    # 例: 火5～8, 月3, 金10
    m = re.match(r"([月火水木金土日])(?:曜日)?([0-9０-９]+(?:[～〜\-－][0-9０-９]+)?)", s)
    if m:
        day = DAY_MAP.get(m.group(1), m.group(1))
        period = m.group(2).translate(str.maketrans("０１２３４５６７８９", "0123456789"))
        return day, period

    # 例: 月曜日3時限
    m = re.match(r"(月曜日|火曜日|水曜日|木曜日|金曜日|土曜日|日曜日)([0-9０-９]+)", s)
    if m:
        period = m.group(2).translate(str.maketrans("０１２３４５６７８９", "0123456789"))
        return m.group(1), period

    return "", ""


def get_next_value(lines: list[str], label: str, offset: int = 1) -> str:
    try:
        i = lines.index(label)
        return lines[i + offset] if i + offset < len(lines) else ""
    except ValueError:
        return ""


def parse_detail(html: str, lct_cd: str, year: int, detail_url: str) -> TimetableSubject:
    soup = BeautifulSoup(html, "lxml")
    lines = [line.strip() for line in soup.get_text("\n", strip=True).split("\n") if line.strip()]

    item = TimetableSubject(lct_cd=lct_cd, year=year, detail_url=detail_url)

    # 山口大学シラバスの上部表は、ラベルが横並び→値も横並びになる。
    # そのため「ラベルの次」ではなく、まとまった並びから固定位置で取る。
    # 例:
    # 開講年度 / 開講学部等 / 2026 / 大学院...
    # 開講学期 / 曜日時限 / 授業形態 / ... / 前期 / 火5～8 / 演習 / ...
    if "開講年度" in lines and "開講学部等" in lines:
        idx = lines.index("開講年度")
        # idx+2 = 年度, idx+3 = 学部
        if idx + 3 < len(lines):
            item.faculty = lines[idx + 3]

    if "開講学期" in lines and "曜日時限" in lines:
        idx = lines.index("開講学期")
        # idx+4 = 学期, idx+5 = 曜日時限
        if idx + 5 < len(lines):
            item.semester = lines[idx + 4]
            item.day_period = lines[idx + 5]
            item.day, item.period = split_day_period(item.day_period)

    if "時間割番号" in lines and "科目名[英文名]" in lines:
        idx = lines.index("時間割番号")
        # idx+4 = 時間割番号, idx+5 = 科目名[英文名], idx+6 = 使用言語, idx+7 = 単位数
        if idx + 7 < len(lines):
            item.lct_cd = lines[idx + 4]
            subject = lines[idx + 5]
            item.credits = lines[idx + 7]
            m = re.match(r"(.+?)\[(.*?)\]$", subject)
            if m:
                item.subject_name = m.group(1).strip()
                item.subject_name_en = m.group(2).strip()
            else:
                item.subject_name = subject.strip()

    # 担当教員は「担当教員[ローマ字表記]」の次を使う。
    # 責任教員欄は「メディア授業」を挟む場合があるため、通常の担当教員欄を優先。
    teacher_raw = get_next_value(lines, "担当教員[ローマ字表記]", 1)
    if teacher_raw:
        item.teacher = clean_teacher(teacher_raw)
    else:
        # フォールバック: 責任教員欄の2つ後に教員名が出ることが多い
        teacher_raw = get_next_value(lines, "担当教員（責任）[ローマ字表記]", 2)
        item.teacher = clean_teacher(teacher_raw)

    return item


class YUSyllabusScraper:
    def __init__(self, sleep_sec: float = SLEEP_SEC):
        self.session = requests.Session()
        self.session.headers.update(HEADERS)
        self.sleep_sec = sleep_sec

    def get_detail(self, lct_cd: str, year: int = 2026, lang: int = 1) -> TimetableSubject:
        url = f"{DETAIL_URL}?lct_year={year}&lct_cd={lct_cd}&je_cd={lang}"
        print(f"[GET] {url}")
        time.sleep(self.sleep_sec)
        resp = self.session.get(url, timeout=30)
        resp.raise_for_status()
        resp.encoding = "utf-8"
        return parse_detail(resp.text, lct_cd, year, url)


def cmd_detail(args):
    scraper = YUSyllabusScraper()
    item = scraper.get_detail(args.lct_cd, args.year, args.lang)

    data = asdict(item)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"→ {args.output} に保存しました")
    else:
        print(json.dumps(data, ensure_ascii=False, indent=2))


def main():
    parser = argparse.ArgumentParser(description="山口大学シラバス スクレイパー（時間割アプリ用）")
    sub = parser.add_subparsers(dest="command", required=True)

    p_detail = sub.add_parser("detail", help="授業コード指定で時間割アプリ用データを取得")
    p_detail.add_argument("--lct_cd", required=True, help="授業コード / 時間割番号")
    p_detail.add_argument("--year", type=int, default=2026, help="年度")
    p_detail.add_argument("--lang", type=int, default=1, choices=[1, 2], help="1=日本語, 2=英語")
    p_detail.add_argument("--output", "-o", help="JSON出力ファイルパス")
    p_detail.set_defaults(func=cmd_detail)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
