const STORAGE_KEY = "campus-compass-state-demo7";

const demoStudents = [];

const legacyDemoStudentFingerprints = new Set([
  "2nd year|工学部|感性デザイン工学科|48|3.21|午後の授業を中心に履修し、週3日アルバイトをしている。",
  "3rd year|工学部|知能情報工学科|82|3.58|研究室配属前に専門科目を多めに履修している。",
  "1st year|教育学部|小学校教育|26|2.94|朝型生活に切り替えつつ、空きコマを課題時間に使いたい。"
]);

function isLegacyDemoStudent(student = {}) {
  if (String(student.id ?? "").startsWith("demo-")) {
    return true;
  }
  const fingerprint = [
    student.grade ?? "",
    student.faculty ?? "",
    student.department ?? "",
    Number(student.credits ?? 0),
    Number(student.gpa ?? 0),
    student.memo ?? ""
  ].join("|");
  return legacyDemoStudentFingerprints.has(fingerprint);
}

function removeLegacyDemoStudents(students = []) {
  return students.filter((student) => !isLegacyDemoStudent(student));
}
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayLabels = { Mon: "月", Tue: "火", Wed: "水", Thu: "木", Fri: "金", Sat: "土", special: "集中など" };
const periods = ["1", "2", "3", "4", "5", "6"];
const defaultScheduleGrade = "1";
const defaultScheduleAffiliation = "工学部";
const defaultScheduleMajor = "知能情報工学科";
const graduateAffiliation = "創成科学研究科";
const noMajorAffiliations = new Set([graduateAffiliation]);
const syllabusIndexSource = "data/syllabus/index.json";
const commonSyllabusSource = "data/syllabus/common.json";
let syllabusCatalog = [];
const fields = ["name", "grade", "faculty", "department", "credits", "gpa", "sleepHours", "partTime", "memo"];
const subjectNameJa = {
  "Algorithms and Data structures": "アルゴリズムとデータ構造",
  "Applied Analysis I": "応用解析I",
  "Applied Data Science Practice": "応用データサイエンス実践",
  "Applied Information Mathematics": "応用情報数学",
  "Applied Linear Algebra": "応用線形代数",
  "Applied Physics I": "応用物理学I",
  "Applied Physics II": "応用物理学II",
  "Artificial Intelligence": "人工知能",
  "Automata and Compiler": "オートマトンとコンパイラ",
  "Basics in Multimedia Engineering": "マルチメディア工学基礎",
  "Computer Graphics (including practice)": "コンピュータグラフィックス",
  "Creative Engineering Practice": "創成工学実習",
  "Data Bases": "データベース",
  "Data Science Technology": "データサイエンス技術",
  "Design & Engineering Practice II": "デザイン工学実習II",
  "Design & Engineering PracticeⅠ": "デザイン工学実習I",
  "Digital Computers": "電子計算機",
  "Digital Electronic Circuits": "ディジタル電子回路",
  "Electrical and Electronic Circuit": "電気電子回路",
  "Graduation Thesis": "卒業論文",
  "Image Processing (including practice)": "画像処理",
  "Information and Communication Network": "情報通信ネットワーク",
  "Information Communications Engineering": "情報通信工学",
  "Information Engineering Experiment and Practice I": "情報工学実験及び演習I",
  "Information Engineering Experiment and Practice II": "情報工学実験及び演習II",
  "Information Ethics": "情報倫理",
  "Information Technology and Occupation": "情報と職業",
  "Information Theory": "情報理論",
  "International Practice I": "国際実習I",
  "International Practice II": "国際実習II",
  "Internship": "インターンシップ",
  "Introduction of Engineering Education": "工学教育入門",
  "Introduction to Information Technology": "情報技術概論",
  "Introduction to Project-Based Learning": "PBL入門",
  "Linear Algebra with Exercises": "線形代数及び演習",
  "Logic Design": "論理設計",
  "Numerical Computation": "数値計算",
  "Operating System": "オペレーティングシステム",
  "Optimization Technique": "最適化手法",
  "Ordinary Differential Equation with Exercises": "常微分方程式及び演習",
  "Patent Law": "特許法",
  "Practice in Data Science Technology": "データサイエンス技術演習",
  "Probability and Statistics": "確率・統計",
  "Programming Exercise I (including practice)": "プログラミング演習I",
  "Programming Exercise II (including practice)": "プログラミング演習II",
  "Programming Exercise III (including practice)": "プログラミング演習III",
  "Programming I": "プログラミングI",
  "Programming II": "プログラミングII",
  "Programming III": "プログラミングIII",
  "Signal Processing": "信号処理",
  "Soft computing": "ソフトコンピューティング",
  "Special Lecture of Information Science and Engineering": "知能情報工学特別講義",
  "System Control": "システム制御",
  "System Development I": "システム開発I",
  "System Development II": "システム開発II",
  "Technical Communication Ⅰ": "テクニカルコミュニケーションI",
  "Technical Communication Ⅱ": "テクニカルコミュニケーションII",
  "Vocational Guidance": "職業指導",
  "Web Programming (including practice)": "Webプログラミング"
};
const state = loadState();
saveState();
let syllabusCourses = [];
const profileRequiredPages = new Set(["schedule", "search", "ai"]);
let sharedScheduleStudentCache = [];
let sharedProfileCache = [];
let sharedScheduleStudentCacheLoaded = false;
let sharedScheduleStudentCacheLoading = false;
let aiConversationHistory = [];
let aiSyllabusCourses = [];
let aiSyllabusCoursesLoading = null;
let latestAiSyllabusReferences = [];
let lastReferencedCourse = null;
let lastReferencedCourses = [];
let activeSyllabusSearchCriteria = null;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return {
      profile: null,
      classes: [],
      students: [...demoStudents],
      scheduleGrade: defaultScheduleGrade,
      scheduleAffiliation: defaultScheduleAffiliation,
      scheduleMajor: defaultScheduleMajor,
      scheduleSemester: "first"
    };
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      profile: parsed.profile ?? null,
      classes: Array.isArray(parsed.classes) ? parsed.classes : [],
      students: Array.isArray(parsed.students) ? removeLegacyDemoStudents(parsed.students) : [...demoStudents],
      scheduleGrade: parsed.scheduleGrade ?? defaultScheduleGrade,
      scheduleAffiliation: parsed.scheduleAffiliation ?? parsed.scheduleFaculty ?? defaultScheduleAffiliation,
      scheduleMajor: parsed.scheduleMajor ?? parsed.scheduleDepartment ?? defaultScheduleMajor,
      scheduleSemester: parsed.scheduleSemester ?? "first"
    };
  } catch {
    return {
      profile: null,
      classes: [],
      students: [...demoStudents],
      scheduleGrade: defaultScheduleGrade,
      scheduleAffiliation: defaultScheduleAffiliation,
      scheduleMajor: defaultScheduleMajor,
      scheduleSemester: "first"
    };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId(
  day,
  period,
  grade = state.scheduleGrade ?? defaultScheduleGrade,
  faculty = state.scheduleAffiliation ?? defaultScheduleAffiliation,
  department = state.scheduleMajor ?? defaultScheduleMajor,
  semester = state.scheduleSemester ?? "first"
) {
  return `class-${grade}-${faculty}-${department}-${semester}-${day}-${period}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.classList.add("is-visible");
  window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function setActiveNav() {
  const page = document.body.dataset.page;
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.page === page);
  });
}

function gradeLabel(grade) {
  return {
    "1": "1年",
    "2": "2年",
    "3": "3年",
    "4": "4年",
    "1st year": "1年",
    "2nd year": "2年",
    "3rd year": "3年",
    "4th year": "4年",
    Graduate: "大学院",
    graduate: "大学院"
  }[grade] ?? grade ?? "";
}

function semesterLabel(semester) {
  return {
    first: "前期",
    second: "後期",
    full: "通年",
    unknown: "不明"
  }[semester] ?? "不明";
}

function partTimeLabel(value) {
  return value === "Yes" ? "あり" : value === "No" ? "なし" : value || "未設定";
}

function allowsBlankMajor(affiliation) {
  return noMajorAffiliations.has(String(affiliation ?? ""));
}

function programLabel(affiliation, major) {
  return [affiliation, major].map((value) => String(value ?? "").trim()).filter(Boolean).join(" / ");
}

function canTakeGraduateCourses(grade = selectedGrade(), affiliation = selectedAffiliation()) {
  const normalizedGrade = String(grade ?? "").toLowerCase();
  return affiliation === "工学部" && (normalizedGrade === "4" || normalizedGrade === "4th year");
}

function availableAffiliations() {
  return [...new Set(syllabusCatalog
    .map((item) => item.faculty)
    .filter((faculty) => faculty && faculty !== graduateAffiliation)
  )].sort((a, b) => a.localeCompare(b, "ja"));
}

function isGraduateAdvanceCourse(course) {
  return canTakeGraduateCourses() && course.faculty === graduateAffiliation;
}

function profileAffiliation(profile) {
  return profile?.faculty ?? profile?.affiliation ?? "";
}

function profileMajor(profile) {
  return profile?.department ?? profile?.major ?? "";
}

const noApplicableAssessmentField = ["noApplicableItems", "該当項目なし"];
const assessmentFields = [
  ["midtermExam", "中間テストあり"],
  ["finalExam", "期末テストあり"],
  ["quiz", "小テストあり"],
  ["report", "レポートあり"],
  ["regularAssignment", "定期課題あり"],
  ["attendance", "出席評価あり"]
];
const workloadOptions = ["少ない", "普通", "多い"];
const unitDifficultyOptions = ["取りやすい", "やや取りやすい", "普通", "やや取りにくい", "取りにくい"];
const courseColorOptions = [
  ["red", "赤"],
  ["orange", "オレンジ"],
  ["yellow", "黄色"],
  ["lime", "黄緑"],
  ["cyan", "水色"],
  ["purple", "薄紫"]
];
const courseColorKeys = new Set(courseColorOptions.map(([key]) => key));

function defaultCourseInfo() {
  return {
    assessment: {
      noApplicableItems: false,
      ...Object.fromEntries(assessmentFields.map(([key]) => [key, false]))
    },
    workload: "普通",
    unitDifficulty: "",
    courseMemo: "",
    courseColor: "cyan"
  };
}

function normalizeCourseInfo(item = {}) {
  const defaults = defaultCourseInfo();
  const assessment = item.assessment ?? {};
  const workload = workloadOptions.includes(item.workload) ? item.workload : defaults.workload;
  const unitDifficulty = unitDifficultyOptions.includes(item.unitDifficulty) ? item.unitDifficulty : defaults.unitDifficulty;
  const noApplicableItems = Boolean(assessment.noApplicableItems);
  return {
    assessment: {
      noApplicableItems,
      ...Object.fromEntries(assessmentFields.map(([key]) => [key, noApplicableItems ? false : Boolean(assessment[key])]))
    },
    workload,
    unitDifficulty,
    courseMemo: String(item.courseMemo ?? ""),
    courseColor: courseColorKeys.has(item.courseColor) ? item.courseColor : defaults.courseColor
  };
}

function readCourseInfoForm() {
  const info = defaultCourseInfo();
  info.assessment.noApplicableItems = Boolean(document.querySelector(`[data-assessment-field="noApplicableItems"]`)?.checked);
  assessmentFields.forEach(([key]) => {
    info.assessment[key] = info.assessment.noApplicableItems ? false : Boolean(document.querySelector(`[data-assessment-field="${key}"]`)?.checked);
  });
  const workload = document.querySelector("#courseWorkload")?.value ?? info.workload;
  info.workload = workloadOptions.includes(workload) ? workload : info.workload;
  const unitDifficulty = document.querySelector("#courseUnitDifficulty")?.value ?? info.unitDifficulty;
  info.unitDifficulty = unitDifficultyOptions.includes(unitDifficulty) ? unitDifficulty : "";
  info.courseMemo = document.querySelector("#courseMemo")?.value.trim() ?? "";
  info.courseColor = document.querySelector(`[name="courseColor"]:checked`)?.value ?? info.courseColor;
  return info;
}

function fillCourseInfoForm(item = {}) {
  const info = normalizeCourseInfo(item);
  const noApplicableInput = document.querySelector(`[data-assessment-field="noApplicableItems"]`);
  if (noApplicableInput) noApplicableInput.checked = info.assessment.noApplicableItems;
  assessmentFields.forEach(([key]) => {
    const input = document.querySelector(`[data-assessment-field="${key}"]`);
    if (input) input.checked = info.assessment[key];
  });
  updateAssessmentInputState();
  const workload = document.querySelector("#courseWorkload");
  if (workload) workload.value = info.workload;
  const unitDifficulty = document.querySelector("#courseUnitDifficulty");
  if (unitDifficulty) unitDifficulty.value = info.unitDifficulty;
  const memo = document.querySelector("#courseMemo");
  if (memo) memo.value = info.courseMemo;
  document.querySelectorAll(`[name="courseColor"]`).forEach((input) => {
    input.checked = input.value === info.courseColor;
  });
}

function courseColorClass(item = {}) {
  return `course-color-${normalizeCourseInfo(item).courseColor}`;
}

function updateAssessmentInputState() {
  const noApplicableInput = document.querySelector(`[data-assessment-field="noApplicableItems"]`);
  const disabled = Boolean(noApplicableInput?.checked);
  assessmentFields.forEach(([key]) => {
    const input = document.querySelector(`[data-assessment-field="${key}"]`);
    if (!input) {
      return;
    }
    input.disabled = disabled;
    input.closest("label")?.classList.toggle("is-disabled", disabled);
    if (disabled) {
      input.checked = false;
    }
  });
}

function handleAssessmentFieldChange(input) {
  if (!input?.matches?.("[data-assessment-field]")) {
    return;
  }
  const noApplicableInput = document.querySelector(`[data-assessment-field="noApplicableItems"]`);
  if (input.dataset.assessmentField === "noApplicableItems") {
    updateAssessmentInputState();
    return;
  }
  if (input.checked && noApplicableInput) {
    noApplicableInput.checked = false;
  }
  updateAssessmentInputState();
}
function assessmentSummary(item = {}) {
  const info = normalizeCourseInfo(item);
  if (info.assessment.noApplicableItems) {
    return [noApplicableAssessmentField[1]];
  }
  return assessmentFields
    .filter(([key]) => info.assessment[key])
    .map(([, label]) => label.replace("あり", ""));
}

function courseInfoSummaryHtml(item = {}) {
  const info = normalizeCourseInfo(item);
  const assessments = assessmentSummary(info);
  const memo = info.courseMemo ? `<span>メモ: ${escapeHtml(info.courseMemo)}</span>` : "";
  return `
    <div class="course-info-summary">
      <span>課題量: ${escapeHtml(info.workload)}</span>
      <span>単位の取りやすさ: ${escapeHtml(info.unitDifficulty || "未設定")}</span>
      <span>評価: ${escapeHtml(assessments.join("・") || "未設定")}</span>
      ${memo}
    </div>
  `;
}

function fillProfileForm() {
  const profileForm = document.querySelector("#profileForm");
  if (!profileForm || !state.profile) {
    return;
  }

  fields.forEach((field) => {
    const input = document.querySelector(`#${field}`);
    if (input) {
      input.value = state.profile[field] ?? "";
    }
  });
}

function readProfileForm() {
  const profileForm = document.querySelector("#profileForm");
  const data = Object.fromEntries(new FormData(profileForm).entries());
  return {
    ...data,
    faculty: data.faculty ?? "",
    department: data.department ?? "",
    credits: Number(data.credits),
    gpa: Number(data.gpa),
    sleepHours: Number(data.sleepHours)
  };
}

function firebaseProfilePayload(profile) {
  const name = String(profile.name ?? "匿名ユーザー").trim() || "匿名ユーザー";
  return {
    ownerName: name,
    name,
    grade: profile.grade ?? "",
    faculty: profile.faculty ?? "",
    department: profile.department ?? "",
    credits: Number(profile.credits ?? 0),
    gpa: profile.gpa === "" || profile.gpa === null || profile.gpa === undefined ? null : Number(profile.gpa),
    sleepHours: profile.sleepHours === "" || profile.sleepHours === null || profile.sleepHours === undefined ? null : Number(profile.sleepHours),
    partTime: profile.partTime ?? "",
    memo: profile.memo ?? ""
  };
}

function waitForFirebaseSchedule(timeoutMs = 3000) {
  if (window.FirebaseSchedule) {
    return Promise.resolve(window.FirebaseSchedule);
  }

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(window.FirebaseSchedule ?? null), timeoutMs);
    window.addEventListener("firebase-schedule-ready", () => {
      window.clearTimeout(timer);
      resolve(window.FirebaseSchedule ?? null);
    }, { once: true });
  });
}

async function saveProfileToFirebase(profile) {
  const firebase = await waitForFirebaseSchedule();
  if (!firebase?.hasFirebaseConfig?.() || !firebase.saveProfile) {
    return null;
  }

  return firebase.saveProfile(firebaseProfilePayload(profile));
}

function upsertCurrentStudent() {
  if (!state.profile) {
    return;
  }

  const student = { id: "current-user", ...state.profile };
  const index = state.students.findIndex((item) => item.id === student.id);
  if (index >= 0) {
    state.students[index] = student;
  } else {
    state.students.unshift(student);
  }
}

function showProfileRequiredOverlay() {
  const page = document.body.dataset.page;
  const needsProfile = profileRequiredPages.has(page);

  if (!needsProfile || state.profile) {
    document.body.classList.remove("profile-locked");
    document.querySelector("#profileGate")?.remove();
    return;
  }

  document.body.classList.add("profile-locked");
  if (document.querySelector("#profileGate")) {
    return;
  }

  document.body.insertAdjacentHTML("beforeend", `
    <div class="profile-gate" id="profileGate" role="dialog" aria-modal="true" aria-labelledby="profileGateTitle">
      <div class="profile-gate-dialog">
        <h2 id="profileGateTitle">プロフィールを入力してください</h2>
        <p>このページを使うには、先にプロフィール登録が必要です。</p>
        <div class="profile-gate-actions">
          <a class="primary-button" href="profile.html">プロフィール入力へ</a>
          <a class="ghost-button" href="index.html">ホームへ戻る</a>
        </div>
      </div>
    </div>
  `);
}

function renderHome() {
  if (!document.querySelector("#profileStatus")) {
    return;
  }

  const profile = state.profile;
  const hasProfile = Boolean(profile);
  const classCount = state.classes.length;

  document.querySelector("#profileStatus").textContent = hasProfile ? "登録済み" : "未登録";
  document.querySelector("#welcomeName").textContent = hasProfile ? profile.name : "プロフィールを登録してください";
  document.querySelector("#summaryText").textContent = hasProfile
    ? `${gradeLabel(profile.grade)} / ${programLabel(profile.faculty, profile.department)}`
    : "プロフィール画面から始めてください。";
  document.querySelector("#creditMetric").textContent = hasProfile ? profile.credits : 0;
  document.querySelector("#gpaMetric").textContent = hasProfile ? profile.gpa.toFixed(2) : "0.00";
  document.querySelector("#sleepMetric").textContent = hasProfile ? `${profile.sleepHours}時間` : "0時間";
  document.querySelector("#classMetric").textContent = classCount;

  const tasks = [
    { title: "プロフィール登録", done: hasProfile, detail: "学年、所属、専攻、取得単位、GPAを保存" },
    { title: "時間割登録", done: classCount > 0, detail: "学年と学期を選んで科目を登録" },
    { title: "検索とAI相談", done: hasProfile && classCount > 0, detail: "保存データを使って絞り込みや相談を試す" }
  ];

  document.querySelector("#taskList").innerHTML = tasks.map((task) => `
    <div class="task-item ${task.done ? "done" : ""}">
      <div>
        <strong>${task.title}</strong>
        <span>${task.detail}</span>
      </div>
      <strong>${task.done ? "完了" : "未完了"}</strong>
    </div>
  `).join("");
}

function selectedSemester() {
  return document.querySelector("#scheduleSemester")?.value ?? state.scheduleSemester ?? "first";
}

function selectedGrade() {
  return document.querySelector("#scheduleGrade")?.value ?? state.scheduleGrade ?? defaultScheduleGrade;
}

function selectedAffiliation() {
  return document.querySelector("#scheduleAffiliation")?.value ?? state.scheduleAffiliation ?? defaultScheduleAffiliation;
}

function selectedMajor() {
  const affiliation = selectedAffiliation();
  return allowsBlankMajor(affiliation) ? "" : (document.querySelector("#scheduleMajor")?.value ?? state.scheduleMajor ?? defaultScheduleMajor);
}

function selectedSyllabusSource() {
  return syllabusCatalog.find((item) => (
    item.faculty === selectedAffiliation()
    && item.department === selectedMajor()
  ))?.source ?? "";
}

async function parseSyllabusResponse(response) {
  if (!response.ok) throw new Error("シラバスを読み込めませんでした。");

  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return parseLooseSyllabus(text);
  }
}

