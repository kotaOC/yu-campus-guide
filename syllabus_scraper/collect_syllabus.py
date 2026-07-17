"""
複数の授業コードを codes.txt から読み込み、山口大学シラバスをまとめて取得して
時間割アプリ用の syllabus.json を作るスクリプト。

前提:
  同じフォルダに以下の3つを置く
  - yamaguchi_syllabus_scraper.py
  - codes.txt
  - collect_syllabus.py  ← このファイル

実行:
  uv run python collect_syllabus.py
"""

import json
from dataclasses import asdict
from pathlib import Path

from yamaguchi_syllabus_scraper import YUSyllabusScraper

YEAR = 2026
CODES_FILE = Path("codes.txt")
OUTPUT_FILE = Path("syllabus.json")
FAILED_FILE = Path("failed_codes.txt")


def read_codes(path: Path) -> list[str]:
    if not path.exists():
        raise FileNotFoundError(f"{path} が見つかりません。同じフォルダに codes.txt を置いてください。")

    codes: list[str] = []
    seen: set[str] = set()

    for line in path.read_text(encoding="utf-8").splitlines():
        code = line.strip()
        if not code:
            continue

        # URLを貼ってしまった場合でも lct_cd=xxxx から取り出す
        if "lct_cd=" in code:
            code = code.split("lct_cd=", 1)[1].split("&", 1)[0].strip()

        # 数字だけ残す。余計な空白や記号対策。
        code = "".join(ch for ch in code if ch.isdigit())

        if code and code not in seen:
            codes.append(code)
            seen.add(code)

    return codes


def main() -> None:
    codes = read_codes(CODES_FILE)
    print(f"授業コード数: {len(codes)} 件")

    scraper = YUSyllabusScraper()
    results: list[dict] = []
    failed: list[str] = []

    for i, code in enumerate(codes, start=1):
        print(f"[{i}/{len(codes)}] 取得中: {code}")
        try:
            item = scraper.get_detail(lct_cd=code, year=YEAR)
            data = asdict(item)

            # アプリ側で使いやすいように空データは失敗扱いにする
            if not data.get("subject_name"):
                print(f"  → 失敗: 科目名を取得できませんでした")
                failed.append(code)
                continue

            results.append(data)
            print(f"  → OK: {data.get('subject_name')} / {data.get('day_period')}")

        except Exception as e:
            print(f"  → 失敗: {e}")
            failed.append(code)

    OUTPUT_FILE.write_text(
        json.dumps(results, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    if failed:
        FAILED_FILE.write_text("\n".join(failed), encoding="utf-8")
    elif FAILED_FILE.exists():
        FAILED_FILE.unlink()

    print("\n完了")
    print(f"成功: {len(results)} 件")
    print(f"失敗: {len(failed)} 件")
    print(f"出力: {OUTPUT_FILE}")
    if failed:
        print(f"失敗コード一覧: {FAILED_FILE}")


if __name__ == "__main__":
    main()
