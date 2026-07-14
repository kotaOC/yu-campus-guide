import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const PLACEHOLDER_PREFIX = "YOUR_";
const COLLECTION_NAME = "sharedSchedules";
const PROFILE_COLLECTION_NAME = "profiles";

function hasFirebaseConfig() {
  return Boolean(
    firebaseConfig.apiKey
    && firebaseConfig.projectId
    && !String(firebaseConfig.apiKey).startsWith(PLACEHOLDER_PREFIX)
    && !String(firebaseConfig.projectId).startsWith(PLACEHOLDER_PREFIX)
  );
}

let db = null;

function firestore() {
  if (!hasFirebaseConfig()) {
    throw new Error("firebase-config.js に Firebase の設定を入力してください。");
  }

  if (!db) {
    db = getFirestore(initializeApp(firebaseConfig));
  }

  return db;
}

function scheduleMatchesPayload(data, payload) {
  return data.ownerName === payload.ownerName
    && data.grade === payload.grade
    && data.semester === payload.semester
    && (!payload.faculty || data.faculty === payload.faculty)
    && (!payload.department || data.department === payload.department);
}

async function matchingScheduleDocs(payload, maxResults = 100) {
  const snapshot = await getDocs(query(
    collection(firestore(), COLLECTION_NAME),
    orderBy("savedAt", "desc"),
    limit(maxResults)
  ));

  return snapshot.docs.filter((item) => scheduleMatchesPayload(item.data(), payload));
}

async function findExistingSchedule(payload) {
  const docs = await matchingScheduleDocs(payload, 100);
  return docs[0];
}

async function findExistingProfile(payload) {
  const snapshot = await getDocs(query(
    collection(firestore(), PROFILE_COLLECTION_NAME),
    orderBy("savedAt", "desc"),
    limit(100)
  ));

  return snapshot.docs.find((item) => {
    const data = item.data();
    return data.ownerName === payload.ownerName;
  });
}
async function saveSchedule(payload) {
  const now = new Date().toISOString();
  const existing = await findExistingSchedule(payload);
  const data = {
    ...payload,
    savedAt: serverTimestamp(),
    clientSavedAt: now
  };

  if (existing) {
    await updateDoc(doc(firestore(), COLLECTION_NAME, existing.id), data);
    return { id: existing.id, mode: "updated" };
  }

  const ref = await addDoc(collection(firestore(), COLLECTION_NAME), data);
  return { id: ref.id, mode: "created" };
}

async function searchSchedules({ grade, semester, ownerName, maxResults = 20 } = {}) {
  const snapshot = await getDocs(query(
    collection(firestore(), COLLECTION_NAME),
    orderBy("savedAt", "desc"),
    limit(Math.max(20, maxResults))
  ));

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter((item) => !grade || item.grade === grade)
    .filter((item) => !semester || item.semester === semester)
    .filter((item) => !ownerName || item.ownerName === ownerName)
    .slice(0, maxResults);
}

async function saveProfile(payload) {
  const now = new Date().toISOString();
  const existing = await findExistingProfile(payload);
  const data = {
    ...payload,
    savedAt: serverTimestamp(),
    clientSavedAt: now
  };

  if (existing) {
    await updateDoc(doc(firestore(), PROFILE_COLLECTION_NAME, existing.id), data);
    return { id: existing.id, mode: "updated" };
  }

  const ref = await addDoc(collection(firestore(), PROFILE_COLLECTION_NAME), data);
  return { id: ref.id, mode: "created" };
}

async function searchProfiles({ grade, maxResults = 100 } = {}) {
  const snapshot = await getDocs(query(
    collection(firestore(), PROFILE_COLLECTION_NAME),
    orderBy("savedAt", "desc"),
    limit(Math.max(20, maxResults))
  ));

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter((item) => !grade || item.grade === grade)
    .slice(0, maxResults);
}

async function deleteSchedule(payload) {
  const docs = await matchingScheduleDocs(payload, 100);
  await Promise.all(docs.map((item) => deleteDoc(doc(firestore(), COLLECTION_NAME, item.id))));
  return { count: docs.length, ids: docs.map((item) => item.id) };
}
window.FirebaseSchedule = {
  hasFirebaseConfig,
  saveSchedule,
  deleteSchedule,
  saveProfile,
  searchSchedules,
  searchProfiles
};

window.dispatchEvent(new Event("firebase-schedule-ready"));