async function loadSyllabusCatalog() {
  if (syllabusCatalog.length > 0) {
    return syllabusCatalog;
  }

  let files = [];
  try {
    const response = await fetch(syllabusIndexSource, { cache: "no-store" });
    files = await parseSyllabusResponse(response);
  } catch {
    files = ["engineering_info.json", "engineering_mech.json"];
  }

  const normalizedFiles = (Array.isArray(files) ? files : [])
    .map((item) => typeof item === "string" ? item : item.file)
    .filter((file) => file && file !== "common.json");

  const entries = await Promise.all(normalizedFiles.map(async (file) => {
    const source = `data/syllabus/${file}`;
    try {
      const rows = await parseSyllabusResponse(await fetch(source, { cache: "no-store" }));
      const sample = Array.isArray(rows)
        ? rows.find((row) => row?.faculty && Object.prototype.hasOwnProperty.call(row, "department"))
        : null;
      if (!sample) return null;
      return {
        source,
        file,
        faculty: String(sample.faculty ?? "").trim(),
        department: String(sample.department ?? "").trim()
      };
    } catch {
      return null;
    }
  }));

  const unique = new Map();
  entries.filter(Boolean).forEach((entry) => {
    unique.set(`${entry.faculty}|${entry.department}`, entry);
  });
  if (!unique.has(`${graduateAffiliation}|`)) {
    unique.set(`${graduateAffiliation}|`, {
      source: "data/syllabus/graduate_science_technology_masters.json",
      file: "graduate_science_technology_masters.json",
      faculty: graduateAffiliation,
      department: ""
    });
  }
  syllabusCatalog = [...unique.values()].sort((a, b) => (
    a.faculty.localeCompare(b.faculty, "ja")
    || a.department.localeCompare(b.department, "ja")
  ));
  return syllabusCatalog;
}

function populateMajorSelect() {
  const affiliationSelect = document.querySelector("#scheduleAffiliation");
  const majorSelect = document.querySelector("#scheduleMajor");
  if (!affiliationSelect || !majorSelect) {
    return;
  }

  const affiliation = affiliationSelect.value || state.scheduleAffiliation || syllabusCatalog[0]?.faculty || defaultScheduleAffiliation;
  const majors = syllabusCatalog.filter((item) => item.faculty === affiliation);
  const hasBlankMajor = allowsBlankMajor(affiliation) || majors.some((item) => !item.department);

  if (hasBlankMajor) {
    majorSelect.innerHTML = `<option value="">専攻なし</option>`;
    majorSelect.value = "";
    majorSelect.disabled = true;
    state.scheduleMajor = "";
  } else {
    majorSelect.disabled = false;
    majorSelect.innerHTML = majors.map((item) => `
      <option value="${escapeHtml(item.department)}">${escapeHtml(item.department)}</option>
    `).join("");

    const currentMajor = majors.some((item) => item.department === state.scheduleMajor)
      ? state.scheduleMajor
      : majors[0]?.department ?? defaultScheduleMajor;
    majorSelect.value = currentMajor;
    state.scheduleMajor = currentMajor;
  }

  state.scheduleAffiliation = affiliation;
}

async function setupProgramSelectors() {
  const facultySelect = document.querySelector("#scheduleAffiliation");
  const departmentSelect = document.querySelector("#scheduleMajor");
  if (!facultySelect || !departmentSelect) {
    return;
  }

  await loadSyllabusCatalog();
  const faculties = availableAffiliations();
  facultySelect.innerHTML = faculties.map((faculty) => `
    <option value="${escapeHtml(faculty)}">${escapeHtml(faculty)}</option>
  `).join("");

  const currentFaculty = faculties.includes(state.scheduleAffiliation)
    ? state.scheduleAffiliation
    : faculties[0] ?? defaultScheduleAffiliation;
  facultySelect.value = currentFaculty;
  state.scheduleAffiliation = currentFaculty;
  populateMajorSelect();
  saveState();
}

function populateProfileMajorSelect() {
  const affiliationSelect = document.querySelector("#faculty");
  const majorSelect = document.querySelector("#department");
  if (!affiliationSelect || !majorSelect) {
    return;
  }

  const profile = state.profile ?? {};
  const affiliation = affiliationSelect.value || profileAffiliation(profile) || syllabusCatalog[0]?.faculty || defaultScheduleAffiliation;
  const majors = syllabusCatalog.filter((item) => item.faculty === affiliation);
  const hasBlankMajor = allowsBlankMajor(affiliation) || majors.some((item) => !item.department);

  if (hasBlankMajor) {
    majorSelect.innerHTML = `<option value="">専攻なし</option>`;
    majorSelect.value = "";
    majorSelect.disabled = true;
    majorSelect.required = false;
    return;
  }

  majorSelect.disabled = false;
  majorSelect.required = true;
  majorSelect.innerHTML = majors.map((item) => `
    <option value="${escapeHtml(item.department)}">${escapeHtml(item.department)}</option>
  `).join("");

  const currentMajor = majors.some((item) => item.department === profileMajor(profile))
    ? profileMajor(profile)
    : majors[0]?.department ?? defaultScheduleMajor;
  majorSelect.value = currentMajor;
}

async function setupProfileProgramSelectors() {
  const facultySelect = document.querySelector("#faculty");
  const departmentSelect = document.querySelector("#department");
  if (!facultySelect || !departmentSelect) {
    return;
  }

  await loadSyllabusCatalog();
  const faculties = availableAffiliations();
  facultySelect.innerHTML = faculties.map((faculty) => `
    <option value="${escapeHtml(faculty)}">${escapeHtml(faculty)}</option>
  `).join("");

  const currentFaculty = faculties.includes(state.profile?.faculty)
    ? state.profile.faculty
    : faculties[0] ?? defaultScheduleAffiliation;
  facultySelect.value = currentFaculty;
  populateProfileMajorSelect();
  fillProfileForm();

  facultySelect.addEventListener("change", () => {
    populateProfileMajorSelect();
  });
}

function populateSearchMajorSelect() {
  const facultySelect = document.querySelector("#filterAffiliation");
  const departmentSelect = document.querySelector("#filterMajor");
  if (!facultySelect || !departmentSelect) {
    return;
  }

  const selectedFaculty = facultySelect.value;
  const departments = [...new Set(syllabusCatalog
    .filter((item) => !selectedFaculty || item.faculty === selectedFaculty)
    .map((item) => item.department)
    .filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "ja"));

  departmentSelect.innerHTML = [
    `<option value="">すべての専攻</option>`,
    ...departments.map((department) => `<option value="${escapeHtml(department)}">${escapeHtml(department)}</option>`)
  ].join("");
  departmentSelect.disabled = departments.length === 0;
}

async function setupSearchProgramSelectors() {
  const facultySelect = document.querySelector("#filterAffiliation");
  const departmentSelect = document.querySelector("#filterMajor");
  if (!facultySelect || !departmentSelect) {
    return;
  }

  await loadSyllabusCatalog();
  facultySelect.innerHTML = [
    `<option value="">すべての所属</option>`,
    ...availableAffiliations().map((faculty) => `<option value="${escapeHtml(faculty)}">${escapeHtml(faculty)}</option>`)
  ].join("");
  populateSearchMajorSelect();

  facultySelect.addEventListener("change", () => {
    populateSearchMajorSelect();
  });
}

function classMatchesSchedule(
  item,
  grade = selectedGrade(),
  faculty = selectedAffiliation(),
  department = selectedMajor(),
  semester = selectedSemester()
) {
  return (item.grade ?? grade) === grade
    && (item.faculty ?? faculty) === faculty
    && (item.department ?? department) === department
    && (item.semester ?? semester) === semester;
}

function currentScheduleClasses() {
  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  return state.classes.filter((item) => classMatchesSchedule(item, grade, faculty, department, semester));
}

function scheduleGroupKey({ grade, faculty, department, semester }) {
  return [grade, faculty, department, semester].map((value) => encodeURIComponent(value ?? "")).join("|");
}

function scheduleGroupLabel(group) {
  return `${gradeLabel(group.grade)} / ${programLabel(group.faculty, group.department)} / ${semesterLabel(group.semester)}`;
}

function savedScheduleGroups() {
  const groups = new Map();
  state.classes.forEach((item) => {
    const group = {
      grade: item.grade ?? defaultScheduleGrade,
      faculty: item.faculty ?? defaultScheduleAffiliation,
      department: item.department ?? defaultScheduleMajor,
      semester: item.semester ?? "first"
    };
    const key = scheduleGroupKey(group);
    const current = groups.get(key) ?? {
      ...group,
      key,
      classCount: 0,
      totalCredits: 0
    };
    current.classCount += 1;
    current.totalCredits += Number(item.credits || 0);
    groups.set(key, current);
  });

  return [...groups.values()].sort((a, b) => (
    String(a.grade).localeCompare(String(b.grade), "ja")
    || a.faculty.localeCompare(b.faculty, "ja")
    || a.department.localeCompare(b.department, "ja")
    || a.semester.localeCompare(b.semester, "ja")
  ));
}

function updateScheduleDeleteStatus() {
  const status = document.querySelector("#scheduleDeleteStatus");
  if (!status) {
    return;
  }

  const groups = savedScheduleGroups();
  status.textContent = groups.length
    ? `${groups.length}件の入力済み時間割があります。`
    : "削除できる入力済み時間割はありません。";
}

function ensureScheduleDeleteModal() {
  if (document.querySelector("#scheduleDeleteModal")) {
    return;
  }

  document.body.insertAdjacentHTML("beforeend", `
    <div class="course-picker-modal" id="scheduleDeleteModal" aria-hidden="true">
      <div class="course-picker-backdrop" data-close-schedule-delete></div>
      <section class="course-picker-dialog schedule-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="scheduleDeleteTitle">
        <header class="course-picker-header">
          <h2 id="scheduleDeleteTitle">削除する時間割を選択</h2>
          <button class="ghost-button" type="button" data-close-schedule-delete>閉じる</button>
        </header>
        <div class="schedule-delete-list" id="scheduleDeleteList"></div>
      </section>
    </div>
  `);
}

function renderScheduleDeleteList() {
  const list = document.querySelector("#scheduleDeleteList");
  if (!list) {
    return;
  }

  const groups = savedScheduleGroups();
  list.innerHTML = groups.length
    ? groups.map((group) => `
      <button class="schedule-delete-item" type="button" data-delete-schedule-key="${escapeHtml(group.key)}">
        <strong>${escapeHtml(scheduleGroupLabel(group))}</strong>
        <span>${escapeHtml(group.classCount)}科目 / ${escapeHtml(group.totalCredits)}単位</span>
      </button>
    `).join("")
    : `<div class="course-picker-empty">削除できる入力済み時間割はありません。</div>`;
}

function openScheduleDeleteModal() {
  ensureScheduleDeleteModal();
  renderScheduleDeleteList();
  const modal = document.querySelector("#scheduleDeleteModal");
  modal?.classList.add("is-visible");
  modal?.setAttribute("aria-hidden", "false");
}

function closeScheduleDeleteModal() {
  const modal = document.querySelector("#scheduleDeleteModal");
  if (!modal) {
    return;
  }

  modal.classList.remove("is-visible");
  modal.setAttribute("aria-hidden", "true");
}

async function deleteSharedScheduleFromFirebase(group) {
  const firebase = await waitForFirebaseSchedule();
  if (!firebase?.hasFirebaseConfig?.() || !firebase.deleteSchedule) {
    return null;
  }

  return firebase.deleteSchedule({
    ownerName: state.profile?.name?.trim() || "匿名ユーザー",
    grade: group.grade,
    faculty: group.faculty,
    department: group.department,
    semester: group.semester
  });
}

async function deleteSavedScheduleGroup(key) {
  const group = savedScheduleGroups().find((item) => item.key === key);
  if (!group) {
    showToast("削除する時間割が見つかりません");
    renderScheduleDeleteList();
    updateScheduleDeleteStatus();
    return;
  }

  if (!confirm(`${scheduleGroupLabel(group)} の時間割データを削除しますか？Firebaseに保存済みの場合は共有データも削除します。`)) {
    return;
  }

  let firebaseResult = null;
  try {
    firebaseResult = await deleteSharedScheduleFromFirebase(group);
  } catch (error) {
    showToast(`Firebaseの削除に失敗しました: ${error.message}`);
    return;
  }

  const before = state.classes.length;
  state.classes = state.classes.filter((item) => !classMatchesSchedule(item, group.grade, group.faculty, group.department, group.semester));
  const deletedCount = before - state.classes.length;
  sharedScheduleStudentCacheLoaded = false;
  sharedScheduleStudentCache = [];
  saveState();
  renderTimetableEditor();
  renderSpecialCourseEditor();
  renderScheduleDeleteList();
  updateScheduleDeleteStatus();

  const firebaseMessage = firebaseResult
    ? `Firebase共有データ${firebaseResult.count}件も削除しました`
    : "Firebase共有データの削除はスキップしました";
  showToast(`${deletedCount}件の科目を削除しました。${firebaseMessage}`);

  if (savedScheduleGroups().length === 0) {
    closeScheduleDeleteModal();
  }
}

function findClasses(day, period) {
  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  return state.classes
    .filter((item) => (
      item.day === day
      && classPeriods(item).includes(period)
      && classMatchesSchedule(item, grade, faculty, department, semester)
    ))
    .sort((a, b) => quarterSortValue(a.courseTerm) - quarterSortValue(b.courseTerm));
}

function classPeriods(item = {}) {
  const itemPeriods = Array.isArray(item.periods) ? item.periods.filter(Boolean).map(String) : [];
  return [...new Set(itemPeriods.length ? itemPeriods : [String(item.period ?? "")].filter(Boolean))];
}

function classPeriodLabel(item = {}) {
  const itemPeriods = classPeriods(item);
  if (itemPeriods.length <= 1) {
    return itemPeriods[0] ?? "";
  }
  return `${itemPeriods[0]}～${itemPeriods.at(-1)}`;
}

function findClass(day, period) {
  return findClasses(day, period)[0];
}

function quarterSortValue(term) {
  return {
    firstHalf: 1,
    secondHalf: 1,
    firstLate: 2,
    secondLate: 2,
    first: 3,
    second: 3,
    full: 4,
    unknown: 5
  }[term] ?? 5;
}

function specialClasses() {
  return currentScheduleClasses().filter((item) => item.kind === "special");
}

function looksGarbled(value) {
  return /[�縺繧譁譛荳蠕蜑蟄驥轣豌譖悄繝莠蝣逕蛹]/.test(String(value ?? ""));
}

function courseName(course) {
  const japaneseName = String(course.subject_name ?? "").trim();
  const englishName = String(course.subject_name_en ?? "").trim();
  if (japaneseName && !looksGarbled(japaneseName)) {
    return japaneseName;
  }
  return subjectNameJa[englishName] || englishName || japaneseName || "科目名なし";
}

function teacherName(value) {
  const teacher = String(value ?? "").trim();
  if (!teacher || looksGarbled(teacher)) {
    return "講師情報なし";
  }
  return teacher;
}

function normalizeCourseDay(value) {
  const text = String(value ?? "").toLowerCase();
  if (text.includes("\u6708") || text.includes("mon") || (text.includes("譛") && !text.includes("譛ｨ"))) return "Mon";
  if (text.includes("\u706b") || text.includes("tue") || text.includes("轣")) return "Tue";
  if (text.includes("\u6c34") || text.includes("wed") || text.includes("豌")) return "Wed";
  if (text.includes("\u6728") || text.includes("thu") || text.includes("譛ｨ")) return "Thu";
  if (text.includes("\u91d1") || text.includes("fri") || text.includes("驥")) return "Fri";
  if (text.includes("\u571f") || text.includes("sat")) return "Sat";
  return "";
}

function normalizeCoursePeriod(value) {
  const match = String(value ?? "").match(/\d+/);
  if (!match) return "";
  const start = Number(match[0]);
  if (start >= 11) return "6";
  if (start >= 9) return "5";
  if (start >= 7) return "4";
  if (start >= 5) return "3";
  if (start >= 3) return "2";
  return "1";
}

function normalizeCoursePeriods(row) {
  if (Array.isArray(row.periods) && row.periods.length > 0) {
    return [...new Set(row.periods.map((period) => normalizeCoursePeriod(period)).filter(Boolean))];
  }

  const period = normalizeCoursePeriod(row.period || row.day_period);
  return period ? [period] : [];
}

function isSpecialCourseRow(row, normalizedDay, normalizedPeriods) {
  const dayPeriod = String(row.day_period ?? "");
  const period = String(row.period ?? "");
  return dayPeriod.includes("集中")
    || period.includes("集中")
    || !normalizedDay
    || normalizedPeriods.length === 0;
}

function normalizeCourseSemester(value) {
  const text = String(value ?? "");
  if (text.includes("\u901a\u5e74") || text.includes("騾")) return "full";
  if ((text.includes("\u524d\u671f") || text.includes("蜑")) && (text.includes("\u524d\u534a") || text.includes("前半") || text.includes("榊"))) return "firstHalf";
  if ((text.includes("\u524d\u671f") || text.includes("蜑")) && (text.includes("\u5f8c\u534a") || text.includes("後半") || text.includes("悟"))) return "firstLate";
  if ((text.includes("\u5f8c\u671f") || text.includes("蠕")) && (text.includes("\u524d\u534a") || text.includes("前半") || text.includes("榊"))) return "secondHalf";
  if ((text.includes("\u5f8c\u671f") || text.includes("蠕")) && (text.includes("\u5f8c\u534a") || text.includes("後半") || text.includes("悟"))) return "secondLate";
  if (text.includes("\u524d\u671f") || text.includes("蜑")) return "first";
  if (text.includes("\u5f8c\u671f") || text.includes("蠕")) return "second";
  return "unknown";
}

function termBase(term) {
  return {
    firstHalf: "first",
    firstLate: "first",
    secondHalf: "second",
    secondLate: "second"
  }[term] ?? term;
}

function quarterKey(term) {
  return {
    firstHalf: "firstHalf",
    firstLate: "firstLate",
    secondHalf: "secondHalf",
    secondLate: "secondLate"
  }[term] ?? "full";
}

function termDetailLabel(term) {
  return {
    first: "前期",
    second: "後期",
    firstHalf: "前期前半",
    firstLate: "前期後半",
    secondHalf: "後期前半",
    secondLate: "後期後半",
    full: "通年",
    unknown: "時期不明"
  }[term] ?? "時期不明";
}

function isQuarterTerm(term) {
  return ["firstHalf", "firstLate", "secondHalf", "secondLate"].includes(term);
}

function matchesSemester(course, semester) {
  return termBase(course.term) === semester || course.term === "full" || course.term === "unknown";
}

function matchesSelectedProgram(course) {
  return course.sourceKey === "common"
    || isGraduateAdvanceCourse(course)
    || (
      course.faculty === selectedAffiliation()
      && course.department === selectedMajor()
    );
}

function matchesCourseTarget(course, day, period, semester) {
  return matchesSemester(course, semester)
    && matchesSelectedProgram(course)
    && !course.isSpecial
    && course.day === day
    && course.periods.includes(period);
}

function matchesSpecialCourseTarget(course, semester) {
  return matchesSemester(course, semester)
    && matchesSelectedProgram(course)
    && course.isSpecial;
}

function parseLooseSyllabus(text) {
  const rows = [];
  let current = null;

  text.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (trimmed === "{") {
      current = {};
      return;
    }
    if (trimmed.startsWith("}")) {
      if (current) rows.push(current);
      current = null;
      return;
    }
    if (!current) return;

    const match = trimmed.match(/^"([^"]+)":\s*(.+?),?$/);
    if (!match) return;

    let value = match[2].trim().replace(/,$/, "").trim();
    if (value.startsWith('"')) value = value.slice(1);
    if (value.endsWith('"')) value = value.slice(0, -1);
    current[match[1]] = value;
  });

  return rows;
}

function normalizeSyllabusRows(rows, sourceKey = "") {
  return rows.map((row, index) => {
    const normalizedPeriods = normalizeCoursePeriods(row);
    const normalizedDay = normalizeCourseDay(row.day || row.day_period);
    const special = isSpecialCourseRow(row, normalizedDay, normalizedPeriods);
    return {
      ...row,
      id: String(row.lct_cd ?? row.id ?? `course-${index}`),
      name: courseName(row),
      teacher: teacherName(row.teacher),
      credits: Number(row.credits || 0),
      faculty: String(row.faculty ?? "").trim(),
      department: String(row.department ?? "").trim(),
      day: normalizedDay,
      periods: normalizedPeriods,
      period: normalizedPeriods[0] ?? "",
      isSpecial: special,
      term: normalizeCourseSemester(row.semester),
      termLabel: termDetailLabel(normalizeCourseSemester(row.semester)),
      syllabusUrl: String(row.detail_url ?? row.syllabus_url ?? row.syllabusUrl ?? row.url ?? "").trim(),
      sourceKey
    };
  }).filter((course) => (
    course.id
    && course.name
    && course.faculty
    && (course.department || allowsBlankMajor(course.faculty))
    && (course.isSpecial || (course.day && course.periods.length > 0))
  ));
}

async function loadSyllabusSource(source, sourceKey) {
  const response = await fetch(source, { cache: "no-store" });
  if (!response.ok) throw new Error("シラバスを読み込めませんでした。");

  const text = await response.text();
  let rows;
  try {
    rows = JSON.parse(text);
  } catch {
    rows = parseLooseSyllabus(text);
  }

  return normalizeSyllabusRows(Array.isArray(rows) ? rows : [], sourceKey);
}

