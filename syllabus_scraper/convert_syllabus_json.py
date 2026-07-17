import json
import re

INPUT_FILE = "data/syllabus/syllabus.json"
OUTPUT_FILE = "data/syllabus/graduate_science_technology_masters.json"

FACULTY = "創成科学研究科"
DEPARTMENT = ""


def make_periods(period_text):
    if not period_text:
        return []

    text = period_text.replace("〜", "～").replace("-", "～").replace("－", "～")
    nums = [int(n) for n in re.findall(r"\d+", text)]

    if len(nums) == 1:
        return [nums[0]]

    if len(nums) >= 2:
        start, end = nums[0], nums[1]
        return list(range(start, end + 1))

    return []


with open(INPUT_FILE, "r", encoding="utf-8") as f:
    subjects = json.load(f)

for subject in subjects:
    subject["faculty"] = FACULTY
    subject["department"] = DEPARTMENT

    subject["periods"] = make_periods(subject.get("period", ""))

    try:
        subject["credits"] = int(subject.get("credits", 0))
    except ValueError:
        subject["credits"] = subject.get("credits", "")

with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    json.dump(subjects, f, ensure_ascii=False, indent=2)

print(f"変換完了: {OUTPUT_FILE}")
print(f"{len(subjects)}件を処理しました")