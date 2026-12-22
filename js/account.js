/* ============================================
   ACCURANT ARENA - ACCOUNT.JS
   Level akun, EXP akun, dan koin. Disimpan ke HP oleh storage.js.
   (Hadiah pertarungan giliran lama sudah dihapus; hadiah real-time menyusul.)
   ============================================ */

const DEFAULT_PLAYER_NAME = "Pemain";
const STARTING_COINS = 0; // modal akun baru: 0 koin. Pemain baru memilih 1 dari 3 murid gratis (pembuka.js)

let playerAccount = {
  name: DEFAULT_PLAYER_NAME,
  avatar: "", // foto profil dari galeri (data URL kecil), kosong = ikon bawaan
  level: 1,
  exp: 0,
  coins: STARTING_COINS
};

// Id murid yang dimiliki: murid pertama (pembuka.js) + yang dibeli di Daftar (daftar.js).
let ownedCharacterIds = [];

/**
 * EXP yang dibutuhkan untuk naik dari level tertentu ke level berikutnya.
 * Sengaja dibuat sederhana: makin tinggi level, makin banyak EXP yang perlu.
 */
function expNeededForLevel(level) {
  return level * 100;
}

/**
 * Menambahkan koin & EXP ke akun, dan memproses naik level kalau EXP cukup.
 * @returns {boolean} true kalau akun naik level
 */
function addAccountRewards(coins, exp) {
  playerAccount.coins += coins;
  playerAccount.exp += exp;

  let leveledUp = false;
  while (playerAccount.exp >= expNeededForLevel(playerAccount.level)) {
    playerAccount.exp -= expNeededForLevel(playerAccount.level);
    playerAccount.level += 1;
    leveledUp = true;
  }
  if (typeof saveGame === "function") saveGame(); // storage.js
  return leveledUp;
}

/**
 * Memperbarui seluruh tampilan akun: foto profil, nama, bar EXP, dan koin
 * (Beranda dan Toko).
 */
function updateAccountBar() {
  const need = expNeededForLevel(playerAccount.level);
  const pct = Math.max(0, Math.min(100, Math.round((playerAccount.exp / need) * 100)));

  const level = document.getElementById("avatar-level");
  if (level) level.textContent = "Lv. " + playerAccount.level;

  const fill = document.getElementById("exp-fill");
  if (fill) fill.style.width = pct + "%";

  const expText = document.getElementById("exp-text");
  if (expText) expText.textContent = "EXP " + playerAccount.exp + "/" + need;

  const nameInput = document.getElementById("player-name-input");
  if (nameInput && document.activeElement !== nameInput) nameInput.value = playerAccount.name;

  const avatar = document.getElementById("avatar-img");
  if (avatar) {
    avatar.innerHTML = "";
    if (playerAccount.avatar) {
      const img = document.createElement("img");
      img.src = playerAccount.avatar;
      img.alt = "Foto profil";
      avatar.appendChild(img);
    } else {
      avatar.textContent = "👤";
    }
  }


  ["home-coin-display", "shop-coin-display", "arena-coin-display", "daftar-coin-display"].forEach(function (id) {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = "";
    box.appendChild(createCoinLabel(playerAccount.coins)); // emblems.js
  });
}

/* ---------- Profil: ganti nama & foto dari galeri ---------- */

function cleanPlayerName(text) {
  const name = String(text || "").trim().slice(0, 16);
  return name || DEFAULT_PLAYER_NAME;
}

(function setupProfileControls() {
  const nameInput = document.getElementById("player-name-input");
  const avatarBtn = document.getElementById("avatar-btn");
  const fileInput = document.getElementById("avatar-file");
  if (!nameInput || !avatarBtn || !fileInput) return;

  nameInput.addEventListener("change", function () {
    playerAccount.name = cleanPlayerName(nameInput.value);
    nameInput.value = playerAccount.name;
    if (typeof saveGame === "function") saveGame(); // storage.js
  });
  nameInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") nameInput.blur();
  });

  avatarBtn.addEventListener("click", function () {
    fileInput.click();
  });

  fileInput.addEventListener("change", function () {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        // Dipotong persegi dari tengah, dikecilkan jadi 128x128
        const size = 128;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const side = Math.min(img.width, img.height);
        canvas.getContext("2d").drawImage(
          img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size
        );
        try {
          playerAccount.avatar = canvas.toDataURL("image/jpeg", 0.8);
        } catch (err) {
          return;
        }
        if (typeof saveGame === "function") saveGame(); // storage.js
        updateAccountBar();
      };
      img.src = reader.result;
      fileInput.value = ""; // supaya foto yang sama bisa dipilih lagi
    };
    reader.readAsDataURL(file);
  });
})();