async function loadSyllabusCourses() {
  const status = document.querySelector("#syllabusStatus");
  if (!status) return;

  const selectedSource = selectedSyllabusSource();
  const graduateSource = "data/syllabus/graduate_science_technology_masters.json";
  const sources = [
    { source: commonSyllabusSource, sourceKey: "common" },
    ...(selectedSource && selectedSource !== commonSyllabusSource
      ? [{ source: selectedSource, sourceKey: "selected" }]
      : []),
    ...(canTakeGraduateCourses() ? [{ source: graduateSource, sourceKey: "graduate" }] : [])
  ];

  try {
    const courseGroups = await Promise.all(
      sources.map((item) => loadSyllabusSource(item.source, item.sourceKey))
    );
    syllabusCourses = courseGroups.flat();
    let expandedSavedCourse = false;
    state.classes.forEach((item) => {
      if (item.kind === "special") return;
      const course = syllabusCourses.find((candidate) => candidate.id === item.syllabusId && candidate.day === item.day);
      if (!course || course.periods.length <= 1 || classPeriods(item).join(",") === course.periods.join(",")) return;
      item.period = course.periods[0];
      item.periods = [...course.periods];
      expandedSavedCourse = true;
    });
    if (expandedSavedCourse) saveState();
    const commonCourses = syllabusCourses.filter((course) => course.sourceKey === "common");
    const selectedCourses = syllabusCourses.filter((course) => (
      course.sourceKey === "selected"
      && matchesSelectedProgram(course)
    ));
    status.textContent = syllabusCourses.length
      ? `${programLabel(selectedAffiliation(), selectedMajor())} の科目を${selectedCourses.length}件、共通教育科目を${commonCourses.length}件読み込みました。`
      : "表示できる曜日・時限付き科目が見つかりませんでした。";
    renderTimetableEditor();
    renderSpecialCourseEditor();
  } catch (error) {
    status.textContent = `${error.message} ローカルで開いている場合は、簡易サーバーから表示してください。`;
  }
}

function courseOptions(day, period, currentId = "") {
  const semester = selectedSemester();
  const courses = syllabusCourses
    .filter((course) => matchesCourseTarget(course, day, period, semester))
    .sort((a, b) => a.name.localeCompare(b.name, "ja"));

  const hasCurrent = currentId && courses.some((course) => course.id === currentId);
  const currentCourse = currentId ? syllabusCourses.find((course) => course.id === currentId) : null;
  const optionCourses = hasCurrent || !currentCourse ? courses : [currentCourse, ...courses];

  return [
    `<option value="">未選択</option>`,
    ...optionCourses.map((course) => {
      const label = `${course.name} / ${course.teacher} / ${course.credits}単位 / ${course.id}`;
      return `<option value="${escapeHtml(course.id)}" ${course.id === currentId ? "selected" : ""}>${escapeHtml(label)}</option>`;
    })
  ].join("");
}

function courseMatchesSearch(course, query) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) {
    return true;
  }

  return [
    course.name,
    course.teacher,
    course.id,
    course.subject_name,
    course.subject_name_en
  ].some((value) => String(value ?? "").toLowerCase().includes(keyword));
}

function filteredCourses(day, period, query = "") {
  const semester = selectedSemester();
  return syllabusCourses
    .filter((course) => matchesCourseTarget(course, day, period, semester))
    .filter((course) => courseMatchesSearch(course, query))
    .sort((a, b) => a.name.localeCompare(b.name, "ja"));
}

async function loadAiSyllabusCourses() {
  if (aiSyllabusCourses.length > 0) {
    return aiSyllabusCourses;
  }
  if (aiSyllabusCoursesLoading) {
    return aiSyllabusCoursesLoading;
  }

  aiSyllabusCoursesLoading = (async () => {
    let files = [];
    try {
      const response = await fetch(syllabusIndexSource, { cache: "no-store" });
      files = await parseSyllabusResponse(response);
    } catch (error) {
      console.warn("AI syllabus index could not be loaded", error);
    }

    const sources = [
      commonSyllabusSource,
      ...files.map((file) => `data/syllabus/${file}`)
    ];
    const uniqueSources = [...new Set(sources)];
    const courseGroups = await Promise.all(uniqueSources.map(async (source) => {
      try {
        return await loadSyllabusSource(source, source.split("/").pop()?.replace(/\.json$/i, "") ?? "syllabus");
      } catch (error) {
        console.warn("AI syllabus source could not be loaded", source, error);
        return [];
      }
    }));

    aiSyllabusCourses = courseGroups.flat();
    return aiSyllabusCourses;
  })();

  return aiSyllabusCoursesLoading;
}

function extractQueryPeriod(query = "") {
  const match = String(query ?? "").match(/([1-6])\s*(?:限|時限|校時|period)/i);
  return match ? match[1] : "";
}

function extractQueryCredits(query = "") {
  const match = String(query ?? "").match(/([1-9]\d*)\s*単位/);
  return match ? match[1] : "";
}

function longestContainedValue(values, query) {
  const normalizedQuery = normalizeCourseSearchText(query);
  return values
    .map((value) => String(value ?? "").trim())
    .filter(Boolean)
    .map((value) => ({
      value,
      normalizedValue: normalizeCourseSearchText(value)
    }))
    .filter(({ normalizedValue }) => normalizedValue.length >= 2 && normalizedQuery.includes(normalizedValue))
    .sort((a, b) => b.normalizedValue.length - a.normalizedValue.length)[0]?.value ?? "";
}

function extractQuerySemesterCriteria(query = "") {
  const text = String(query ?? "");
  const compact = text.replace(/\s|\u3000/g, "");
  const rules = [
    { pattern: /前期(?:を)?通して|前期全体|前期(?:を)?通じて開講/, mode: "exact", terms: ["first"], label: "前期" },
    { pattern: /後期(?:を)?通して|後期全体|後期(?:を)?通じて開講/, mode: "exact", terms: ["second"], label: "後期" },
    { pattern: /前期前半/, mode: "exact", terms: ["firstHalf"], label: "前期前半" },
    { pattern: /前期後半/, mode: "exact", terms: ["firstLate"], label: "前期後半" },
    { pattern: /後期前半/, mode: "exact", terms: ["secondHalf"], label: "後期前半" },
    { pattern: /後期後半/, mode: "exact", terms: ["secondLate"], label: "後期後半" },
    { pattern: /前期/, mode: "base", terms: ["first"], label: "前期" },
    { pattern: /後期/, mode: "base", terms: ["second"], label: "後期" }
  ];
  return rules.find((rule) => rule.pattern.test(compact)) ?? {
    mode: "",
    terms: [],
    label: ""
  };
}

function extractSyllabusSearchCriteria(query, courses = []) {
  const normalizedQuery = normalizeCourseSearchText(query);
  const courseName = longestContainedValue(courses.map((course) => course.name), query);
  const teacher = longestContainedValue(courses.map((course) => course.teacher).filter((value) => value && value !== "講師情報なし"), query);
  const affiliation = longestContainedValue(courses.map((course) => course.faculty), query);
  const department = longestContainedValue(courses.map((course) => course.department), query);
  const code = longestContainedValue(courses.flatMap((course) => [course.id, course.lct_cd]), query);
  const day = normalizeCourseDay(query);
  const period = extractQueryPeriod(query);
  const credits = extractQueryCredits(query);
  const semesterCriteria = extractQuerySemesterCriteria(query);
  const faculty = affiliation && affiliation !== graduateAffiliation ? affiliation : "";
  const graduateSchool = affiliation === graduateAffiliation ? affiliation : "";

  return {
    courseName,
    course: courseName,
    teacher,
    affiliation,
    faculty,
    graduateSchool,
    department,
    code,
    day,
    weekday: day,
    period,
    credits,
    term: semesterCriteria.terms[0] ?? "",
    termMode: semesterCriteria.mode,
    termTargets: semesterCriteria.terms,
    termLabel: semesterCriteria.label,
    semester: semesterCriteria.label,
    hasAnyCondition: Boolean(courseName || teacher || affiliation || department || code || day || period || credits || semesterCriteria.terms.length),
    normalizedQuery
  };
}

function emptySyllabusSearchCriteria() {
  return {
    courseName: "",
    course: "",
    teacher: "",
    affiliation: "",
    faculty: "",
    graduateSchool: "",
    department: "",
    code: "",
    day: "",
    weekday: "",
    period: "",
    credits: "",
    term: "",
    termMode: "",
    termTargets: [],
    termLabel: "",
    semester: "",
    hasAnyCondition: false,
    normalizedQuery: ""
  };
}

function recomputeSyllabusCriteria(criteria) {
  const next = {
    ...emptySyllabusSearchCriteria(),
    ...(criteria ?? {})
  };
  next.courseName = next.courseName || next.course || "";
  next.course = next.courseName;
  next.affiliation = next.graduateSchool || next.faculty || next.affiliation || "";
  next.day = next.day || next.weekday || "";
  next.weekday = next.day;
  next.semester = next.termLabel || next.semester || "";
  next.hasAnyCondition = Boolean(
    next.courseName
    || next.teacher
    || next.affiliation
    || next.faculty
    || next.graduateSchool
    || next.department
    || next.code
    || next.day
    || next.period
    || next.credits
    || next.termTargets?.length
  );
  return next;
}

function syllabusCriteriaHasProgram(criteria = {}) {
  return Boolean(criteria.faculty || criteria.graduateSchool || criteria.department || criteria.affiliation);
}

function shouldInheritPreviousSyllabusCriteria(query, extracted = {}) {
  const text = String(query ?? "").trim();
  if (!activeSyllabusSearchCriteria?.hasAnyCondition) {
    return false;
  }
  if (extracted.courseName || extracted.teacher || extracted.code || syllabusCriteriaHasProgram(extracted)) {
    return false;
  }
  if (/(その中|この中|絞|だけ|のみ|は[？?]?|シラバス|リンク|見せて|ちょうだい|何曜|曜日|何限|時限|何単位|単位数)/.test(text)) {
    return true;
  }
  return !/(科目|授業|開講|教えて|挙げて|探して|について)/.test(text);
}

function mergeSyllabusSearchCriteria(previous, current) {
  const merged = recomputeSyllabusCriteria(previous);
  const currentHasProgram = syllabusCriteriaHasProgram(current);
  if (currentHasProgram) {
    merged.faculty = "";
    merged.graduateSchool = "";
    merged.department = "";
    merged.affiliation = "";
  }
  [
    "courseName",
    "course",
    "teacher",
    "faculty",
    "graduateSchool",
    "department",
    "code",
    "day",
    "weekday",
    "period",
    "credits",
    "term",
    "termMode",
    "termLabel",
    "semester",
    "normalizedQuery"
  ].forEach((key) => {
    if (current[key]) {
      merged[key] = current[key];
    }
  });
  if (current.termTargets?.length) {
    merged.termTargets = [...current.termTargets];
  }
  return recomputeSyllabusCriteria(merged);
}

function resolveSyllabusSearchCriteria(query, extracted) {
  const current = recomputeSyllabusCriteria(extracted);
  const inheritPrevious = shouldInheritPreviousSyllabusCriteria(query, current);
  const resolved = inheritPrevious
    ? mergeSyllabusSearchCriteria(activeSyllabusSearchCriteria, current)
    : current;
  activeSyllabusSearchCriteria = resolved.hasAnyCondition ? resolved : null;
  return resolved;
}

function syllabusCourseMatchesCriteria(course, criteria) {
  if (!criteria.hasAnyCondition) {
    return false;
  }

  if (criteria.code) {
    const code = normalizeCourseSearchText(criteria.code);
    const courseCodes = [course.id, course.lct_cd].map((value) => normalizeCourseSearchText(value));
    if (!courseCodes.some((value) => value === code)) {
      return false;
    }
  }

  if (criteria.courseName) {
    const targetName = normalizeCourseSearchText(criteria.courseName);
    const courseName = normalizeCourseSearchText(course.name);
    if (courseName !== targetName) {
      return false;
    }
  }

  if (criteria.teacher) {
    const targetTeacher = normalizeCourseSearchText(criteria.teacher);
    const courseTeacher = normalizeCourseSearchText(course.teacher);
    if (!courseTeacher.includes(targetTeacher)) {
      return false;
    }
  }

  const targetAffiliation = criteria.graduateSchool || criteria.faculty || criteria.affiliation;
  if (targetAffiliation && normalizeCourseSearchText(course.faculty) !== normalizeCourseSearchText(targetAffiliation)) {
    return false;
  }

  if (criteria.department && normalizeCourseSearchText(course.department) !== normalizeCourseSearchText(criteria.department)) {
    return false;
  }

  if (criteria.termTargets?.length) {
    if (criteria.termMode === "exact" && !criteria.termTargets.includes(course.term)) {
      return false;
    }
    if (criteria.termMode === "base" && !criteria.termTargets.includes(termBase(course.term))) {
      return false;
    }
  }

  if (criteria.day && course.day !== criteria.day) {
    return false;
  }

  if (criteria.period && !(course.periods?.includes?.(criteria.period) || String(course.period) === criteria.period)) {
    return false;
  }

  if (criteria.credits && String(course.credits ?? "") !== String(criteria.credits)) {
    return false;
  }

  if (!criteria.courseName && !criteria.teacher && !criteria.code && criteria.normalizedQuery) {
    const searchableValues = [
      course.name,
      course.teacher,
      course.faculty,
      course.department,
      course.termLabel,
      dayLabels[course.day] ?? course.day,
      course.period,
      course.id,
      course.lct_cd,
      course.syllabusUrl
    ];
    const hasTextMatch = searchableValues.some((value) => {
      const normalizedValue = normalizeCourseSearchText(value);
      return normalizedValue.length >= 2 && (
        criteria.normalizedQuery.includes(normalizedValue)
        || normalizedValue.includes(criteria.normalizedQuery)
      );
    });
    const hasStructuredCondition = Boolean(targetAffiliation || criteria.department || criteria.term || criteria.day || criteria.period || criteria.credits);
    if (!hasTextMatch && !hasStructuredCondition) {
      return false;
    }
  }

  return true;
}

function syllabusReferenceForPrompt(course) {
  return {
    courseName: course.name,
    teacher: course.teacher,
    faculty: course.faculty,
    department: course.department,
    termLabel: course.termLabel,
    dayLabel: dayLabels[course.day] ?? course.day,
    period: course.period,
    periods: course.periods,
    credits: course.credits,
    syllabusCode: course.id,
    hasSyllabusUrl: Boolean(course.syllabusUrl)
  };
}

function courseLinkReference(course) {
  return {
    courseName: course.name,
    teacher: course.teacher,
    dayLabel: dayLabels[course.day] ?? course.day,
    period: course.period,
    termLabel: course.termLabel,
    credits: course.credits,
    syllabusCode: course.id,
    syllabusUrl: course.syllabusUrl
  };
}

function lastReferencedCourseFromLink(course) {
  if (!course) {
    return null;
  }
  return {
    courseCode: course.syllabusCode ?? "",
    courseName: course.courseName ?? "",
    teacher: course.teacher ?? "",
    semester: course.termLabel ?? "",
    weekday: course.dayLabel ?? "",
    period: course.period ?? "",
    credits: course.credits ?? "",
    syllabusUrl: course.syllabusUrl ?? ""
  };
}

function lastReferencedCourseAsOfficialReferences(course = lastReferencedCourse) {
  if (!course) {
    return null;
  }
  const linkCourse = {
    courseName: course.courseName,
    teacher: course.teacher,
    dayLabel: course.weekday,
    period: course.period,
    termLabel: course.semester,
    credits: course.credits,
    syllabusCode: course.courseCode,
    syllabusUrl: course.syllabusUrl
  };
  return {
    available: true,
    totalCount: 1,
    tooMany: false,
    message: "直前にAIが紹介した科目を参照しています。URL先のHTMLは取得していません。",
    searchCriteria: {
      courseName: course.courseName,
      teacher: course.teacher,
      term: course.semester,
      day: course.weekday,
      period: course.period,
      code: course.courseCode
    },
    matchedCourses: [{
      courseName: course.courseName,
      teacher: course.teacher,
      termLabel: course.semester,
      dayLabel: course.weekday,
      period: course.period,
      credits: course.credits,
      syllabusCode: course.courseCode,
      hasSyllabusUrl: Boolean(course.syllabusUrl)
    }],
    linkCourses: [linkCourse]
  };
}

function isCourseFollowupQuery(query = "") {
  return /(その科目|その授業|この科目|この授業|さっき|前の|シラバス|リンク|URL|見せて|開きたい|ちょうだい|先生|担当|教員|誰|何曜|曜日|何限|時限|何単位|単位数|時間割コード|授業コード|科目コード|課題量|中間|期末|小テスト|レポート|出席|単位の取りやすさ|取りやすさ)/i.test(String(query ?? ""));
}

function isLastCourseFollowup(query = "") {
  return Boolean(lastReferencedCourse) && isCourseFollowupQuery(query);
}

function lastReferencedCoursesAsOfficialReferences() {
  const linkCourses = lastReferencedCourses.map((course) => ({
    courseName: course.courseName,
    teacher: course.teacher,
    dayLabel: course.weekday,
    period: course.period,
    termLabel: course.semester,
    credits: course.credits,
    syllabusCode: course.courseCode,
    syllabusUrl: course.syllabusUrl
  }));
  return {
    available: true,
    totalCount: linkCourses.length,
    tooMany: false,
    message: "直前に表示した複数候補を参照しています。対象を1件に絞ってください。",
    matchedCourses: linkCourses.map((course) => ({
      courseName: course.courseName,
      teacher: course.teacher,
      termLabel: course.termLabel,
      dayLabel: course.dayLabel,
      period: course.period,
      credits: course.credits,
      syllabusCode: course.syllabusCode,
      hasSyllabusUrl: Boolean(course.syllabusUrl)
    })),
    linkCourses
  };
}

async function officialSyllabusReferencesForQuestion(query) {
  try {
    if (isLastCourseFollowup(query)) {
      return lastReferencedCourseAsOfficialReferences();
    }
    if (!lastReferencedCourse && lastReferencedCourses.length > 1 && isCourseFollowupQuery(query)) {
      return lastReferencedCoursesAsOfficialReferences();
    }

    const courses = await loadAiSyllabusCourses();
    const extractedCriteria = extractSyllabusSearchCriteria(query, courses);
    const criteria = resolveSyllabusSearchCriteria(query, extractedCriteria);
    const matched = courses
      .filter((course) => syllabusCourseMatchesCriteria(course, criteria))
      .sort((a, b) => {
        const nameA = normalizeCourseSearchText(a.name);
        const nameB = normalizeCourseSearchText(b.name);
        const queryText = normalizeCourseSearchText(criteria.courseName || query);
        const aExact = nameA && queryText.includes(nameA) ? 0 : 1;
        const bExact = nameB && queryText.includes(nameB) ? 0 : 1;
        return aExact - bExact || a.name.localeCompare(b.name, "ja");
      });
    console.log("[検索条件]", {
      course: criteria.courseName,
      teacher: criteria.teacher,
      faculty: criteria.faculty || null,
      graduateSchool: criteria.graduateSchool || null,
      department: criteria.department,
      semester: criteria.termLabel || "",
      semesterMode: criteria.termMode || "",
      semesterTargets: criteria.termTargets,
      weekday: criteria.day,
      period: criteria.period,
      credits: criteria.credits || null,
      code: criteria.code
    });
    console.log("[検索件数]", {
      before: courses.length,
      after: matched.length
    });
    const limited = matched.slice(0, 8);
    return {
      available: true,
      totalCount: matched.length,
      tooMany: matched.length > limited.length,
      message: matched.length
        ? "最新の質問と必要に応じて引き継いだ条件をAND検索した公式シラバスJSON内の科目候補です。URL先のHTMLは取得していません。"
        : "最新の質問と必要に応じて引き継いだ条件に一致する公式シラバスJSON内の科目候補は見つかりませんでした。",
      searchCriteria: {
        courseName: criteria.courseName,
        teacher: criteria.teacher,
        affiliation: criteria.affiliation,
        faculty: criteria.faculty,
        graduateSchool: criteria.graduateSchool,
        department: criteria.department,
        term: criteria.term,
        termMode: criteria.termMode,
        termTargets: criteria.termTargets,
        termLabel: criteria.termLabel,
        day: criteria.day,
        period: criteria.period,
        credits: criteria.credits,
        code: criteria.code
      },
      matchedCourses: limited.map(syllabusReferenceForPrompt),
      linkCourses: limited.map(courseLinkReference)
    };
  } catch (error) {
    console.warn("Official syllabus references could not be loaded", error);
    return {
      available: false,
      totalCount: 0,
      tooMany: false,
      message: "公式シラバスJSONを読み込めませんでした。",
      matchedCourses: [],
      linkCourses: []
    };
  }
}

function renderCoursePickerResults(day, period, selectedId = "", query = "") {
  const list = document.querySelector("#coursePickerList");
  if (!list) {
    return;
  }

  const courses = day === "special"
    ? filteredSpecialCourses(query, selectedId)
    : filteredCourses(day, period, query);
  list.innerHTML = courses.length
    ? courses.map((course) => `
      <button class="course-picker-item ${course.id === selectedId ? "is-selected" : ""}" type="button" data-pick-course="${escapeHtml(course.id)}" aria-pressed="${course.id === selectedId ? "true" : "false"}">
        <strong>${escapeHtml(course.name)}</strong>
        <span>${escapeHtml(course.teacher || "講師情報なし")}</span>
        <small>${escapeHtml(termDetailLabel(course.term))} / ${escapeHtml(course.credits || 0)}単位 / ${escapeHtml(course.id)}</small>
      </button>
    `).join("")
    : `<div class="course-picker-empty">該当科目なし</div>`;
}

function scrollSelectedCourseIntoView() {
  window.requestAnimationFrame(() => {
    const list = document.querySelector("#coursePickerList");
    const selectedButton = [...(list?.querySelectorAll("[data-pick-course]") ?? [])]
      .find((button) => button.getAttribute("aria-pressed") === "true");
    if (!list || !selectedButton) {
      return;
    }

    const listRect = list.getBoundingClientRect();
    const buttonRect = selectedButton.getBoundingClientRect();
    const centeredOffset = buttonRect.top
      - listRect.top
      - ((list.clientHeight - buttonRect.height) / 2);
    list.scrollTop += centeredOffset;
  });
}

