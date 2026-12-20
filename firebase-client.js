// @ts-nocheck
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getDatabase,
  ref,
  get,
  set,
  update,
  onValue,
  onDisconnect
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

import { firebaseConfig } from "./firebase-config.js";

const statusEl = document.getElementById("onlineStatus");

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

let currentUser = null;
let saveTimer = null;
let presenceTimer = null;
let presenceListener = null;
let lastSaved = "";

let remotePlayers = [];

window.getRemotePlayers = () => remotePlayers;

window.accountMenu = async () => {
  if (currentUser) {
    const choice = prompt(
      `Đang đăng nhập: ${currentUser.email}\n1 = Đăng xuất\n2 = Lưu nhân vật`
    );

    if (choice === "1") await signOut(auth);
    if (choice === "2") await saveCharacter();
    return;
  }

  const choice = prompt(
    "TÀI KHOẢN HUYỀN THOẠI PIXEL\n1 = Đăng ký\n2 = Đăng nhập"
  );

  if (choice !== "1" && choice !== "2") return;

  const email = prompt("Nhập email:");
  if (!email) return;

  const password = prompt("Nhập mật khẩu:");
  if (!password) return;

  try {
    if (choice === "1") {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    } else {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    }
  } catch (error) {
    alert("Lỗi tài khoản: " + error.message);
  }
};

async function saveCharacter() {
  if (!currentUser || !window.getPixelPlayerData) return;

  const data = window.getPixelPlayerData();

  const payload = {
    ...data,
    updatedAt: Date.now()
  };

  const signature = JSON.stringify(payload);

  if (signature === lastSaved) return;

  await set(
    ref(db, `players/${currentUser.uid}/character`),
    payload
  );

  lastSaved = signature;
}

async function updatePresence() {
  if (!currentUser || !window.getPixelPlayerData) return;

  const data = window.getPixelPlayerData();

  await set(ref(db, `presence/${currentUser.uid}`), {
    uid: currentUser.uid,
    displayName: currentUser.email?.split("@")[0] || "Lữ khách",
    x: Math.round(data.x),
    y: Math.round(data.y),
    level: data.level,
    hp: data.hp,
    lastSeen: Date.now()
  });
}

function listenForPlayers() {
  if (presenceListener) {
    presenceListener();
    presenceListener = null;
  }

  presenceListener = onValue(
    ref(db, "presence"),
    snapshot => {
      const now = Date.now();
      const all = snapshot.val() || {};

      remotePlayers = Object.entries(all)
        .filter(([uid, p]) =>
          uid !== currentUser?.uid &&
          p &&
          Number.isFinite(p.x) &&
          Number.isFinite(p.y) &&
          now - (p.lastSeen || 0) < 15000
        )
        .map(([uid, p]) => ({
          uid,
          displayName: p.displayName || "Lữ khách",
          x: p.x,
          y: p.y,
          level: p.level || 1,
          hp: p.hp || 100
        }));

      const online = Object.keys(all).filter(uid => {
        const p = all[uid];
        return p && now - (p.lastSeen || 0) < 15000;
      }).length;

      statusEl.textContent = `Online: ${online}`;
    },
    error => {
      console.error(error);
      statusEl.textContent = "Firebase: lỗi đọc người chơi";
    }
  );
}

onAuthStateChanged(auth, async user => {
  currentUser = user;

  clearInterval(saveTimer);
  clearInterval(presenceTimer);

  remotePlayers = [];

  if (presenceListener) {
    presenceListener();
    presenceListener = null;
  }

  if (!user) {
    statusEl.textContent = "Firebase: chưa đăng nhập";
    return;
  }

  statusEl.textContent = "Firebase: đang kết nối...";

  lastSaved = "";

  try {
    const characterRef = ref(
      db,
      `players/${user.uid}/character`
    );

    const snap = await get(characterRef);

    if (snap.exists() && window.applyPixelPlayerData) {
      window.applyPixelPlayerData(snap.val());
    }

    const myPresence = ref(db, `presence/${user.uid}`);

    await onDisconnect(myPresence).remove();

    await updatePresence();

    listenForPlayers();

    saveTimer = setInterval(() => {
      saveCharacter().catch(console.error);
    }, 8000);

    presenceTimer = setInterval(() => {
      updatePresence().catch(console.error);
    }, 2500);

    statusEl.textContent = "Firebase: Online";

  } catch (error) {
    console.error(error);
    statusEl.textContent = "Firebase: lỗi kết nối";

    alert("Lỗi Firebase: " + error.message);
  }
});

window.addEventListener("beforeunload", () => {
  saveCharacter().catch(() => {});
});
