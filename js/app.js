import { addImage, getAllImages, deleteImage, getRandomImage } from "./db.js";
import { randomMessage } from "./messages.js";
import { PulseGame } from "./game.js";

const screens = {
  start: document.getElementById("screen-start"),
  game: document.getElementById("screen-game"),
  result: document.getElementById("screen-result"),
  gallery: document.getElementById("screen-gallery")
};

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.remove("active"));
  screens[name].classList.add("active");
}

let currentMode = "genki";
let game = null;
let galleryObjectUrls = [];

function startGame(mode) {
  currentMode = mode;
  showScreen("game");

  if (game) game.stop();
  game = new PulseGame({
    mode,
    circleEl: document.getElementById("pulse-circle"),
    feedbackEl: document.getElementById("game-feedback"),
    instructionEl: document.getElementById("game-instruction"),
    dotsEl: document.getElementById("score-dots"),
    tapTarget: document.querySelector("#screen-game .game-inner"),
    onComplete: () => finishGame(mode)
  });
  game.start();
}

async function finishGame(mode) {
  document.getElementById("result-message").textContent = randomMessage(mode);

  const imageWrap = document.getElementById("result-image-wrap");
  imageWrap.innerHTML = "";

  if (mode === "genki") {
    const record = await getRandomImage();
    if (record) {
      const url = URL.createObjectURL(record.blob);
      const img = document.createElement("img");
      img.src = url;
      img.alt = "保存したイラスト";
      imageWrap.appendChild(img);
    }
  }

  showScreen("result");
}

function revokeGalleryUrls() {
  galleryObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  galleryObjectUrls = [];
}

async function renderGallery() {
  const grid = document.getElementById("gallery-grid");
  const emptyMsg = document.getElementById("gallery-empty");
  revokeGalleryUrls();
  grid.innerHTML = "";

  const images = await getAllImages();
  emptyMsg.style.display = images.length === 0 ? "block" : "none";

  images
    .sort((a, b) => b.createdAt - a.createdAt)
    .forEach((record) => {
      const url = URL.createObjectURL(record.blob);
      galleryObjectUrls.push(url);
      const img = document.createElement("img");
      img.src = url;
      img.alt = "保存したイラスト";
      img.dataset.id = record.id;
      img.addEventListener("click", () => openLightbox(record.id, url));
      grid.appendChild(img);
    });
}

function openLightbox(id, url) {
  const lightbox = document.getElementById("lightbox");
  document.getElementById("lightbox-img").src = url;
  lightbox.dataset.imageId = id;
  lightbox.classList.add("active");
}

function closeLightbox() {
  document.getElementById("lightbox").classList.remove("active");
}

// ---------- 分岐画面 ----------

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => startGame(btn.dataset.mode));
});

document.getElementById("btn-open-gallery").addEventListener("click", async () => {
  await renderGallery();
  showScreen("gallery");
});

// ---------- ゲーム画面 ----------

document.getElementById("btn-game-back").addEventListener("click", () => {
  if (game) game.stop();
  showScreen("start");
});

// ---------- 結果画面 ----------

document.getElementById("btn-play-again").addEventListener("click", () => startGame(currentMode));

document.getElementById("btn-to-gallery").addEventListener("click", async () => {
  await renderGallery();
  showScreen("gallery");
});

document.getElementById("btn-to-home").addEventListener("click", () => showScreen("start"));

// ---------- ギャラリー画面 ----------

document.getElementById("btn-gallery-back").addEventListener("click", () => showScreen("start"));

document.getElementById("gallery-file-input").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  await addImage(file);
  e.target.value = "";
  await renderGallery();
});

// ---------- ライトボックス ----------

document.getElementById("btn-lightbox-close").addEventListener("click", closeLightbox);

document.getElementById("btn-lightbox-delete").addEventListener("click", async () => {
  const id = Number(document.getElementById("lightbox").dataset.imageId);
  await deleteImage(id);
  closeLightbox();
  await renderGallery();
});

// ---------- サービスワーカー ----------

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