function openCoursePicker(cell) {
  const modal = document.querySelector("#coursePickerModal");
  const search = document.querySelector("#coursePickerSearch");
  const title = document.querySelector("#coursePickerTitle");
  const clearButton = document.querySelector("#coursePickerClear");
  if (!modal || !search || !title) {
    return;
  }

  const day = cell.dataset.day;
  const period = cell.dataset.period;
  const currentId = findClass(day, period)?.syllabusId ?? "";
  modal.dataset.day = day;
  modal.dataset.period = period;
  modal.dataset.selectedCourse = currentId;
  title.textContent = `${dayLabels[day] ?? day} ${period}限の科目を選択`;
  search.value = "";
  clearButton?.removeAttribute("hidden");
  renderCoursePickerResults(day, period, currentId);
  fillCourseInfoForm(findClass(day, period));
  modal.classList.add("is-visible");
  modal.setAttribute("aria-hidden", "false");
  if (currentId) {
    scrollSelectedCourseIntoView();
  } else {
    window.setTimeout(() => search.focus(), 0);
  }
}

function openSpecialCoursePicker() {
  const modal = document.querySelector("#coursePickerModal");
  const search = document.querySelector("#coursePickerSearch");
  const title = document.querySelector("#coursePickerTitle");
  const clearButton = document.querySelector("#coursePickerClear");
  if (!modal || !search || !title) {
    return;
  }

  modal.dataset.day = "special";
  modal.dataset.period = "special";
  modal.dataset.selectedCourse = "";
  title.textContent = "集中講義などを選択";
  search.value = "";
  clearButton?.setAttribute("hidden", "");
  renderCoursePickerResults("special", "special");
  fillCourseInfoForm();
  modal.classList.add("is-visible");
  modal.setAttribute("aria-hidden", "false");
  window.setTimeout(() => search.focus(), 0);
}

function openSpecialCourseEditor(syllabusId) {
  const modal = document.querySelector("#coursePickerModal");
  const search = document.querySelector("#coursePickerSearch");
  const title = document.querySelector("#coursePickerTitle");
  const clearButton = document.querySelector("#coursePickerClear");
  const item = specialClasses().find((course) => course.syllabusId === syllabusId);
  if (!modal || !search || !title || !item) {
    return;
  }

  modal.dataset.day = "special";
  modal.dataset.period = "special";
  modal.dataset.selectedCourse = syllabusId;
  title.textContent = `${item.name}の情報を編集`;
  search.value = "";
  clearButton?.removeAttribute("hidden");
  renderCoursePickerResults("special", "special", syllabusId);
  fillCourseInfoForm(item);
  modal.classList.add("is-visible");
  modal.setAttribute("aria-hidden", "false");
  scrollSelectedCourseIntoView();
}

function closeCoursePicker() {
  const modal = document.querySelector("#coursePickerModal");
  if (!modal) {
    return;
  }

  modal.classList.remove("is-visible");
  modal.setAttribute("aria-hidden", "true");
  delete modal.dataset.day;
  delete modal.dataset.period;
  delete modal.dataset.selectedCourse;
}

function renderCoursePickerModal() {
  if (document.querySelector("#coursePickerModal")) {
    return;
  }

  document.body.insertAdjacentHTML("beforeend", `
    <div class="course-picker-modal" id="coursePickerModal" aria-hidden="true">
      <div class="course-picker-backdrop" data-close-course-picker></div>
      <section class="course-picker-dialog" role="dialog" aria-modal="true" aria-labelledby="coursePickerTitle">
        <header class="course-picker-header">
          <h2 id="coursePickerTitle">科目を選択</h2>
          <button class="ghost-button" type="button" data-close-course-picker>閉じる</button>
        </header>
        <div class="course-picker-tools">
          <input id="coursePickerSearch" type="search" placeholder="科目名・教員名・授業コードで検索" aria-label="科目検索">
          <button class="ghost-button" id="coursePickerClear" type="button" data-unregister-course>登録解除</button>
          <button class="primary-button" id="coursePickerRegister" type="button" data-register-course>登録する</button>
        </div>
        <div class="course-info-form" id="courseInfoForm">
          <div class="course-info-heading">
            <h3>授業情報</h3>
            <fieldset class="course-color-picker" aria-label="科目の色">
              <legend>科目の色</legend>
              ${courseColorOptions.map(([key, label]) => `
                <label title="${escapeHtml(label)}">
                  <input type="radio" name="courseColor" value="${escapeHtml(key)}">
                  <span class="course-color-dot course-color-${escapeHtml(key)}" aria-hidden="true"></span>
                  <span class="sr-only">${escapeHtml(label)}</span>
                </label>
              `).join("")}
            </fieldset>
          </div>
          <div class="course-info-checks">
            <label class="course-info-check course-info-check-none">
              <input type="checkbox" data-assessment-field="${escapeHtml(noApplicableAssessmentField[0])}">
              <span>${escapeHtml(noApplicableAssessmentField[1])}</span>
            </label>
            ${assessmentFields.map(([key, label]) => `
              <label>
                <input type="checkbox" data-assessment-field="${escapeHtml(key)}">
                <span>${escapeHtml(label)}</span>
              </label>
            `).join("")}
          </div>
          <label class="course-info-field">
            <span>課題量</span>
            <select id="courseWorkload">
              ${workloadOptions.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}
            </select>
          </label>
          <label class="course-info-field">
            <span>単位の取りやすさ</span>
            <select id="courseUnitDifficulty">
              <option value="">未設定</option>
              ${unitDifficultyOptions.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}
            </select>
          </label>
          <label class="course-info-field">
            <span>自由記述メモ</span>
            <textarea id="courseMemo" rows="3" placeholder="例：毎週課題あり、試験前に復習が必要など"></textarea>
          </label>
        </div>
        <div class="course-picker-list" id="coursePickerList"></div>
      </section>
    </div>
  `);
}

function renderSelectedCourse(items, displayedPeriod = "") {
  const classes = Array.isArray(items) ? items : (items?.name ? [items] : []);
  if (classes.length === 0) {
    return `<div class="slot-empty">科目を選択</div>`;
  }

  return classes.map((item) => {
    const itemPeriods = classPeriods(item);
    const primaryPeriod = itemPeriods[0] ?? displayedPeriod;
    if (itemPeriods.length > 1 && displayedPeriod !== primaryPeriod) {
      return `
        <div class="slot-course slot-course-continuation ${courseColorClass(item)}">
          <strong>${escapeHtml(item.name)}</strong>
          <small>${escapeHtml(primaryPeriod)}限に詳細表示（情報共有）</small>
        </div>
      `;
    }

    return `
      <div class="slot-course ${courseColorClass(item)}">
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(item.teacher || "講師情報なし")}</span>
        <small>${escapeHtml(termDetailLabel(item.courseTerm || item.term || item.semesterTerm || "unknown"))} / ${escapeHtml(item.credits || 0)}単位</small>
        ${courseInfoSummaryHtml(item)}
      </div>
    `;
  }).join("");
}

function filteredSpecialCourses(query = "", selectedId = "") {
  const semester = selectedSemester();
  return syllabusCourses
    .filter((course) => matchesSpecialCourseTarget(course, semester))
    .filter((course) => courseMatchesSearch(course, query))
    .sort((a, b) => a.name.localeCompare(b.name, "ja"));
}

function renderSpecialCourseEditor() {
  const editor = document.querySelector("#specialCourseEditor");
  if (!editor) {
    return;
  }

  const selectedItems = specialClasses();
  editor.innerHTML = `
    <div class="special-course-heading">
      <div>
        <h3>集中講義など</h3>
        <p>集中講義、インターンシップ、卒業論文など、曜日・時限が固定されない科目を登録できます。</p>
      </div>
    </div>
    <div class="special-course-controls">
      <button class="slot-course-button" id="openSpecialCoursePicker" type="button">集中講義などを選択</button>
    </div>
    <div class="special-course-list">
      ${selectedItems.length ? selectedItems.map((item) => `
        <div class="special-course-item">
          <div class="slot-course ${courseColorClass(item)}">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${escapeHtml(item.teacher || "講師情報なし")}</span>
            <small>${escapeHtml(termDetailLabel(item.courseTerm || "unknown"))} / ${escapeHtml(item.credits || 0)}単位</small>
            ${courseInfoSummaryHtml(item)}
          </div>
          <div class="special-course-actions">
            <button class="ghost-button" type="button" data-edit-special="${escapeHtml(item.syllabusId)}">情報を編集</button>
            <button class="ghost-button" type="button" data-remove-special="${escapeHtml(item.syllabusId)}">削除</button>
          </div>
        </div>
      `).join("") : `<div class="slot-empty">未登録</div>`}
    </div>
  `;
}

function addSpecialCourse(syllabusId) {
  const course = syllabusCourses.find((item) => item.id === syllabusId);
  if (!course) {
    showToast("科目を選択してください");
    return;
  }

  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  const alreadyExists = state.classes.some((item) => (
    item.kind === "special"
    && item.syllabusId === course.id
    && classMatchesSchedule(item, grade, faculty, department, semester)
  ));
  if (alreadyExists) {
    const existingItem = state.classes.find((item) => (
      item.kind === "special"
      && item.syllabusId === course.id
      && classMatchesSchedule(item, grade, faculty, department, semester)
    ));
    Object.assign(existingItem, readCourseInfoForm());
    saveState();
    renderHome();
    renderSpecialCourseEditor();
    updateScheduleDeleteStatus();
    showToast("集中講義などの情報を更新しました");
    return;
  }

  state.classes.push({
    id: createId("special", course.id, grade, faculty, department, semester),
    kind: "special",
    syllabusId: course.id,
    name: course.name,
    teacher: course.teacher,
    day: "special",
    grade,
    faculty,
    department,
    semester,
    period: course.id,
    credits: course.credits,
    courseTerm: course.term,
    termLabel: termDetailLabel(course.term),
    ...readCourseInfoForm()
  });

  saveState();
  renderHome();
  renderSpecialCourseEditor();
  updateScheduleDeleteStatus();
  showToast("集中講義などを追加しました");
}

function removeSpecialCourse(syllabusId) {
  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  const index = state.classes.findIndex((item) => (
    item.kind === "special"
    && item.syllabusId === syllabusId
    && classMatchesSchedule(item, grade, faculty, department, semester)
  ));

  if (index < 0) {
    return;
  }

  state.classes.splice(index, 1);
  saveState();
  renderHome();
  renderSpecialCourseEditor();
  updateScheduleDeleteStatus();
  showToast("削除しました");
}

function renderTimetableEditor() {
  const timetable = document.querySelector("#timetable");
  if (!timetable) {
    return;
  }

  const header = [
    `<div class="time-head">時限</div>`,
    ...days.map((day) => `<div class="day-head">${dayLabels[day]}</div>`)
  ].join("");

  const rows = periods.map((period) => {
    const cells = days.map((day) => {
      const slotItems = findClasses(day, period);
      return `
        <div class="slot-cell" data-day="${day}" data-period="${period}">
          <button class="slot-course-button" type="button" data-open-course-picker>
            ${slotItems.length ? "追加・変更する" : "科目を選択"}
          </button>
          ${renderSelectedCourse(slotItems, period)}
        </div>
      `;
    }).join("");

    return `<div class="period-head">${period}限</div>${cells}`;
  }).join("");

  timetable.innerHTML = header + rows;
  renderCoursePickerModal();
}

function unregisterTimetableCourse(day, period, syllabusId = "") {
  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  const before = state.classes.length;

  state.classes = state.classes.filter((item) => {
    const sameSlot = item.day === day
      && classPeriods(item).includes(period)
      && classMatchesSchedule(item, grade, faculty, department, semester);
    if (!sameSlot) {
      return true;
    }
    return syllabusId && item.syllabusId !== syllabusId;
  });

  if (state.classes.length === before) {
    return false;
  }

  saveState();
  renderHome();
  renderTimetableEditor();
  renderSpecialCourseEditor();
  updateScheduleDeleteStatus();
  return true;
}
function saveTimetableSlot(cell, syllabusId = "") {
  const day = cell.dataset.day;
  const period = cell.dataset.period;
  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  const course = syllabusCourses.find((item) => item.id === syllabusId);
  const courseInfo = readCourseInfoForm();

  if (!course) {
    state.classes = state.classes.filter((item) => !(
      item.day === day
      && classPeriods(item).includes(period)
      && classMatchesSchedule(item, grade, faculty, department, semester)
    ));
    saveState();
    renderHome();
    renderTimetableEditor();
    renderSpecialCourseEditor();
    updateScheduleDeleteStatus();
    return;
  }

  const selectedKey = quarterKey(course.term);
  const selectedIsQuarter = isQuarterTerm(course.term);
  const targetPeriods = course.periods?.length ? course.periods.map(String) : [period];
  const existingItem = state.classes.find((item) => (
    item.day === day
    && item.syllabusId === course.id
    && classMatchesSchedule(item, grade, faculty, department, semester)
    && (
      !selectedIsQuarter
      || !isQuarterTerm(item.courseTerm)
      || quarterKey(item.courseTerm) === selectedKey
    )
  ));

  state.classes = state.classes.filter((item) => {
    const overlapsTarget = item.day === day
      && classPeriods(item).some((itemPeriod) => targetPeriods.includes(itemPeriod))
      && classMatchesSchedule(item, grade, faculty, department, semester);
    if (!overlapsTarget) {
      return true;
    }
    return selectedIsQuarter
      && isQuarterTerm(item.courseTerm)
      && quarterKey(item.courseTerm) !== selectedKey;
  });

  const item = {
    id: existingItem?.id ?? createId(day, `${targetPeriods.join("-")}-${course.id}`, grade, faculty, department, semester),
    syllabusId: course.id,
    name: course.name,
    teacher: course.teacher,
    day,
    grade,
    faculty,
    department,
    semester,
    period: targetPeriods[0],
    periods: targetPeriods,
    credits: course.credits,
    courseTerm: course.term,
    termLabel: termDetailLabel(course.term),
    ...courseInfo
  };

  state.classes.push(item);

  saveState();
  renderHome();
  renderTimetableEditor();
  renderSpecialCourseEditor();
  updateScheduleDeleteStatus();
}

function loadPdfJs() {
  if (window.pdfjsLib) {
    return Promise.resolve(window.pdfjsLib);
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      if (!window.pdfjsLib) {
        reject(new Error("PDFリーダーを読み込めませんでした。"));
        return;
      }
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error("PDFリーダーを読み込めませんでした。インターネット接続を確認してください。"));
    document.head.append(script);
  });
}

async function extractPdfLines(file) {
  const pdfjsLib = await loadPdfJs();
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const rows = [];

    content.items.forEach((item) => {
      const text = item.str.trim();
      if (!text) return;

      const x = item.transform[4];
      const y = item.transform[5];
      let row = rows.find((candidate) => Math.abs(candidate.y - y) < 4);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ x, text });
    });

    rows
      .sort((a, b) => b.y - a.y)
      .forEach((row) => {
        const line = row.items
          .sort((a, b) => a.x - b.x)
          .map((item) => item.text)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (line) lines.push(line);
      });
  }

  return lines;
}

function detectTerm(text) {
  const value = text.normalize("NFKC");
  if (/(?:\u524d\u671f\s*)?\u524d\u534a/.test(value)) return "first";
  if (/(?:\u524d\u671f\s*)?\u5f8c\u534a/.test(value)) return "second";
  if (/\u524d\u671f|\u901a\u671f|\u901a\u5e74/.test(value)) return "full";
  return "unknown";
}

function termLabel(term) {
  return {
    first: "前期",
    second: "後期",
    full: "通年",
    unknown: "不明"
  }[term] ?? "不明";
}

function normalizeDay(dayText) {
  const value = dayText.toLowerCase();
  if (value.includes("\u6708") || value.startsWith("mon")) return "Mon";
  if (value.includes("\u706b") || value.startsWith("tue")) return "Tue";
  if (value.includes("\u6c34") || value.startsWith("wed")) return "Wed";
  if (value.includes("\u6728") || value.startsWith("thu")) return "Thu";
  if (value.includes("\u91d1") || value.startsWith("fri")) return "Fri";
  if (value.includes("\u571f") || value.startsWith("sat")) return "Sat";
  return "";
}

