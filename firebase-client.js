// @ts-nocheck
 document.getElementById("onlineStatus").textContent = "Firebase: đã tải file JS";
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

const isConfigured =
  firebaseConfig.apiKey !== "DAN_API_KEY_VAO_DAY" &&
  firebaseConfig.projectId !== "TEN_PROJECT" &&
  firebaseConfig.databaseURL.includes("firebasedatabase.app");

if (!isConfigured) {
  statusEl.textContent = "Firebase: chờ cấu hình";
  window.accountMenu = () =>
    alert("Hãy kiểm tra firebase-config.js và Realtime Database.");
} else {
  try {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getDatabase(app);

    let currentUser = null;
    let saveTimer = null;
    let presenceTimer = null;
    let presenceListener = null;
    let lastSaved = "";

    window.accountMenu = async () => {
      if (currentUser) {
        const choice = prompt(
          `Đang đăng nhập: ${currentUser.email}\n1 = Đăng xuất\n2 = Lưu nhân vật ngay`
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

      const password = prompt("Nhập mật khẩu (ít nhất 6 ký tự):");
      if (!password) return;

      try {
        if (choice === "1") {
          await createUserWithEmailAndPassword(
            auth, email.trim(), password
          );
        } else {
          await signInWithEmailAndPassword(
            auth, email.trim(), password
          );
        }
      } catch (error) {
        alert("Không thể đăng nhập: " + error.message);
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

      await update(ref(db, `presence/${currentUser.uid}`), {
        displayName: currentUser.email?.split("@")[0] || "Lữ khách",
        x: Math.round(data.x),
        y: Math.round(data.y),
        level: data.level,
        lastSeen: Date.now()
      });
    }

    onAuthStateChanged(auth, async (user) => {
      currentUser = user;

      clearInterval(saveTimer);
      clearInterval(presenceTimer);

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
        const snap = await get(
          ref(db, `players/${user.uid}/character`)
        );

        if (snap.exists() && window.applyPixelPlayerData) {
          window.applyPixelPlayerData(snap.val());
        }

        const myPresence = ref(db, `presence/${user.uid}`);

        await onDisconnect(myPresence).remove();
        await updatePresence();

        saveTimer = setInterval(() => {
          saveCharacter().catch(console.error);
        }, 8000);

        presenceTimer = setInterval(() => {
          updatePresence().catch(console.error);
        }, 2500);

        presenceListener = onValue(
          ref(db, "presence"),
          (snapshot) => {
            const online = snapshot.exists()
              ? Object.keys(snapshot.val()).length
              : 0;

            statusEl.textContent =
              `Online: ${online} · ${user.email}`;
          },
          (error) => {
            console.error(error);
            statusEl.textContent = "Firebase: lỗi đọc trạng thái";
          }
        );

      } catch (error) {
        statusEl.textContent = "Firebase: lỗi quyền truy cập";
        console.error(error);

        alert(
          "Firebase đã đăng nhập nhưng chưa đọc/ghi được Database.\n" +
          error.message
        );
      }
    });

    window.addEventListener("beforeunload", () => {
      saveCharacter().catch(() => {});
    });

  } catch (error) {
    statusEl.textContent = "Firebase: lỗi cấu hình";
    console.error(error);
  }
}