function cleanClassName(line) {
  return line.normalize("NFKC")
    .replace(/(?:\u524d\u671f\s*)?\u524d\u534a|(?:\u524d\u671f\s*)?\u5f8c\u534a|\u524d\u671f\s*\u5168\u4f53|\u524d\u671f\s*\u901a\u671f|\u524d\u671f|\u5f8c\u671f|\u901a\u5e74/g, " ")
    .replace(/[\u6708\u706b\u6c34\u6728\u91d1\u571f]\u66dc?\s*[1-6]\s*(?:\u9650|\u6642\u9650|\u6821\u6642)?/g, " ")
    .replace(/\b(mon|tue|wed|thu|fri|sat)\b\s*[1-6]\s*(period)?/gi, " ")
    .replace(/[1-6]\s*(?:\u9650|\u6642\u9650|\u6821\u6642)\s*[\u6708\u706b\u6c34\u6728\u91d1\u571f]\u66dc?/g, " ")
    .replace(/\b[0-9A-Z]{2,}[-_][0-9A-Z_-]+\b/g, " ")
    .replace(/\u5c65\u4fee|\u66dc\u65e5|\u6642\u9650|\u6559\u5ba4|\u62c5\u5f53|\u5358\u4f4d|\u79d1\u76ee|\u6388\u696d/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

function inferImportTerm(candidates, selectedMode) {
  if (selectedMode !== "auto") return selectedMode;

  const counts = candidates.reduce((summary, item) => {
    summary[item.term] = (summary[item.term] ?? 0) + 1;
    return summary;
  }, {});
  const ranked = ["first", "second", "full"]
    .map((term) => ({ term, count: counts[term] ?? 0 }))
    .sort((a, b) => b.count - a.count);

  return ranked[0].count > 0 ? ranked[0].term : "all";
}

function matchesImportTerm(candidate, mode) {
  if (mode === "all" || mode === "full") return true;
  if (mode === "first") return candidate.term === "first" || candidate.term === "full" || candidate.term === "unknown";
  if (mode === "second") return candidate.term === "second" || candidate.term === "full" || candidate.term === "unknown";
  return true;
}

function parseScheduleLines(lines, selectedMode) {
  const rawCandidates = [];
  const jpDays = "\u6708\u706b\u6c34\u6728\u91d1\u571f";
  const dayPeriodPattern = new RegExp(`([${jpDays}]|mon|tue|wed|thu|fri|sat)\\u66dc?\\s*([1-6])\\s*(?:\\u9650|\\u6642\\u9650|\\u6821\\u6642|period)?`, "gi");
  const periodDayPattern = new RegExp(`([1-6])\\s*(?:\\u9650|\\u6642\\u9650|\\u6821\\u6642|period)?\\s*([${jpDays}]|mon|tue|wed|thu|fri|sat)\\u66dc?`, "gi");

  lines.forEach((line) => {
    const source = line.normalize("NFKC").replace(/\s+/g, " ").trim();
    const term = detectTerm(source);
    const matches = [];
    let match;

    dayPeriodPattern.lastIndex = 0;
    periodDayPattern.lastIndex = 0;

    while ((match = dayPeriodPattern.exec(source)) !== null) {
      matches.push({ day: normalizeDay(match[1]), period: match[2] });
    }
    while ((match = periodDayPattern.exec(source)) !== null) {
      matches.push({ day: normalizeDay(match[2]), period: match[1] });
    }

    const name = cleanClassName(source);
    matches.forEach((item) => {
      if (item.day && item.period && name.length >= 2) {
        rawCandidates.push({ ...item, name, credits: 1, term, source });
      }
    });
  });

  const importMode = inferImportTerm(rawCandidates, selectedMode);
  const unique = new Map();
  rawCandidates
    .filter((candidate) => matchesImportTerm(candidate, importMode))
    .forEach((candidate) => {
      const key = `${candidate.day}-${candidate.period}-${candidate.name}`;
      if (!unique.has(key)) unique.set(key, candidate);
    });

  return { importMode, candidates: [...unique.values()] };
}

function applyImportedClass(candidate) {
  const grade = selectedGrade();
  const faculty = selectedAffiliation();
  const department = selectedMajor();
  const semester = selectedSemester();
  const index = state.classes.findIndex((item) => (
    item.day === candidate.day
    && item.period === candidate.period
    && classMatchesSchedule(item, grade, faculty, department, semester)
  ));
  const item = {
    id: index >= 0 ? state.classes[index].id : createId(candidate.day, candidate.period, grade, faculty, department, semester),
    name: candidate.name,
    day: candidate.day,
    grade,
    faculty,
    department,
    semester,
    period: candidate.period,
    credits: candidate.credits,
    ...normalizeCourseInfo(index >= 0 ? state.classes[index] : {})
  };

  if (index >= 0) {
    state.classes[index] = item;
  } else {
    state.classes.push(item);
  }

  saveState();
  renderTimetableEditor();
  renderHome();
  updateScheduleDeleteStatus();
}

function renderImportPreview(candidates, importMode) {
  const preview = document.querySelector("#importPreview");
  const status = document.querySelector("#importStatus");
  if (!preview || !status) return;

  status.textContent = `${candidates.length}件の科目候補が見つかりました。対象時期：${termLabel(importMode)}。`;
  preview.classList.toggle("is-visible", candidates.length > 0);
  preview.innerHTML = candidates.length
    ? candidates.map((candidate, index) => `
      <div class="import-item">
        <strong>${escapeHtml(dayLabels[candidate.day] ?? candidate.day)}</strong>
        <strong>${escapeHtml(candidate.period)}限</strong>
        <span>${escapeHtml(candidate.name)}</span>
        <span>${termLabel(candidate.term)}</span>
        <button class="ghost-button" type="button" data-import-index="${index}">反映</button>
      </div>
    `).join("") + `<button class="primary-button" id="applyAllImports" type="button">すべて反映</button>`
    : "";

  preview._candidates = candidates;
}

function filterGradeAliases(value) {
  return {
    "1st year": "1",
    "2nd year": "2",
    "3rd year": "3",
    "4th year": "4",
    Graduate: "graduate"
  }[value] ?? value;
}

function studentMatchesSearchFilters(student) {
  const grade = filterGradeAliases(document.querySelector("#filterGrade")?.value ?? "");
  const faculty = document.querySelector("#filterAffiliation")?.value.trim().toLowerCase() ?? "";
  const department = document.querySelector("#filterMajor")?.value.trim().toLowerCase() ?? "";
  const minCredits = Number(document.querySelector("#filterCredits")?.value || 0);
  const title = document.querySelector("#filterTitle")?.value ?? "";
  const titleMode = document.querySelector("#filterTitleMode")?.value ?? "exact";
  const studentGrade = filterGradeAliases(student.grade);

  const matchesGrade = !grade || studentGrade === grade;
  const matchesFaculty = !faculty || String(student.faculty ?? "").toLowerCase().includes(faculty);
  const matchesDepartment = !department || String(student.department ?? "").toLowerCase().includes(department);
  const matchesCredits = Number(student.credits ?? 0) >= minCredits;
  const hasGpa = student.gpa !== null && student.gpa !== undefined && student.gpa !== "" && Number.isFinite(Number(student.gpa));
  const studentGpa = Number(student.gpa);
  const titleMinimum = Number(title);
  const matchesTitle = title === "" || (hasGpa && (titleMode === "above"
    ? studentGpa >= titleMinimum
    : studentGpa >= titleMinimum && (titleMinimum >= 4 || studentGpa < titleMinimum + 1)));
  return matchesGrade && matchesFaculty && matchesDepartment && matchesCredits && matchesTitle;
}

function scheduleProfile(schedule) {
  const profile = schedule.profile ?? {};
  const ownerName = String(profile.name ?? schedule.ownerName ?? "匿名ユーザー").trim();
  const savedProfile = sharedProfileCache
    .map((item) => firebaseProfilePayload(item))
    .find((item) => item.name === ownerName);

  if (savedProfile) {
    return savedProfile;
  }

  return {
    name: ownerName,
    grade: profile.grade ?? schedule.grade ?? "",
    faculty: profile.faculty ?? schedule.faculty ?? "",
    department: profile.department ?? schedule.department ?? "",
    credits: Number(profile.credits ?? schedule.profileCredits ?? schedule.totalCredits ?? 0),
    gpa: profile.gpa ?? schedule.profileGpa ?? null,
    sleepHours: profile.sleepHours ?? schedule.profileSleepHours ?? "",
    partTime: profile.partTime ?? schedule.profilePartTime ?? "",
    memo: profile.memo ?? schedule.profileMemo ?? ""
  };
}

function getFirebaseStudentsFromProfiles() {
  const localNames = new Set(state.students.map((student) => student.name));
  return sharedProfileCache
    .map((profile) => firebaseProfilePayload(profile))
    .filter((profile) => profile.name && !localNames.has(profile.name))
    .map((profile) => ({
      id: `firebase-profile-${profile.name}`,
      source: "firebase-profile",
      name: profile.name,
      grade: profile.grade,
      faculty: profile.faculty,
      department: profile.department,
      credits: profile.credits,
      gpa: profile.gpa,
      sleepHours: profile.sleepHours ?? "-",
      partTime: profile.partTime,
      memo: profile.memo || "メモなし"
    }));
}

function getFirebaseStudentsFromSchedules() {
  const localNames = new Set(state.students.map((student) => student.name));
  const profileNames = new Set(sharedProfileCache.map((profile) => firebaseProfilePayload(profile).name));
  const grouped = new Map();

  sharedScheduleStudentCache.forEach((schedule) => {
    const profile = scheduleProfile(schedule);
    const name = profile.name;
    if (!name || localNames.has(name) || profileNames.has(name)) {
      return;
    }

    const current = grouped.get(name) ?? {
      id: `firebase-${name}`,
      source: "firebase",
      name,
      grade: profile.grade,
      faculty: profile.faculty,
      department: profile.department,
      credits: 0,
      gpa: null,
      sleepHours: "-",
      partTime: "",
      memo: "Firebaseに保存された時間割があります。",
      scheduleCount: 0
    };

    current.grade = current.grade || profile.grade;
    current.faculty = current.faculty || profile.faculty;
    current.department = current.department || profile.department;
    current.credits = Math.max(Number(current.credits || 0), Number(profile.credits || schedule.totalCredits || 0));
    current.gpa = current.gpa ?? profile.gpa;
    current.sleepHours = current.sleepHours === "-" ? (profile.sleepHours || "-") : current.sleepHours;
    current.partTime = current.partTime || profile.partTime;
    current.memo = profile.memo || current.memo;
    current.scheduleCount += 1;
    grouped.set(name, current);
  });

  return [...grouped.values()];
}

function getFilteredStudents() {
  return [
    ...state.students,
    ...getFirebaseStudentsFromProfiles(),
    ...getFirebaseStudentsFromSchedules()
  ].filter(studentMatchesSearchFilters);
}

function studentGpaTitle(gpa) {
  if (gpa === null || gpa === undefined || gpa === "" || !Number.isFinite(Number(gpa))) {
    return "称号未設定";
  }

  const numericGpa = Number(gpa);
  if (numericGpa >= 4) return "伝説の山大生";
  if (numericGpa >= 3) return "完璧な山大生";
  if (numericGpa >= 2) return "優秀な山大生";
  if (numericGpa >= 1) return "平凡な山大生";
  return "頑張れ山大生";
}

async function loadSharedScheduleStudentCache() {
  if (sharedScheduleStudentCacheLoaded || sharedScheduleStudentCacheLoading || !window.FirebaseSchedule?.hasFirebaseConfig?.()) {
    return;
  }

  sharedScheduleStudentCacheLoading = true;
  try {
    const [profiles, schedules] = await Promise.all([
      window.FirebaseSchedule.searchProfiles ? window.FirebaseSchedule.searchProfiles({ maxResults: 100 }) : Promise.resolve([]),
      window.FirebaseSchedule.searchSchedules({ maxResults: 500 })
    ]);
    sharedProfileCache = profiles;
    sharedScheduleStudentCache = schedules;
    sharedScheduleStudentCacheLoaded = true;
    renderSearchResults();
  } catch (error) {
    console.warn("Firebase students could not be loaded", error);
  } finally {
    sharedScheduleStudentCacheLoading = false;
  }
}

function studentCardHtml(student) {
  const gpaTitle = studentGpaTitle(student.gpa);
  const sleepText = student.sleepHours === "-" || student.sleepHours === null || student.sleepHours === undefined ? "-" : `${student.sleepHours}時間`;
  const partTimeText = student.partTime ? partTimeLabel(student.partTime) : "-";
  return `
    <button class="student-card student-card-button" type="button" data-student-id="${escapeHtml(student.id)}" data-student-source="${escapeHtml(student.source || "local")}">
      <h3>${escapeHtml(gradeLabel(student.grade))} / ${escapeHtml(programLabel(student.faculty, student.department))}</h3>
      <div class="student-meta">
        <span>${escapeHtml(student.credits)}単位</span>
        <span>${escapeHtml(gpaTitle)}</span>
        <span>睡眠 ${escapeHtml(sleepText)}</span>
        <span>アルバイト ${escapeHtml(partTimeText)}</span>
      </div>
      <span>${escapeHtml(student.memo || "メモなし")}</span>
    </button>
  `;
}

function renderSearchResults() {
  const resultList = document.querySelector("#resultList");
  if (!resultList) {
    return;
  }

  loadSharedScheduleStudentCache();
  const students = getFilteredStudents();
  const loadingMessage = sharedScheduleStudentCacheLoading
    ? `<div class="student-card"><strong>Firebaseの学生データを読み込み中です...</strong></div>`
    : "";

  resultList.innerHTML = students.length
    ? students.map(studentCardHtml).join("") + loadingMessage
    : loadingMessage || `<div class="student-card"><strong>条件に一致する学生はいません。</strong></div>`;
}

function scheduleProfileSnapshot() {
  const profile = state.profile ?? {};
  return {
    name: String(profile.name ?? "匿名ユーザー").trim() || "匿名ユーザー",
    grade: profile.grade ?? selectedGrade(),
    faculty: profile.faculty ?? selectedAffiliation(),
    department: profile.department ?? selectedMajor(),
    credits: Number(profile.credits ?? 0),
    gpa: profile.gpa ?? null,
    sleepHours: profile.sleepHours ?? "",
    partTime: profile.partTime ?? "",
    memo: profile.memo ?? ""
  };
}

function sharedSchedulePayload() {
  const classes = currentScheduleClasses();
  const totalCredits = classes.reduce((total, item) => total + Number(item.credits || 0), 0);
  const profile = scheduleProfileSnapshot();
  return {
    grade: selectedGrade(),
    gradeLabel: gradeLabel(selectedGrade()),
    semester: selectedSemester(),
    semesterLabel: semesterLabel(selectedSemester()),
    faculty: selectedAffiliation(),
    department: selectedMajor(),
    ownerName: profile.name,
    profile,
    profileMemo: profile.memo,
    profileGpa: profile.gpa,
    profileSleepHours: profile.sleepHours,
    profilePartTime: profile.partTime,
    classCount: classes.length,
    totalCredits,
    classes: classes.map((item) => ({
      syllabusId: item.syllabusId ?? "",
      name: item.name ?? "",
      teacher: item.teacher ?? "",
      day: item.day ?? "",
      dayLabel: dayLabels[item.day] ?? item.day ?? "",
      period: classPeriodLabel(item),
      periods: classPeriods(item),
      credits: Number(item.credits || 0),
      kind: item.kind ?? "regular",
      courseTerm: item.courseTerm ?? "unknown",
      termLabel: termDetailLabel(item.courseTerm ?? "unknown"),
      ...normalizeCourseInfo(item)
    }))
  };
}

function scheduleCellHtml(items, displayedPeriod = "") {
  const classes = Array.isArray(items) ? items : (items ? [items] : []);
  if (classes.length === 0) {
    return `<div class="shared-timetable-empty">-</div>`;
  }

  return classes.map((item) => {
    const primaryPeriod = classPeriods(item)[0] ?? displayedPeriod;
    const continuation = classPeriods(item).length > 1 && displayedPeriod !== primaryPeriod;
    return `
    <div class="shared-timetable-course ${courseColorClass(item)}${continuation ? " shared-timetable-continuation" : ""}">
      <strong>${escapeHtml(item.name || "科目名なし")}</strong>
      ${continuation ? `<small>${escapeHtml(primaryPeriod)}限に詳細表示（情報共有）</small>` : `
        <span>${escapeHtml(item.teacher || "講師情報なし")}</span>
        <small>${escapeHtml(item.termLabel || termDetailLabel(item.courseTerm || "unknown"))} / ${escapeHtml(item.credits || 0)}単位</small>
        ${courseInfoSummaryHtml(item)}
      `}
    </div>
  `;
  }).join("");
}

function renderSharedScheduleTimetable(schedule) {
  const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
  const regularClasses = classes.filter((item) => item.kind !== "special" && item.day && item.period);
  const specialClasses = classes.filter((item) => item.kind === "special" || item.day === "special");
  const header = [
    `<div class="shared-time-head">時限</div>`,
    ...days.map((day) => `<div class="shared-day-head">${escapeHtml(dayLabels[day] ?? day)}</div>`)
  ].join("");
  const rows = periods.map((period) => {
    const cells = days.map((day) => {
      const items = regularClasses
        .filter((candidate) => candidate.day === day && classPeriods(candidate).includes(String(period)))
        .sort((a, b) => quarterSortValue(a.courseTerm) - quarterSortValue(b.courseTerm));
      return `<div class="shared-slot-cell">${scheduleCellHtml(items, period)}</div>`;
    }).join("");
    return `<div class="shared-period-head">${escapeHtml(period)}限</div>${cells}`;
  }).join("");
  const specialList = specialClasses.length
    ? specialClasses.map((item) => `
      <li>
        <strong>${escapeHtml(item.name || "科目名なし")}</strong>
        <span>${escapeHtml(item.teacher || "講師情報なし")} / ${escapeHtml(item.termLabel || termDetailLabel(item.courseTerm || "unknown"))} / ${escapeHtml(item.credits || 0)}単位</span>
        ${courseInfoSummaryHtml(item)}
      </li>
    `).join("")
    : `<li><span>集中講義などは登録されていません。</span></li>`;

  return `
    <div class="shared-timetable-wrap">
      <div class="shared-timetable-grid">${header}${rows}</div>
    </div>
    <div class="shared-special-block">
      <h4>集中講義など</h4>
      <ul>${specialList}</ul>
    </div>
  `;
}

function renderSharedScheduleCard(schedule) {
  const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
  const profile = scheduleProfile(schedule);
  const gpaTitle = studentGpaTitle(profile.gpa);
  const sleepText = profile.sleepHours === null || profile.sleepHours === undefined || profile.sleepHours === "" ? "-" : `${profile.sleepHours}時間`;
  const partTimeText = profile.partTime ? partTimeLabel(profile.partTime) : "-";
  const creditsText = Number(profile.credits || 0) || (schedule.totalCredits ?? 0);
  return `
    <article class="shared-schedule-card">
      <header>
        <h3>${escapeHtml(schedule.gradeLabel || gradeLabel(schedule.grade))} ${escapeHtml(schedule.semesterLabel || semesterLabel(schedule.semester))}</h3>
        <span>${escapeHtml(programLabel(profile.faculty || schedule.faculty || "", profile.department || schedule.department || ""))}</span>
      </header>
      <div class="student-meta">
        <span>${escapeHtml(creditsText)}単位</span>
        <span>${escapeHtml(gpaTitle)}</span>
        <span>睡眠 ${escapeHtml(sleepText)}</span>
        <span>アルバイト ${escapeHtml(partTimeText)}</span>
      </div>
      <p class="shared-profile-memo">${escapeHtml(profile.memo || "メモなし")}</p>
      ${renderSharedScheduleTimetable(schedule)}
    </article>
  `;
}
async function saveSharedScheduleToFirebase() {
  const status = document.querySelector("#firebaseSaveStatus");
  const button = document.querySelector("#saveSharedSchedule");
  if (!status || !button) {
    return;
  }

  if (!window.FirebaseSchedule?.hasFirebaseConfig?.()) {
    status.textContent = "Firebase設定を確認してください。";
    showToast("Firebase設定を確認してください");
    return;
  }

  const payload = sharedSchedulePayload();
  if (payload.classes.length === 0) {
    status.textContent = "保存する科目がありません。";
    showToast("時間割に科目を登録してください");
    return;
  }

  const confirmed = confirm(`${payload.gradeLabel} ${payload.semesterLabel}の時間割をFirebaseに保存します。同じ学年・学期の保存済み時間割がある場合は上書きします。よろしいですか？`);
  if (!confirmed) {
    status.textContent = "保存をキャンセルしました。";
    return;
  }

  button.disabled = true;
  status.textContent = "Firebaseに保存しています...";
  try {
    const result = await window.FirebaseSchedule.saveSchedule(payload);
    const action = result.mode === "updated" ? "上書き保存" : "新規保存";
    status.textContent = `${payload.gradeLabel} ${payload.semesterLabel}の時間割を${action}しました。ID: ${result.id}`;
    showToast(`Firebaseに${action}しました`);
  } catch (error) {
    status.textContent = `保存に失敗しました: ${error.message}`;
    showToast("Firebase保存に失敗しました");
  } finally {
    button.disabled = false;
  }
}

function renderSharedScheduleResults(schedules) {
  const list = document.querySelector("#sharedScheduleResults");
  if (!list) {
    return;
  }

  list.innerHTML = schedules.length
    ? schedules.map(renderSharedScheduleCard).join("")
    : `<div class="shared-schedule-card"><strong>条件に一致する保存済み時間割はありません。</strong></div>`;
}

async function searchSharedSchedulesFromFirebase() {
  const status = document.querySelector("#sharedScheduleStatus");
  const button = document.querySelector("#searchSharedSchedules");
  if (!status || !button) {
    return;
  }

  if (!window.FirebaseSchedule?.hasFirebaseConfig?.()) {
    status.textContent = "Firebase設定を確認してください。";
    showToast("Firebase設定を確認してください");
    return;
  }

  const grade = document.querySelector("#sharedScheduleGrade")?.value ?? "";
  const semester = document.querySelector("#sharedScheduleSemester")?.value ?? "";

  button.disabled = true;
  status.textContent = "Firebaseから検索しています...";
  try {
    const schedules = await window.FirebaseSchedule.searchSchedules({ grade, semester });
    renderSharedScheduleResults(schedules);
    status.textContent = `${schedules.length}件の時間割を表示しています。`;
  } catch (error) {
    status.textContent = `検索に失敗しました: ${error.message}`;
    showToast("Firebase検索に失敗しました");
  } finally {
    button.disabled = false;
  }
}
function renderStudentScheduleViewer(student, schedules, message = "") {
  const list = document.querySelector("#studentScheduleResults");
  const title = document.querySelector("#studentScheduleTitle");
  const status = document.querySelector("#studentScheduleStatus");
  if (!list || !title || !status) {
    return;
  }

  title.textContent = `${gradeLabel(student.grade)} / ${programLabel(student.faculty, student.department)} の登録時間割`;
  status.textContent = message || `${schedules.length}件の時間割を表示しています。`;
  list.innerHTML = schedules.length
    ? schedules.map(renderSharedScheduleCard).join("")
    : `<div class="shared-schedule-card"><strong>この学生の保存済み時間割はまだありません。</strong></div>`;
}

function ensureStudentScheduleViewer() {
  if (document.querySelector("#studentScheduleViewer")) {
    return;
  }

  document.body.insertAdjacentHTML("beforeend", `
    <div class="student-schedule-viewer" id="studentScheduleViewer" aria-hidden="true">
      <div class="student-schedule-backdrop" data-close-student-schedule></div>
      <section class="student-schedule-dialog" role="dialog" aria-modal="true" aria-labelledby="studentScheduleTitle">
        <header class="student-schedule-header">
          <h2 id="studentScheduleTitle">登録時間割</h2>
          <button class="ghost-button" type="button" data-close-student-schedule>閉じる</button>
        </header>
        <div class="import-status" id="studentScheduleStatus">読み込み中です...</div>
        <div class="student-schedule-results" id="studentScheduleResults"></div>
      </section>
    </div>
  `);
}

function closeStudentScheduleViewer() {
  const viewer = document.querySelector("#studentScheduleViewer");
  if (!viewer) {
    return;
  }

  viewer.classList.remove("is-visible");
  viewer.setAttribute("aria-hidden", "true");
}

async function openStudentScheduleViewer(studentId) {
  const student = [...state.students, ...getFirebaseStudentsFromProfiles(), ...getFirebaseStudentsFromSchedules()].find((item) => item.id === studentId);
  if (!student) {
    return;
  }

  ensureStudentScheduleViewer();
  const viewer = document.querySelector("#studentScheduleViewer");
  viewer.classList.add("is-visible");
  viewer.setAttribute("aria-hidden", "false");
  renderStudentScheduleViewer(student, [], "Firebaseから時間割を読み込んでいます...");

  if (!window.FirebaseSchedule?.hasFirebaseConfig?.()) {
    renderStudentScheduleViewer(student, [], "Firebase設定を確認してください。");
    showToast("Firebase設定を確認してください");
    return;
  }

  try {
    const schedules = await window.FirebaseSchedule.searchSchedules({ ownerName: student.name, maxResults: 100 });
    renderStudentScheduleViewer(student, schedules);
  } catch (error) {
    renderStudentScheduleViewer(student, [], `読み込みに失敗しました: ${error.message}`);
    showToast("時間割の読み込みに失敗しました");
  }
}
function normalizeCourseSearchText(value = "") {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s\u3000\-_/()（）［］\[\]【】「」『』:：.．]/g, "");
}

function longestCommonSubstringLength(a, b) {
  if (!a || !b) {
    return 0;
  }
  const previous = Array(b.length + 1).fill(0);
  let longest = 0;

  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j += 1) {
      const saved = previous[j];
      previous[j] = a[i - 1] === b[j - 1] ? diagonal + 1 : 0;
      longest = Math.max(longest, previous[j]);
      diagonal = saved;
    }
  }

  return longest;
}

function questionMentionsCourse(question, course) {
  const normalizedQuestion = normalizeCourseSearchText(question);
  const syllabusId = normalizeCourseSearchText(course.syllabusId ?? course.id ?? "");
  const name = normalizeCourseSearchText(course.name ?? "");
  if (syllabusId && normalizedQuestion.includes(syllabusId)) {
    return true;
  }
  if (name.length >= 3 && normalizedQuestion.includes(name)) {
    return true;
  }
  const commonLength = longestCommonSubstringLength(normalizedQuestion, name);
  const threshold = name.length <= 6 ? name.length : 5;
  return name.length >= 3 && commonLength >= threshold;
}

function scheduleClassRecord(item = {}) {
  return {
    syllabusId: item.syllabusId ?? item.id ?? "",
    name: item.name ?? item.courseName ?? "",
    teacher: item.teacher ?? "",
    term: item.courseTerm || item.term || item.semesterTerm || "",
    termLabel: item.termLabel || termDetailLabel(item.courseTerm || item.term || item.semesterTerm || "unknown"),
    day: item.day ?? "",
    dayLabel: item.dayLabel || dayLabels[item.day] || item.day || "",
    period: item.period ?? "",
    assessment: item.assessment,
    workload: item.workload ?? "",
    unitDifficulty: item.unitDifficulty ?? "",
    courseMemo: item.courseMemo ?? ""
  };
}

function scheduleClassMatchesSyllabusCourse(item = {}, course = {}) {
  const itemCode = normalizeCourseSearchText(item.syllabusId ?? item.id ?? "");
  const courseCode = normalizeCourseSearchText(course.syllabusCode ?? course.id ?? course.lct_cd ?? "");
  if (courseCode && itemCode) {
    return itemCode === courseCode;
  }

  const itemName = normalizeCourseSearchText(item.name ?? item.courseName ?? "");
  const courseName = normalizeCourseSearchText(course.courseName ?? course.name ?? "");
  if (!itemName || !courseName || itemName !== courseName) {
    return false;
  }

  const itemTeacher = normalizeCourseSearchText(item.teacher ?? "");
  const courseTeacher = normalizeCourseSearchText(course.teacher ?? "");
  if (itemTeacher && courseTeacher && !itemTeacher.includes(courseTeacher) && !courseTeacher.includes(itemTeacher)) {
    return false;
  }

  const itemTerm = normalizeCourseSearchText(item.termLabel || termDetailLabel(item.courseTerm || item.term || item.semesterTerm || "unknown"));
  const courseTerm = normalizeCourseSearchText(course.termLabel ?? "");
  if (itemTerm && courseTerm && itemTerm !== courseTerm) {
    return false;
  }

  const itemDay = String(item.dayLabel || dayLabels[item.day] || item.day || "").replace(/曜$/, "");
  const courseDay = String(course.dayLabel || dayLabels[course.day] || course.day || "").replace(/曜$/, "");
  if (itemDay && courseDay && itemDay !== courseDay) {
    return false;
  }

  const itemPeriod = String(item.period ?? "");
  const coursePeriod = String(course.period ?? "");
  return !(itemPeriod && coursePeriod && itemPeriod !== coursePeriod);
}

function findSyllabusCourseForRecord(record = {}, courses = []) {
  const recordCode = normalizeCourseSearchText(record.syllabusId ?? "");
  if (recordCode) {
    const byCode = courses.find((course) => {
      const codes = [course.id, course.lct_cd].map((value) => normalizeCourseSearchText(value));
      return codes.includes(recordCode);
    });
    if (byCode) {
      return byCode;
    }
  }
  return courses.find((course) => scheduleClassMatchesSyllabusCourse(record, course)) ?? null;
}

function sanitizeAnonymousMemo(value = "") {
  return String(value ?? "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[メールアドレス削除]")
    .replace(/\b[a-zA-Z0-9_-]{20,}\b/g, "[ID削除]")
    .trim();
}

function emptyAssessmentBreakdown() {
  const fields = [noApplicableAssessmentField, ...assessmentFields];
  return Object.fromEntries(fields.map(([key]) => [key, { yes: 0, no: 0, unknown: 0 }]));
}

function addAssessmentBreakdown(breakdown, item) {
  const source = item.assessment;
  [noApplicableAssessmentField, ...assessmentFields].forEach(([key]) => {
    if (!source || !(key in source)) {
      breakdown[key].unknown += 1;
      return;
    }
    breakdown[key][source[key] ? "yes" : "no"] += 1;
  });
}

function courseReferenceSummaryFromRecords(records) {
  const assessment = emptyAssessmentBreakdown();
  const teacherCounts = new Map();
  const termCounts = new Map();
  const placementCounts = new Map();
  const workloadCounts = new Map();
  const unitDifficultyCounts = new Map();
  const memoCounts = new Map();

  records.forEach((item) => {
    const teacher = String(item.teacher || "講師情報なし").trim() || "講師情報なし";
    teacherCounts.set(teacher, (teacherCounts.get(teacher) ?? 0) + 1);
    addAssessmentBreakdown(assessment, item);

    const term = String(item.termLabel || item.term || "開講学期不明").trim() || "開講学期不明";
    termCounts.set(term, (termCounts.get(term) ?? 0) + 1);

    const day = String(item.dayLabel || dayLabels[item.day] || item.day || "").trim();
    const period = String(item.period || "").trim();
    const placement = day || period
      ? `${day || "曜日不明"} ${period ? `${period}限` : "時限不明"}`
      : "曜日・時限不明";
    placementCounts.set(placement, (placementCounts.get(placement) ?? 0) + 1);

    const workload = workloadOptions.includes(item.workload) ? item.workload : "未設定";
    workloadCounts.set(workload, (workloadCounts.get(workload) ?? 0) + 1);

    const unitDifficulty = unitDifficultyOptions.includes(item.unitDifficulty) ? item.unitDifficulty : "未設定";
    unitDifficultyCounts.set(unitDifficulty, (unitDifficultyCounts.get(unitDifficulty) ?? 0) + 1);

    const memo = sanitizeAnonymousMemo(item.courseMemo);
    if (memo) {
      memoCounts.set(memo, (memoCounts.get(memo) ?? 0) + 1);
    }
  });

  return {
    courseName: records[0]?.name ?? "科目名なし",
    syllabusIds: [...new Set(records.map((item) => item.syllabusId).filter(Boolean))],
    registrationCount: records.length,
    teachers: Object.fromEntries([...teacherCounts.entries()].sort((a, b) => b[1] - a[1])),
    terms: Object.fromEntries([...termCounts.entries()].sort((a, b) => b[1] - a[1])),
    placements: Object.fromEntries([...placementCounts.entries()].sort((a, b) => b[1] - a[1])),
    assessment,
    workload: Object.fromEntries([...workloadCounts.entries()].sort((a, b) => b[1] - a[1])),
    unitDifficulty: Object.fromEntries([...unitDifficultyCounts.entries()].sort((a, b) => b[1] - a[1])),
    anonymousMemos: [...memoCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([memo, count]) => ({ memo, count }))
  };
}

async function firebaseCourseReferencesForQuestion(question) {
  const firebase = await waitForFirebaseSchedule();
  if (!firebase?.hasFirebaseConfig?.() || !firebase.searchSchedules) {
    return {
      available: false,
      message: "Firebaseの保存済み時間割を参照できませんでした。",
      matchedCourses: []
    };
  }

  try {
    console.log("[Firebase検索] 対象時間割コード", []);
    const schedules = await firebase.searchSchedules({ maxResults: 500 });
    const matchedRecords = [];

    schedules.forEach((schedule) => {
      const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
      classes.forEach((item) => {
        if (!questionMentionsCourse(question, item)) {
          return;
        }
        matchedRecords.push(scheduleClassRecord(item));
      });
    });

    const grouped = new Map();
    matchedRecords.forEach((item) => {
      const key = item.syllabusId ? `id:${item.syllabusId}` : `name:${normalizeCourseSearchText(item.name)}`;
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key).push(item);
    });

    console.log("[Firebase検索] 登録件数", matchedRecords.length);
    return {
      available: true,
      message: matchedRecords.length
        ? "質問に含まれる科目名または時間割コードに一致するFirebase保存済み登録情報を匿名集計しました。ユーザー名、メールアドレス、UIDなどの個人情報は含めていません。"
        : "質問に含まれる科目名または時間割コードに一致するFirebase保存済み登録情報は見つかりませんでした。",
      matchedCourses: [...grouped.values()].map(courseReferenceSummaryFromRecords)
    };
  } catch (error) {
    console.warn("Firebase course references could not be loaded", error);
    return {
      available: false,
      message: "Firebaseの保存済み登録情報を読み込めませんでした。",
      matchedCourses: []
    };
  }
}

async function firebaseCourseReferencesForCourses(courses = []) {
  const firebase = await waitForFirebaseSchedule();
  if (!firebase?.hasFirebaseConfig?.() || !firebase.searchSchedules) {
    return {
      available: false,
      message: "Firebaseの保存済み時間割を参照できませんでした。",
      matchedCourses: []
    };
  }

  const targetCourses = (Array.isArray(courses) ? courses : []).filter(Boolean);
  const targetCodes = [...new Set(targetCourses
    .map((course) => normalizeCourseSearchText(course.syllabusCode ?? course.id ?? course.lct_cd ?? ""))
    .filter(Boolean))];

  try {
    console.log("[Firebase検索] 対象時間割コード", targetCodes);
    const schedules = await firebase.searchSchedules({ maxResults: 500 });
    const matchedRecords = [];

    schedules.forEach((schedule) => {
      const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
      classes.forEach((item) => {
        const itemCode = normalizeCourseSearchText(item.syllabusId ?? item.id ?? "");
        const matchedByCode = targetCodes.length > 0 && itemCode && targetCodes.includes(itemCode);
        const matchedByCourse = targetCodes.length === 0
          && targetCourses.some((course) => scheduleClassMatchesSyllabusCourse(item, course));
        if (matchedByCode || matchedByCourse) {
          matchedRecords.push(scheduleClassRecord(item));
        }
      });
    });

    const grouped = new Map();
    matchedRecords.forEach((item) => {
      const key = item.syllabusId ? `id:${item.syllabusId}` : `name:${normalizeCourseSearchText(item.name)}`;
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key).push(item);
    });

    console.log("[Firebase検索] 登録件数", matchedRecords.length);
    return {
      available: true,
      message: matchedRecords.length
        ? "公式シラバスJSONで特定した時間割コードを優先して、Firebase保存済み登録情報を匿名集計しました。ユーザー名、メールアドレス、UIDなどの個人情報は含めていません。"
        : "公式シラバスJSONで特定した科目に一致するFirebase保存済み登録情報は見つかりませんでした。",
      matchedCourses: [...grouped.values()].map(courseReferenceSummaryFromRecords)
    };
  } catch (error) {
    console.warn("Firebase course references could not be loaded", error);
    return {
      available: false,
      message: "Firebaseの保存済み登録情報を読み込めませんでした。",
      matchedCourses: []
    };
  }
}

function isSavedValueListQuestion(question = "") {
  const text = String(question ?? "");
  const hasListIntent = /挙げて|一覧|探して|教えて|登録されている|該当する|どれ|科目|授業|もの/.test(text);
  const hasSavedValue = /単位.*取りやす|単位.*取りにく|単位の取りやすさ|取りやすい|取りにくい|やや取りやすい|やや取りにくい|課題量|課題が?(?:少ない|普通|多い)|中間|期末|小テスト|レポート|定期課題|出席評価/.test(text);
  const asksJudgement = /思う|思いますか|そう|おすすめ|判断|比較|楽単|向いて|どんな人|忙しい|きつい|両立|GPA|改善|提案|相談|傾向|まとめて|要約|どう思う|選ぶべき/.test(text);
  return hasListIntent && hasSavedValue && !asksJudgement;
}

function extractUnitDifficultyFilter(query = "") {
  const text = String(query ?? "");
  const rules = [
    { pattern: /やや取りやすい/, value: "やや取りやすい" },
    { pattern: /やや取りにくい/, value: "やや取りにくい" },
    { pattern: /取りにくい/, value: "取りにくい" },
    { pattern: /取りやすい/, value: "取りやすい" },
    { pattern: /単位.*普通|取りやすさ.*普通/, value: "普通" }
  ];
  return rules.find((rule) => rule.pattern.test(text))?.value ?? "";
}

function extractWorkloadFilter(query = "") {
  const text = String(query ?? "");
  if (/課題量.*少ない|課題が?少ない/.test(text)) return "少ない";
  if (/課題量.*多い|課題が?多い/.test(text)) return "多い";
  if (/課題量.*普通|課題が?普通/.test(text)) return "普通";
  return "";
}

function extractAssessmentFilter(query = "") {
  const text = String(query ?? "");
  const target = [
    ["midtermExam", /中間/],
    ["finalExam", /期末/],
    ["quiz", /小テスト/],
    ["report", /レポート/],
    ["regularAssignment", /定期課題/],
    ["attendance", /出席評価|出席/]
  ].find(([, pattern]) => pattern.test(text));
  if (!target) {
    return null;
  }
  const desired = /なし|ない|無い|ありません|不要/.test(text) ? false : true;
  return { key: target[0], desired };
}

function extractSavedValueListCriteria(query = "", courses = []) {
  const syllabusCriteria = extractSyllabusSearchCriteria(query, courses);
  const unitDifficulty = extractUnitDifficultyFilter(query);
  const workload = extractWorkloadFilter(query);
  const assessment = extractAssessmentFilter(query);
  return {
    affiliation: syllabusCriteria.affiliation,
    faculty: syllabusCriteria.faculty,
    graduateSchool: syllabusCriteria.graduateSchool,
    department: syllabusCriteria.department,
    teacher: syllabusCriteria.teacher,
    term: syllabusCriteria.term,
    termMode: syllabusCriteria.termMode,
    termTargets: syllabusCriteria.termTargets,
    termLabel: syllabusCriteria.termLabel,
    day: syllabusCriteria.day,
    period: syllabusCriteria.period,
    unitDifficulty,
    workload,
    assessment,
    hasAnySavedValue: Boolean(unitDifficulty || workload || assessment)
  };
}

function officialCourseMatchesSavedValueCriteria(course = null, criteria = {}) {
  if (!course) {
    return !(
      criteria.affiliation
      || criteria.department
      || criteria.teacher
      || criteria.termTargets?.length
      || criteria.day
      || criteria.period
    );
  }
  const targetAffiliation = criteria.graduateSchool || criteria.faculty || criteria.affiliation;
  if (targetAffiliation && normalizeCourseSearchText(course.faculty) !== normalizeCourseSearchText(targetAffiliation)) return false;
  if (criteria.department && normalizeCourseSearchText(course.department) !== normalizeCourseSearchText(criteria.department)) return false;
  if (criteria.teacher && !normalizeCourseSearchText(course.teacher).includes(normalizeCourseSearchText(criteria.teacher))) return false;
  if (criteria.termTargets?.length) {
    if (criteria.termMode === "exact" && !criteria.termTargets.includes(course.term)) return false;
    if (criteria.termMode === "base" && !criteria.termTargets.includes(termBase(course.term))) return false;
  }
  if (criteria.day && course.day !== criteria.day) return false;
  if (criteria.period && !(course.periods?.includes?.(criteria.period) || String(course.period) === criteria.period)) return false;
  return true;
}

function recordMatchesSavedValueCriteria(record = {}, criteria = {}) {
  if (criteria.unitDifficulty && record.unitDifficulty !== criteria.unitDifficulty) return false;
  if (criteria.workload && record.workload !== criteria.workload) return false;
  if (criteria.assessment) {
    if (!record.assessment || !(criteria.assessment.key in record.assessment)) return false;
    if (Boolean(record.assessment[criteria.assessment.key]) !== criteria.assessment.desired) return false;
  }
  return true;
}

function savedValueListGroupKey(item = {}) {
  return item.record.syllabusId
    ? `id:${normalizeCourseSearchText(item.record.syllabusId)}`
    : `name:${normalizeCourseSearchText(item.record.name)}|teacher:${normalizeCourseSearchText(item.record.teacher)}`;
}

function syllabusReferencesFromLinkCourses(linkCourses = [], message = "") {
  const courses = Array.isArray(linkCourses) ? linkCourses : [];
  return {
    available: true,
    totalCount: courses.length,
    tooMany: false,
    message: message || (courses.length
      ? "Firebaseの保存値検索で絞り込まれた科目に対応する公式シラバスリンクです。"
      : "該当科目の公式シラバスURLは確認できませんでした。"),
    matchedCourses: courses.map((course) => ({
      courseName: course.courseName,
      teacher: course.teacher,
      termLabel: course.termLabel,
      dayLabel: course.dayLabel,
      period: course.period,
      credits: course.credits,
      syllabusCode: course.syllabusCode,
      hasSyllabusUrl: Boolean(course.syllabusUrl)
    })),
    linkCourses: courses
  };
}

async function buildSavedValueListResult(question = "") {
  if (!isSavedValueListQuestion(question)) {
    return null;
  }
  const firebase = await waitForFirebaseSchedule();
  if (!firebase?.hasFirebaseConfig?.() || !firebase.searchSchedules) {
    return {
      focus: "savedValueList",
      criteria: {},
      groups: [],
      syllabusReferences: syllabusReferencesFromLinkCourses([]),
      message: "Firebaseの保存済み時間割を参照できませんでした。"
    };
  }

  const courses = await loadAiSyllabusCourses();
  const criteria = extractSavedValueListCriteria(question, courses);
  if (!criteria.hasAnySavedValue) {
    return null;
  }

  const schedules = await firebase.searchSchedules({ maxResults: 500 });
  const matchedItems = [];
  schedules.forEach((schedule) => {
    const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
    classes.forEach((item) => {
      const record = scheduleClassRecord(item);
      if (!recordMatchesSavedValueCriteria(record, criteria)) return;
      const officialCourse = findSyllabusCourseForRecord(record, courses);
      if (!officialCourseMatchesSavedValueCriteria(officialCourse, criteria)) return;
      matchedItems.push({ record, officialCourse });
    });
  });

  const grouped = new Map();
  matchedItems.forEach((item) => {
    const key = savedValueListGroupKey(item);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(item);
  });

  const groups = [...grouped.values()].map((items) => {
    const records = items.map((item) => item.record);
    const summary = courseReferenceSummaryFromRecords(records);
    const officialCourse = items.find((item) => item.officialCourse)?.officialCourse ?? null;
    return {
      summary,
      officialCourse,
      linkCourse: officialCourse ? courseLinkReference(officialCourse) : null
    };
  }).sort((a, b) => a.summary.courseName.localeCompare(b.summary.courseName, "ja"));

  const linkCourses = groups.map((group) => group.linkCourse).filter(Boolean);
  const loggedCriteria = {
    affiliation: criteria.graduateSchool || criteria.faculty || criteria.affiliation || null,
    department: criteria.department || null,
    teacher: criteria.teacher || null,
    semester: criteria.termLabel || null,
    weekday: criteria.day || null,
    period: criteria.period || null,
    unitDifficulty: criteria.unitDifficulty || null,
    workload: criteria.workload || null,
    assessment: criteria.assessment ? { key: criteria.assessment.key, desired: criteria.assessment.desired } : null
  };
  console.log("[Firebase検索条件]", loggedCriteria);
  console.log("[Firebase検索結果]", `${groups.length}科目`);
  console.log("[シラバスリンク]", `${linkCourses.length}件`);

  return {
    focus: criteria.unitDifficulty ? "unitDifficultyList" : criteria.workload ? "workloadList" : "assessmentList",
    criteria,
    groups,
    syllabusReferences: syllabusReferencesFromLinkCourses(linkCourses),
    message: ""
  };
}
function aiSafeProfile(profile = {}) {
  const {
    name,
    email,
    mail,
    uid,
    userId,
    ownerName,
    ...safeProfile
  } = profile;
  return safeProfile;
}
async function buildAiContext(question, history = aiConversationHistory) {
  if (!state.profile) {
    throw new Error("先にプロフィールを保存してください。学年、所属、専攻、GPA、睡眠時間、時間割データを使って回答します。");
  }

  const scheduleClasses = currentScheduleClasses();
  const classCredits = scheduleClasses.reduce((total, item) => total + Number(item.credits || 0), 0);
  const apiConversationHistory = recentAiConversationForApi(history);
  const latestQuery = question;
  const savedValueListResult = await buildSavedValueListResult(latestQuery);
  const officialSyllabusReferences = savedValueListResult
    ? savedValueListResult.syllabusReferences
    : await officialSyllabusReferencesForQuestion(latestQuery);
  const officialMatchedQuery = officialSyllabusReferences.matchedCourses?.length
    ? officialSyllabusReferences.matchedCourses
        .map((course) => [course.courseName, course.syllabusCode].filter(Boolean).join(" "))
        .join("\n")
    : "";
  const firebaseCourseReferences = savedValueListResult
    ? {
        available: true,
        message: "Firebaseの保存値検索で絞り込んだ科目情報です。",
        matchedCourses: savedValueListResult.groups.map((group) => group.summary)
      }
    : officialSyllabusReferences.linkCourses?.length
      ? await firebaseCourseReferencesForCourses(officialSyllabusReferences.linkCourses)
      : await firebaseCourseReferencesForQuestion(officialMatchedQuery || latestQuery);
  return {
    question,
    savedValueListResult,
    profile: {
      ...aiSafeProfile(state.profile),
      gradeLabel: gradeLabel(state.profile.grade),
      partTimeLabel: partTimeLabel(state.profile.partTime)
    },
    schedule: {
      grade: selectedGrade(),
      gradeLabel: gradeLabel(selectedGrade()),
      semester: selectedSemester(),
      semesterLabel: semesterLabel(selectedSemester()),
      faculty: selectedAffiliation(),
      department: selectedMajor(),
      classCount: scheduleClasses.length,
      totalCredits: classCredits,
      classes: scheduleClasses.map((item) => {
        const info = normalizeCourseInfo(item);
        return {
          name: item.name,
          teacher: item.teacher ?? "",
          day: item.day,
          dayLabel: dayLabels[item.day] ?? item.day,
          period: classPeriodLabel(item),
          periods: classPeriods(item),
          credits: Number(item.credits || 0),
          term: item.courseTerm || item.term || item.semesterTerm || "unknown",
          termLabel: item.termLabel || termDetailLabel(item.courseTerm || item.term || item.semesterTerm || "unknown"),
          assessment: info.assessment,
          workload: info.workload,
          unitDifficulty: info.unitDifficulty,
          courseMemo: info.courseMemo
        };
      })
    },
    firebaseCourseReferences,
    officialSyllabusReferences
  };
}

function classifyAiQuestion(question = "", context = {}) {
  const text = String(question ?? "");
  const hasCourseReference = (context.firebaseCourseReferences?.matchedCourses?.length ?? 0) > 0;
  const localCourseMention = currentScheduleClasses().some((item) => questionMentionsCourse(text, item));
  if (/バイト|アルバイト|生活|睡眠|働|両立|空き時間/.test(text)) {
    return "life";
  }
  if (/楽単|単位.*取りやす|取りやす.*単位|単位.*取りにく|取りにく.*単位/.test(text)) {
    return "course";
  }
  if (/gpa|成績|履修|おすすめ|単位|落単|取るべき|上げたい/i.test(text)) {
    return "gpa";
  }
  if (/時間割|改善|空きコマ|全体/.test(text)) {
    return "schedule";
  }
  if (hasCourseReference || localCourseMention || /授業|科目|講義|特論|概論|演習|実験|実習|シラバス|公式|URL|リンク|レポート|テスト|試験|課題|出席|楽|楽単|単位|取りやす|取りにく|忙しい|負担|きつい|先生|教員/i.test(text)) {
    return "course";
  }
  return "general";
}

function classifyAiQuestionFocus(question = "") {
  const text = String(question ?? "");
  if (/何曜|曜日|何限|時限|いつ|どこ/.test(text)) {
    return "曜日・時限";
  }
  if (/シラバス|公式|URL|リンク/i.test(text)) {
    return "公式シラバス";
  }
  if (/担当|教員|先生|講師/.test(text)) {
    return "担当教員";
  }
  if (/レポート|毎週|毎回/.test(text)) {
    return "レポート";
  }
  if (/中間|期末|小テスト|テスト|試験|出席|評価|定期課題/.test(text)) {
    return "評価方法";
  }
  if (/楽単|単位|取りやす|取りにく/.test(text)) {
    return "単位の取りやすさ";
  }
  if (/課題量|課題|忙しい|負担|きつい|楽/.test(text)) {
    return "課題量・負担";
  }
  if (/メモ|口コミ|情報|どんな|教えて|概要|まとめ/.test(text)) {
    return "科目概要";
  }
  return "質問文から判断";
}

function aiAnswerPolicy(questionType) {
  const policies = {
    course: [
      "質問タイプ: 科目についての質問",
      "回答範囲: 科目名、担当教員、登録人数、中間テスト、期末テスト、小テスト、レポート、定期課題、出席評価、課題量、単位の取りやすさ、登録メモの要約、AIによる授業のまとめのみ。",
      "禁止: 時間割全体の分析、生活リズム、アルバイト、卒業研究、進路、キャリアセンター、次に取るべき行動には触れない。",
      "会話履歴を必ず考慮し、短い追加質問でも直前まで話していた科目を対象にする。",
      "追加質問では今回聞かれた項目だけに答え、前回回答済みの評価方法・課題量・メモなどを必要なく繰り返さない。",
      "「何曜日の何限？」なら曜日と時限だけ、「担当教員は？」なら担当教員だけ、「レポートは毎週？」ならレポート頻度やメモにある内容だけを1〜3文で答える。",
      "ユーザーが「楽単」と聞いた場合は「単位の取りやすさ」と同じ意味として解釈し、回答では「単位の取りやすさ」という表現を使う。",
      "Firebase保存済み科目登録情報がある場合は最優先で使い、登録者のうち何人が該当するかを簡潔に書く。",
      "情報がない項目は推測せず、不明または登録情報なしと書く。"
    ],
    schedule: [
      "質問タイプ: 時間割についての質問",
      "回答範囲: 時間割全体の分析、空きコマ、負担、改善案。",
      "禁止: 特定科目の詳細に寄りすぎない。"
    ],
    life: [
      "質問タイプ: バイト・生活との両立",
      "回答範囲: 空き時間、生活リズム、無理のない働き方。",
      "禁止: GPAや進路の話へ広げすぎない。"
    ],
    gpa: [
      "質問タイプ: GPA・履修相談",
      "回答範囲: 履修バランス、課題量、授業の組み合わせ、AIからのアドバイス。",
      "禁止: 質問にない生活・進路の話へ広げすぎない。"
    ],
    general: [
      "質問タイプ: 一般相談",
      "回答範囲: 質問に直接関係する情報だけ。",
      "禁止: 関係ない時間割、生活、進路の話を足さない。"
    ]
  };
  return policies[questionType] ?? policies.general;
}
function buildGeminiPrompt(context) {
  const latestQuestion = context.conversationHistory
    ?.filter((item) => item.role === "user")
    .at(-1)?.text ?? context.question;
  const questionType = classifyAiQuestion(latestQuestion, context);
  const questionFocus = classifyAiQuestionFocus(latestQuestion);
  const profileForPrompt = questionType === "course"
    ? { note: "科目についての質問のため、プロフィール詳細は回答に使わない。" }
    : context.profile;
  const scheduleForPrompt = questionType === "course"
    ? {
        note: "科目についての質問のため、時間割全体の分析・生活リズム分析には使わない。",
        classes: context.schedule.classes.map((item) => ({
          name: item.name,
          teacher: item.teacher,
          dayLabel: item.dayLabel,
          period: item.period,
          credits: item.credits,
          termLabel: item.termLabel,
          assessment: item.assessment,
          workload: item.workload,
          unitDifficulty: item.unitDifficulty,
          courseMemo: item.courseMemo
        }))
      }
    : context.schedule;

  return [
    "あなたは大学生の履修・科目情報を答える日本語のAI相談員です。",
    "最重要: 質問内容に直接関係する情報だけを答え、関係ない話題を足さないでください。",
    "会話履歴を必ず考慮し、質問が短くても「この科目」「それ」「何曜日」などが何を指すか直前の会話から判断してください。",
    "「その科目」「その授業」などの代名詞は、会話履歴とlastReferencedCourseを利用して解決してください。",
    "追加質問では、今回聞かれた内容だけを簡潔に答え、前回回答済みの情報は必要がない限り繰り返さないでください。",
    "不明な情報は推測せず、「登録情報では確認できません」と答えてください。",
    "単純な追加質問は1〜3文程度、科目全体について聞かれた場合のみ見出しや箇条書きを使って300〜500字程度で答えてください。",
    "毎回「他に質問はありますか？」のような定型文は付けないでください。",
    "公式シラバスJSON由来の情報と、Firebase由来の学生匿名登録情報は区別して書いてください。",
    "公式シラバスURLのHTML内容は取得していないため、URL先の内容を推測・要約しないでください。リンクはJavaScript側で表示されます。",
    "Firebase由来の科目登録情報がある場合は匿名集計として扱い、登録者のうち何人が該当したかを示してください。",
    "複数の登録情報で内容が分かれている場合は、年度や担当教員によって異なる可能性があると明示してください。",
    "ユーザー名、メールアドレス、UIDなどの個人情報は推測・要求・出力しないでください。",
    ...aiAnswerPolicy(questionType),
    "",
    `判定した質問タイプ: ${questionType}`,
    `今回聞かれている焦点: ${questionFocus}`,
    `最新の質問: ${latestQuestion}`,
    `会話履歴（送信順・最大20件。最後のuserが最新の質問）: ${JSON.stringify(context.conversationHistory, null, 2)}`,
    "",
    `lastReferencedCourse（JavaScript側で直前に1件へ絞れた科目）: ${JSON.stringify(lastReferencedCourse, null, 2)}`,
    `プロフィール: ${JSON.stringify(profileForPrompt, null, 2)}`,
    `時間割: ${JSON.stringify(scheduleForPrompt, null, 2)}`,
    `公式シラバスJSON内の該当候補（URL文字列は渡していません）: ${JSON.stringify(context.officialSyllabusReferences, null, 2)}`,
    `Firebase保存済み科目登録情報（匿名集計）: ${JSON.stringify(context.firebaseCourseReferences, null, 2)}`
  ].join("\n");
}

function recentAiConversationForApi(history = aiConversationHistory) {
  return history.slice(-20).map((item) => ({
    role: item.role,
    text: item.text
  }));
}

function renderMarkdownSafe(markdown = "") {
  const source = String(markdown ?? "");
  if (window.marked && window.DOMPurify) {
    return window.DOMPurify.sanitize(window.marked.parse(source));
  }
  return escapeHtml(source).replace(/\n/g, "<br>");
}

function safeSyllabusUrl(url = "") {
  try {
    const parsed = new URL(String(url ?? ""), window.location.href);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
}

function renderSyllabusLinksHtml(references = {}) {
  const courses = Array.isArray(references.linkCourses) ? references.linkCourses : [];
  if (!references.available || courses.length === 0) {
    return "";
  }

  const note = references.tooMany
    ? `<p class="syllabus-link-note">候補が多いため、上位${courses.length}件だけ表示しています。所属・学期・曜日などを追加すると絞り込めます。</p>`
    : "";
  const items = courses.map((course) => {
        const url = safeSyllabusUrl(course.syllabusUrl);
        const placement = [
          course.dayLabel ? `${course.dayLabel}曜` : "",
          course.period ? `${course.period}限` : ""
        ].filter(Boolean).join("");
        return `
          <li class="syllabus-link-item">
            <div>
              <strong>${escapeHtml(course.courseName || "科目名なし")}</strong>
              <span>${escapeHtml(course.teacher || "講師情報なし")}</span>
              <small>${escapeHtml([placement, course.termLabel, course.syllabusCode].filter(Boolean).join(" / "))}</small>
            </div>
            ${url
              ? `<a class="syllabus-link-button" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">シラバスを開く</a>`
              : `<span class="syllabus-link-missing">シラバスURLは登録されていません</span>`}
          </li>
        `;
      }).join("");

  return `
    <div class="syllabus-links">
      <p class="syllabus-link-title">公式シラバス</p>
      ${note}
      <ul>${items}</ul>
    </div>
  `;
}

function courseLabelForAnswer(course = {}) {
  const placement = [
    course.dayLabel ? `${course.dayLabel}曜` : "",
    course.period ? `${course.period}限` : ""
  ].filter(Boolean).join("");
  return [
    course.courseName || "科目名なし",
    course.teacher,
    placement,
    course.termLabel,
    course.syllabusCode
  ].filter(Boolean).join(" / ");
}

function updateReferencedCoursesFromReferences(references = {}) {
  const courses = Array.isArray(references.linkCourses) ? references.linkCourses : [];
  lastReferencedCourses = courses.map(lastReferencedCourseFromLink).filter(Boolean);
  if (lastReferencedCourses.length === 1) {
    lastReferencedCourse = lastReferencedCourses[0];
  } else if (lastReferencedCourses.length !== 0) {
    lastReferencedCourse = null;
  }
}

function localQuestionRequiresGemini(question = "") {
  const text = String(question ?? "");
  if (isSavedValueListQuestion(text)) {
    return false;
  }
  return /思う|おすすめ|向いて|どんな人|忙しい|きつい|楽単|単位.*取りやすい|単位.*取りにくい|取りやすそう|取りにくそう|両立|GPA|上げ|改善|比較|提案|相談|判断|傾向|まとめて|要約|計画|どうしたら|どう思う|選ぶべき/.test(text);
}

function localQuestionFocus(question = "", context = null) {
  const text = String(question ?? "");
  const refs = context?.officialSyllabusReferences ?? {};
  const firebaseRefs = context?.firebaseCourseReferences ?? {};
  if (context?.savedValueListResult?.focus) return context.savedValueListResult.focus;
  const hasSpecificCourse = Boolean(refs.searchCriteria?.courseName || refs.searchCriteria?.code)
    || Number(refs.totalCount) === 1
    || firebaseRefs.matchedCourses?.length === 1;
  const asksCourseDetails = /(という科目の情報|ってどんな(?:科目|授業|情報)|どんな(?:科目|授業)|について(?:教えて|何が|情報)|の情報(?:ある|を教えて)|の詳細|何が登録|課題やテスト|テスト.*情報|科目の情報)/.test(text);
  if (hasSpecificCourse && asksCourseDetails) return "courseDetails";
  if (/シラバス|リンク|URL|見せて|開きたい|ちょうだい/i.test(text)) return "syllabus";
  if (/何曜|曜日|何限|時限|いつ/.test(text)) return "placement";
  if (/担当|教員|先生|講師|誰/.test(text)) return "teacher";
  if (/何単位|単位数|単位は/.test(text) && !/取りやす|取りにく|楽単|思う/.test(text)) return "credits";
  if (/時間割コード|授業コード|科目コード|コード/.test(text)) return "code";
  if (/登録者|登録人数|何人/.test(text)) return "registration";
  if (/課題量|課題.*多い|課題.*少ない|課題.*普通|課題.*どれくらい|課題は/.test(text)) return "workload";
  if (/単位の取りやすさ|取りやすさ/.test(text) && !/思う|楽単/.test(text)) return "unitDifficulty";
  if (/中間/.test(text)) return "midtermExam";
  if (/期末/.test(text)) return "finalExam";
  if (/小テスト/.test(text)) return "quiz";
  if (/レポート/.test(text)) return "report";
  if (/定期課題/.test(text)) return "regularAssignment";
  if (/出席/.test(text)) return "attendance";
  if (/科目.*教えて|授業.*教えて|授業.*ある|科目.*ある|開講|一覧|前期|後期|火曜|水曜|木曜|金曜|月曜|土曜|[1-6]限/.test(text)) return "list";
  return "";
}

function assessmentCountText(firebaseRefs = {}, key) {
  const course = firebaseRefs.matchedCourses?.[0];
  const counts = course?.assessment?.[key];
  if (!counts) {
    return "学生の登録情報では確認できません。";
  }
  return `登録者${course.registrationCount}名のうち、あり: ${counts.yes}名、なし: ${counts.no}名、未設定: ${counts.unknown}名です。`;
}

function distributionText(map = {}) {
  const entries = Object.entries(map).filter(([, count]) => Number(count) > 0);
  return entries.length ? entries.map(([label, count]) => `${label}: ${count}名`).join("、") : "登録情報では確認できません。";
}

function distributionSummaryText(map = {}) {
  return compactCountText(map);
}

function compactCountText(map = {}) {
  const entries = Object.entries(map).filter(([, count]) => Number(count) > 0);
  if (entries.length === 0) {
    return "登録情報では確認できません";
  }
  if (entries.length === 1) {
    const [label, count] = entries[0];
    return `${label}（${count}名）`;
  }
  return entries.map(([label, count]) => `  - ${label}（${count}名）`).join("\n");
}

function assessmentSummaryText(firebaseCourse = {}, key) {
  const counts = firebaseCourse?.assessment?.[key];
  if (!counts) {
    return "登録情報では確認できません";
  }
  return compactCountText({
    あり: counts.yes,
    なし: counts.no,
    未設定: counts.unknown
  });
}

function formatBasicCourseInfo(course = {}) {
  if (!course) {
    return ["公式シラバス情報は確認できませんでした。"];
  }
  const placement = [
    course.dayLabel ? `${course.dayLabel}曜` : "",
    course.period ? `${course.period}限` : ""
  ].filter(Boolean).join("");
  const opening = [
    course.termLabel || "",
    placement ? `（${placement}）` : ""
  ].filter(Boolean).join("");
  return [
    `担当教員：${course.teacher || "講師情報なし"}`,
    `開講：${opening || "未登録"}`,
    `単位数：${course.credits ? `${course.credits}単位` : "未登録"}`,
    "",
    `所属：${course.faculty || "未登録"}`,
    `専攻：${course.department || "未登録"}`,
    `時間割コード：${course.syllabusCode || "未登録"}`
  ];
}

function assessmentDetailsLines(firebaseCourse = null) {
  if (!firebaseCourse) {
    return ["学生による登録情報はまだありません。"];
  }
  return [
    `中間テスト：${assessmentSummaryText(firebaseCourse, "midtermExam")}`,
    `期末テスト：${assessmentSummaryText(firebaseCourse, "finalExam")}`,
    `小テスト：${assessmentSummaryText(firebaseCourse, "quiz")}`,
    `レポート：${assessmentSummaryText(firebaseCourse, "report")}`,
    `定期課題：${assessmentSummaryText(firebaseCourse, "regularAssignment")}`,
    `出席評価：${assessmentSummaryText(firebaseCourse, "attendance")}`
  ];
}

function studentRegistrationDetailsLines(firebaseCourse = null) {
  if (!firebaseCourse) {
    return ["学生による登録情報はまだありません。"];
  }
  return [
    `課題量：${distributionSummaryText(firebaseCourse.workload)}`,
    `単位の取りやすさ：${distributionSummaryText(firebaseCourse.unitDifficulty)}`
  ];
}

function memoDetailsLines(firebaseCourse = null) {
  if (!firebaseCourse?.anonymousMemos?.length) {
    return ["登録情報では確認できません。"];
  }
  return firebaseCourse.anonymousMemos.slice(0, 8).map((item) => (
    `・${item.memo}${item.count > 1 ? `（${item.count}名）` : ""}`
  ));
}

function bulletize(lines = []) {
  return lines.map((line) => {
    if (!line) {
      return "";
    }
    if (line.startsWith("  - ") || line.startsWith("・")) {
      return line;
    }
    return `- ${line}`;
  });
}

function firebaseCourseDetailsLines(firebaseCourse = null) {
  if (!firebaseCourse) {
    return ["学生による登録情報はまだありません。"];
  }
  const lines = [
    `登録者数：${firebaseCourse.registrationCount}名`,
    ...assessmentDetailsLines(firebaseCourse),
    ...studentRegistrationDetailsLines(firebaseCourse)
  ];
  if (firebaseCourse.anonymousMemos?.length) {
    lines.push("", "登録メモ：");
    lines.push(...memoDetailsLines(firebaseCourse));
  } else {
    lines.push("", "登録メモ：登録情報では確認できません。");
  }
  return lines;
}

function buildCourseDetailsAnswer(course = null, firebaseCourse = null) {
  const title = course?.courseName || firebaseCourse?.courseName || "科目情報";
  const registrationLabel = firebaseCourse ? `（登録者${firebaseCourse.registrationCount}名）` : "";
  return [
    `# ${title}`,
    "",
    "## 📚 基本情報",
    ...bulletize(formatBasicCourseInfo(course)),
    "",
    `## 📝 評価方法${registrationLabel}`,
    ...bulletize(assessmentDetailsLines(firebaseCourse)),
    "",
    "## 📊 学生の登録情報",
    ...bulletize(studentRegistrationDetailsLines(firebaseCourse)),
    "",
    "## 💬 登録メモ",
    ...memoDetailsLines(firebaseCourse),
    "",
    "## 📖 公式シラバス",
    course?.syllabusUrl
      ? "下の「シラバスを開く」ボタンから公式ページを開けます。"
      : "シラバスURLは登録されていません。"
  ].join("\n");
}

function assessmentAnswerText(firebaseRefs = {}, key, question = "") {
  const course = firebaseRefs.matchedCourses?.[0];
  const base = `${assessmentCountText(firebaseRefs, key)}`;
  if (!course || !/毎週|毎回|多い|メモ|内容/.test(String(question ?? ""))) {
    return base;
  }
  const memos = course.anonymousMemos?.length
    ? course.anonymousMemos.slice(0, 8).map((item) => `- ${item.memo}${item.count > 1 ? `（${item.count}名）` : ""}`).join("\n")
    : "";
  return memos ? `${base}\n\n登録メモ:\n${memos}` : base;
}

function savedValueListConditionLabel(result = {}) {
  const criteria = result.criteria ?? {};
  if (criteria.unitDifficulty) {
    return `「単位の取りやすさ」が「${criteria.unitDifficulty}」`;
  }
  if (criteria.workload) {
    return `「課題量」が「${criteria.workload}」`;
  }
  if (criteria.assessment) {
    const labels = {
      midtermExam: "中間テスト",
      finalExam: "期末テスト",
      quiz: "小テスト",
      report: "レポート",
      regularAssignment: "定期課題",
      attendance: "出席評価"
    };
    return `「${labels[criteria.assessment.key] ?? "評価項目"}」が「${criteria.assessment.desired ? "あり" : "なし"}」`;
  }
  return "指定された保存値";
}

function savedValueListScopeLabel(criteria = {}) {
  return [
    criteria.graduateSchool || criteria.faculty || criteria.affiliation,
    criteria.department,
    criteria.termLabel,
    criteria.day ? `${dayLabels[criteria.day] ?? criteria.day}曜` : "",
    criteria.period ? `${criteria.period}限` : "",
    criteria.teacher
  ].filter(Boolean).join("・");
}

function savedValueListCourseLine(group = {}) {
  const summary = group.summary ?? {};
  const official = group.officialCourse;
  const teacher = official?.teacher || Object.keys(summary.teachers ?? {})[0] || "講師情報なし";
  const unitDifficulty = distributionSummaryText(summary.unitDifficulty);
  const workload = distributionSummaryText(summary.workload);
  const memo = summary.anonymousMemos?.[0]?.memo ?? "";
  return [
    `- ${summary.courseName || official?.name || "科目名なし"}`,
    `  担当教員：${teacher}`,
    `  単位の取りやすさ：${unitDifficulty}`,
    `  課題量：${workload}`,
    memo ? `  登録メモ：${memo}` : ""
  ].filter(Boolean).join("\n");
}

function buildSavedValueListAnswer(result = {}) {
  const condition = savedValueListConditionLabel(result);
  const scope = savedValueListScopeLabel(result.criteria ?? {});
  const groups = result.groups ?? [];
  if (result.message) {
    return result.message;
  }
  if (groups.length === 0) {
    return [
      `${condition}と登録されている科目は、現在の学生登録情報では見つかりませんでした。`,
      "",
      "※学生による登録情報に基づく結果です。"
    ].join("\n");
  }
  const linkCount = result.syllabusReferences?.linkCourses?.length ?? 0;
  return [
    `学生の匿名登録情報で、${condition}と登録されている${scope ? `${scope}の` : ""}科目は${groups.length}件です。`,
    "",
    ...groups.map(savedValueListCourseLine),
    "",
    linkCount
      ? "該当科目の公式シラバスリンクだけを下に表示します。"
      : "該当科目の公式シラバスURLは確認できませんでした。",
    "",
    "※学生による登録情報に基づく結果です。"
  ].join("\n");
}

function buildLocalAiAnswer(question, context) {
  if (localQuestionRequiresGemini(question)) {
    return null;
  }

  const focus = localQuestionFocus(question, context);
  if (!focus) {
    return null;
  }
  console.log("[質問種別]", focus);

  const refs = context.officialSyllabusReferences ?? {};
  const courses = Array.isArray(refs.linkCourses) ? refs.linkCourses : [];
  const firebaseRefs = context.firebaseCourseReferences ?? {};
  const firstCourse = courses[0];
  const firstFirebase = firebaseRefs.matchedCourses?.[0];

  if (["unitDifficultyList", "workloadList", "assessmentList"].includes(focus)) {
    const savedValueListResult = context.savedValueListResult ?? {
      groups: [],
      syllabusReferences: syllabusReferencesFromLinkCourses([])
    };
    return {
      text: buildSavedValueListAnswer(savedValueListResult),
      syllabusReferences: savedValueListResult.syllabusReferences
    };
  }

  if (focus === "courseDetails") {
    if (courses.length > 1 || (!courses.length && firebaseRefs.matchedCourses?.length > 1)) {
      const firebaseCourses = firebaseRefs.matchedCourses ?? [];
      return {
        text: [
          "候補が複数あります。どの科目の詳細を見るか、曜日・時限や時間割コードで指定してください。",
          "",
          ...(courses.length
            ? courses.slice(0, 8).map((course) => `- ${courseLabelForAnswer(course)}`)
            : firebaseCourses.slice(0, 8).map((course) => `- ${course.courseName || "科目名なし"} / ${course.syllabusIds?.join(", ") || "時間割コード未登録"}`))
        ].join("\n"),
        syllabusReferences: refs
      };
    }
    if (firstCourse) {
      console.log("[公式科目]", firstCourse.syllabusCode, firstCourse.courseName);
    }
    return {
      text: buildCourseDetailsAnswer(firstCourse, firstFirebase),
      syllabusReferences: refs
    };
  }

  if (courses.length === 0 && !firstFirebase) {
    return {
      text: "条件に一致する科目情報は見つかりませんでした。科目名・曜日・時限・担当教員などを少し具体的にしてもう一度聞いてください。",
      syllabusReferences: refs
    };
  }

  if (courses.length > 1 && !["list", "syllabus"].includes(focus)) {
    return {
      text: [
        "候補が複数あります。どの科目について知りたいか選んでください。",
        "",
        ...courses.slice(0, 8).map((course) => `- ${courseLabelForAnswer(course)}`)
      ].join("\n"),
      syllabusReferences: refs
    };
  }

  if (focus === "list") {
    return {
      text: [
        `${refs.totalCount ?? courses.length}件見つかりました。`,
        "",
        ...courses.slice(0, 8).map((course) => `- ${courseLabelForAnswer(course)}`),
        refs.tooMany ? "\n候補が多いため、所属・学期・曜日などを追加すると絞り込めます。" : ""
      ].filter(Boolean).join("\n"),
      syllabusReferences: refs
    };
  }

  if (focus === "syllabus" && courses.length > 1) {
    return {
      text: [
        "候補が複数あります。どの科目のシラバスを開くか、科目名や時間割コードで指定してください。",
        "",
        ...courses.slice(0, 8).map((course) => `- ${courseLabelForAnswer(course)}`)
      ].join("\n"),
      syllabusReferences: refs
    };
  }

  if (focus === "syllabus") {
    return {
      text: firstCourse
        ? `${firstCourse.courseName} の公式シラバスリンクを表示します。`
        : "直前の科目の公式シラバスリンクを表示します。",
      syllabusReferences: refs
    };
  }

  if (focus === "placement") {
    return {
      text: firstCourse
        ? `${firstCourse.termLabel || "開講時期不明"}の${firstCourse.dayLabel || "曜日不明"}曜${firstCourse.period ? `${firstCourse.period}限` : "時限不明"}です。`
        : "曜日・時限は公式シラバスJSONでは確認できません。",
      syllabusReferences: refs
    };
  }

  if (focus === "teacher") {
    return { text: firstCourse ? `担当教員は ${firstCourse.teacher || "講師情報なし"} です。` : "担当教員は確認できません。", syllabusReferences: refs };
  }
  if (focus === "credits") {
    return { text: firstCourse?.credits ? `${firstCourse.courseName} は ${firstCourse.credits}単位です。` : "単位数は公式シラバスJSONでは確認できません。", syllabusReferences: refs };
  }
  if (focus === "code") {
    return { text: firstCourse ? `時間割コードは ${firstCourse.syllabusCode || "未登録"} です。` : "時間割コードは確認できません。", syllabusReferences: refs };
  }
  if (focus === "registration") {
    return { text: firstFirebase ? `学生の登録情報では、登録者は${firstFirebase.registrationCount}名です。` : "Firebaseの学生登録情報では登録者を確認できません。", syllabusReferences: refs };
  }
  if (focus === "workload") {
    return { text: `課題量の登録情報は、${distributionText(firstFirebase?.workload)}。`, syllabusReferences: refs };
  }
  if (focus === "unitDifficulty") {
    return { text: `単位の取りやすさの登録情報は、${distributionText(firstFirebase?.unitDifficulty)}。`, syllabusReferences: refs };
  }

  const assessmentLabels = {
    midtermExam: "中間テスト",
    finalExam: "期末テスト",
    quiz: "小テスト",
    report: "レポート",
    regularAssignment: "定期課題",
    attendance: "出席評価"
  };
  if (assessmentLabels[focus]) {
    return {
      text: `${assessmentLabels[focus]}について、${assessmentAnswerText(firebaseRefs, focus, question)}`,
      syllabusReferences: refs
    };
  }

  return null;
}

function renderAiChat() {
  const chat = document.querySelector("#chatMessages");
  if (!chat) {
    return;
  }

  if (aiConversationHistory.length === 0) {
    chat.innerHTML = `<div class="chat-empty">プロフィールと時間割を保存して質問すると、ここに会話が表示されます。</div>`;
    return;
  }

  chat.innerHTML = aiConversationHistory.map((message) => `
    <article class="chat-message ${message.role === "user" ? "is-user" : "is-assistant"}">
      <div class="chat-bubble">
        <span class="chat-role">${message.role === "user" ? "あなた" : "AI"}</span>
        <div class="chat-content">${message.role === "assistant" ? renderMarkdownSafe(message.text) : escapeHtml(message.text).replace(/\n/g, "<br>")}</div>
        ${message.role === "assistant" ? renderSyllabusLinksHtml(message.syllabusReferences) : ""}
      </div>
    </article>
  `).join("");
  chat.scrollTop = chat.scrollHeight;
}

function resetAiChat() {
  aiConversationHistory = [];
  latestAiSyllabusReferences = [];
  lastReferencedCourse = null;
  lastReferencedCourses = [];
  activeSyllabusSearchCriteria = null;
  renderAiChat();
  const status = document.querySelector("#answerBox");
  if (status) {
    status.textContent = "";
  }
  document.querySelector("#question")?.focus();
}
function readGeminiApiKey() {
  return String(window.GEMINI_CONFIG?.apiKey ?? "").trim();
}

function readGeminiModel() {
  return String(window.GEMINI_CONFIG?.model ?? "").trim();
}

function extractGeminiAnswer(payload) {
  return String(
    payload?.output_text
      || payload?.steps?.at?.(-1)?.content?.map?.((item) => item.text || "").join("\n")
      || payload?.candidates?.[0]?.content?.parts?.map?.((part) => part.text || "").join("\n")
      || ""
  ).trim();
}

async function requestAiAnswer(question, history = aiConversationHistory, context = null) {
  const apiKey = readGeminiApiKey();
  const model = readGeminiModel();
  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY") {
    throw new Error("Gemini APIキーが設定されていません。gemini-config.js にAPIキーを入力してください。");
  }

  const aiContext = context ?? await buildAiContext(question, history);
  latestAiSyllabusReferences = aiContext.officialSyllabusReferences ?? {};
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      model,
      input: buildGeminiPrompt(aiContext)
    })
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Gemini APIの応答を読み取れませんでした。時間をおいて再度お試しください。");
  }

  if (!response.ok) {
    const message = payload?.error?.message || "Gemini APIの呼び出しに失敗しました。";
    if (response.status === 429 || /quota|rate|limit|上限/i.test(message)) {
      throw new Error("現在AIによる分析機能の利用上限に達しています。科目検索やシラバス表示は引き続き利用できます。");
    }
    throw new Error(`AI相談に失敗しました。APIキー、モデル名、利用上限を確認してください。詳細: ${message}`);
  }

  return extractGeminiAnswer(payload) || "回答を生成できませんでした。質問を少し変えてもう一度試してください。";
}

function bindEvents() {
  const profileForm = document.querySelector("#profileForm");
  if (profileForm) {
    profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submitButton = profileForm.querySelector("button[type='submit']");
      state.profile = readProfileForm();
      upsertCurrentStudent();
      saveState();

      if (submitButton) {
        submitButton.disabled = true;
      }

      try {
        const result = await saveProfileToFirebase(state.profile);
        if (result) {
          sharedProfileCache = [firebaseProfilePayload(state.profile), ...sharedProfileCache.filter((profile) => firebaseProfilePayload(profile).name !== state.profile.name)];
          const action = result.mode === "updated" ? "上書き保存" : "保存";
          showToast(`Firebaseにプロフィールを${action}しました`);
        } else {
          showToast("プロフィールを保存しました");
        }
        window.location.href = "index.html";
      } catch (error) {
        showToast(`Firebase保存に失敗しました: ${error.message}`);
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }
      }
    });
  }

  const timetable = document.querySelector("#timetable");
  if (timetable) {
    timetable.addEventListener("click", (event) => {
      const cell = event.target.closest(".slot-cell");
      if (cell && event.target.closest("[data-open-course-picker]")) {
        openCoursePicker(cell);
      }
    });
  }

  document.addEventListener("change", (event) => {
    handleAssessmentFieldChange(event.target);
  });
  document.addEventListener("input", (event) => {
    if (event.target.id !== "coursePickerSearch") {
      return;
    }

    const modal = document.querySelector("#coursePickerModal");
    const day = modal?.dataset.day;
    const period = modal?.dataset.period;
    if (!day || !period) {
      return;
    }

    renderCoursePickerResults(day, period, modal.dataset.selectedCourse ?? "", event.target.value);
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-course-picker]")) {
      closeCoursePicker();
      return;
    }

    const modal = document.querySelector("#coursePickerModal");
    const day = modal?.dataset.day;
    const period = modal?.dataset.period;
    if (!modal || !day || !period) {
      return;
    }

    const unregisterButton = event.target.closest("[data-unregister-course]");
    if (unregisterButton) {
      const selectedCourse = modal.dataset.selectedCourse ?? "";
      if (!selectedCourse) {
        showToast("登録解除する科目を選択してください");
        return;
      }

      if (day === "special") {
        removeSpecialCourse(selectedCourse);
        closeCoursePicker();
        return;
      }

      const removed = unregisterTimetableCourse(day, period, selectedCourse);
      if (!removed) {
        showToast("この科目は登録されていません");
        return;
      }
      closeCoursePicker();
      showToast("登録解除しました");
      return;
    }

    const pickButton = event.target.closest("[data-pick-course]");
    if (pickButton) {
      const pickedCourse = pickButton.dataset.pickCourse ?? "";
      modal.dataset.selectedCourse = modal.dataset.selectedCourse === pickedCourse ? "" : pickedCourse;
      if (day === "special") {
        const registeredItem = specialClasses().find((item) => item.syllabusId === modal.dataset.selectedCourse);
        fillCourseInfoForm(registeredItem);
      }
      renderCoursePickerResults(day, period, modal.dataset.selectedCourse, document.querySelector("#coursePickerSearch")?.value ?? "");
      return;
    }

    const registerButton = event.target.closest("[data-register-course]");
    if (!registerButton) {
      return;
    }

    const selectedCourse = modal.dataset.selectedCourse ?? "";
    if (!selectedCourse) {
      showToast("登録する科目を選択してください");
      return;
    }
    if (day === "special") {
      addSpecialCourse(selectedCourse);
      closeCoursePicker();
      return;
    }

    const cell = [...document.querySelectorAll(".slot-cell")]
      .find((item) => item.dataset.day === day && item.dataset.period === period);
    if (!cell) {
      return;
    }

    saveTimetableSlot(cell, selectedCourse);
    closeCoursePicker();
    showToast("時間割を保存しました");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeCoursePicker();
    }
  });

  document.querySelector("#specialCourseEditor")?.addEventListener("click", (event) => {
    if (event.target.id === "openSpecialCoursePicker") {
      openSpecialCoursePicker();
      return;
    }

    const editButton = event.target.closest("[data-edit-special]");
    if (editButton) {
      openSpecialCourseEditor(editButton.dataset.editSpecial ?? "");
      return;
    }

    const syllabusId = event.target.closest("[data-remove-special]")?.dataset.removeSpecial;
    if (syllabusId) {
      removeSpecialCourse(syllabusId);
    }
  });

  document.querySelector("#openScheduleDelete")?.addEventListener("click", openScheduleDeleteModal);

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-schedule-delete]")) {
      closeScheduleDeleteModal();
      return;
    }

    const deleteButton = event.target.closest("[data-delete-schedule-key]");
    if (deleteButton) {
      deleteSavedScheduleGroup(deleteButton.dataset.deleteScheduleKey ?? "");
    }
  });

  const scheduleSemester = document.querySelector("#scheduleSemester");
  if (scheduleSemester) {
    scheduleSemester.value = state.scheduleSemester ?? "first";
    scheduleSemester.addEventListener("change", () => {
      state.scheduleSemester = scheduleSemester.value;
      saveState();
      renderTimetableEditor();
      renderSpecialCourseEditor();
      showToast("学期を切り替えました");
    });
  }

  const scheduleGrade = document.querySelector("#scheduleGrade");
  if (scheduleGrade) {
    scheduleGrade.value = state.scheduleGrade ?? defaultScheduleGrade;
    scheduleGrade.addEventListener("change", () => {
      state.scheduleGrade = scheduleGrade.value;
      loadSyllabusCourses();
      saveState();
      renderTimetableEditor();
      renderSpecialCourseEditor();
      showToast("学年を切り替えました");
    });
  }

  const scheduleAffiliation = document.querySelector("#scheduleAffiliation");
  if (scheduleAffiliation) {
    scheduleAffiliation.addEventListener("change", () => {
      state.scheduleAffiliation = scheduleAffiliation.value;
      populateMajorSelect();
      saveState();
      loadSyllabusCourses();
      showToast("所属を切り替えました");
    });
  }

  const scheduleMajor = document.querySelector("#scheduleMajor");
  if (scheduleMajor) {
    scheduleMajor.addEventListener("change", () => {
      state.scheduleMajor = scheduleMajor.value;
      saveState();
      loadSyllabusCourses();
      showToast("専攻を切り替えました");
    });
  }

  document.querySelector("#importPdf")?.addEventListener("click", async () => {
    const fileInput = document.querySelector("#pdfInput");
    const status = document.querySelector("#importStatus");
    const file = fileInput?.files?.[0];
    if (!file) {
      showToast("PDFを選択してください");
      return;
    }

    status.textContent = "PDFを読み込んでいます...";

    try {
      const lines = await extractPdfLines(file);
      const selectedMode = document.querySelector("#termMode").value;
      const result = parseScheduleLines(lines, selectedMode);
      renderImportPreview(result.candidates, result.importMode);
      if (result.candidates.length === 0) {
        status.textContent = "科目候補が見つかりませんでした。画像のみのPDFか、別のレイアウトの可能性があります。";
      }
    } catch (error) {
      status.textContent = error.message;
      showToast("PDFの読み込みに失敗しました");
    }
  });

  document.querySelector("#importPreview")?.addEventListener("click", (event) => {
    const preview = event.currentTarget;
    if (event.target.id === "applyAllImports") {
      preview._candidates?.forEach(applyImportedClass);
      showToast("すべての候補を反映しました");
      return;
    }

    const index = event.target.dataset.importIndex;
    if (index === undefined) {
      return;
    }

    const candidate = preview._candidates?.[Number(index)];
    if (candidate) {
      applyImportedClass(candidate);
      showToast("候補を反映しました");
    }
  });

  document.querySelectorAll("#filterGrade, #filterAffiliation, #filterMajor, #filterCredits, #filterTitle, #filterTitleMode")
    .forEach((input) => input.addEventListener("input", renderSearchResults));

  document.querySelector("#resultList")?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-student-id]");
    if (card) {
      openStudentScheduleViewer(card.dataset.studentId);
    }
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-student-schedule]")) {
      closeStudentScheduleViewer();
    }
  });

  window.addEventListener("firebase-schedule-ready", () => {
    renderSearchResults();
  });

  document.querySelector("#saveSharedSchedule")?.addEventListener("click", saveSharedScheduleToFirebase);
  document.querySelector("#searchSharedSchedules")?.addEventListener("click", searchSharedSchedulesFromFirebase);

  const aiForm = document.querySelector("#aiForm");
  if (aiForm) {
    const questionInput = document.querySelector("#question");
    const answerBox = document.querySelector("#answerBox");
    const submitButton = aiForm.querySelector("button[type='submit']");
    renderAiChat();

    questionInput?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        aiForm.requestSubmit();
      }
    });

    document.querySelector("#resetAiChat")?.addEventListener("click", resetAiChat);

    aiForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const question = questionInput?.value.trim() ?? "";

      if (!question) {
        answerBox.textContent = "質問を入力してください。";
        return;
      }

      aiConversationHistory.push({ role: "user", text: question });
      questionInput.value = "";
      renderAiChat();

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "回答を作成中…";
      }
      answerBox.textContent = "回答を作成中…";

      try {
        const context = await buildAiContext(question, aiConversationHistory);
        latestAiSyllabusReferences = context.officialSyllabusReferences ?? {};
        const localAnswer = buildLocalAiAnswer(question, context);
        let answer = "";

        if (localAnswer) {
          console.log("[AI相談] ローカル検索で回答");
          answer = localAnswer.text;
          latestAiSyllabusReferences = localAnswer.syllabusReferences ?? latestAiSyllabusReferences;
        } else {
          console.log("[AI相談] Gemini APIを使用");
          answer = await requestAiAnswer(question, aiConversationHistory, context);
        }

        updateReferencedCoursesFromReferences(latestAiSyllabusReferences);
        aiConversationHistory.push({ role: "assistant", text: answer, syllabusReferences: latestAiSyllabusReferences });
        renderAiChat();
        answerBox.textContent = "";
      } catch (error) {
        aiConversationHistory.push({ role: "assistant", text: error.message });
        renderAiChat();
        answerBox.textContent = error.message;
        showToast("AI相談に失敗しました");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = "相談する";
        }
        questionInput?.focus();
      }
    });
  }

  document.querySelector("#resetProfile")?.addEventListener("click", () => {
    if (!confirm("この端末に保存されているプロフィール入力だけをリセットしますか？時間割データは残ります。")) {
      return;
    }

    state.profile = null;
    state.students = state.students.filter((student) => student.id !== "current-user");
    saveState();
    document.querySelector("#profileForm")?.reset();
    showToast("プロフィール入力をリセットしました");
    showProfileRequiredOverlay();
  });

  document.querySelector("#resetDemo")?.addEventListener("click", () => {
    if (!confirm("保存済みのプロフィールと時間割データをリセットしますか？")) {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
    state.profile = null;
    state.classes = [];
    state.students = [...demoStudents];
    state.scheduleGrade = defaultScheduleGrade;
    state.scheduleAffiliation = defaultScheduleAffiliation;
    state.scheduleMajor = defaultScheduleMajor;
    state.scheduleSemester = "first";
    showToast("データをリセットしました");
    showProfileRequiredOverlay();
    window.setTimeout(() => window.location.reload(), 300);
  });
}

showProfileRequiredOverlay();
setActiveNav();
fillProfileForm();
const initialSemesterSelect = document.querySelector("#scheduleSemester");
if (initialSemesterSelect) {
  initialSemesterSelect.value = state.scheduleSemester ?? "first";
}
const initialGradeSelect = document.querySelector("#scheduleGrade");
if (initialGradeSelect) {
  initialGradeSelect.value = state.scheduleGrade ?? defaultScheduleGrade;
}
async function initializeApp() {
  await setupProgramSelectors();
  await setupProfileProgramSelectors();
  await setupSearchProgramSelectors();
  showProfileRequiredOverlay();
  renderHome();
  renderTimetableEditor();
  renderSpecialCourseEditor();
  renderSearchResults();
  updateScheduleDeleteStatus();
  bindEvents();
  loadSyllabusCourses();
}

initializeApp();

































































