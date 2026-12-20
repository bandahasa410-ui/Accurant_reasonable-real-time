/* ============================================
   ACCURANT - BAG.JS
   Gambar & kartu item (ramuan pixel art, artefak) untuk Toko, Racikan,
   dan Ensiklopedia. Tas pertarungan model giliran sudah dihapus
   (Accurant Stage memakai pertarungan real-time 3D).
   ============================================ */

const SPELL_ICONS = {
  spell_execute: "🗡️",
  spell_barrier: "🛡️",
  spell_revive: "✨",
  spell_storm_stun: "❄️"
};


/* ============================================
   GAMBAR & KARTU ITEM
   ============================================ */

function createPotionImg(kind, form, extraClass) {
  const img = document.createElement("img");
  img.className = "potion-img" + (extraClass ? " " + extraClass : "");
  img.src = POTION_ART[kind][form];
  img.alt = POTION_KINDS[kind].name;
  img.draggable = false;
  return img;
}

/** Gambar untuk satu item: botol untuk ramuan, emoji untuk artefak. */
function createItemArt(item, extraClass) {
  if (item.isPotion) return createPotionImg(item.kind, item.form, extraClass);
  const span = document.createElement("span");
  span.className = "bag-emoji" + (extraClass ? " " + extraClass : "");
  span.textContent = SPELL_ICONS[item.id] || "🏺";
  return span;
}

/**
 * Kartu kecil: gambar + jumlah + nama. Dipakai di layar racikan & tas Toko.
 * opts: { selected, disabled, onClick }
 */
function createItemTile(item, count, opts) {
  const o = opts || {};
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "bag-tile";
  if (o.selected) tile.classList.add("selected");
  if (o.disabled) tile.classList.add("disabled");
  tile.dataset.itemId = item.id;

  const art = document.createElement("span");
  art.className = "bag-tile-img";
  art.appendChild(createItemArt(item));
  tile.appendChild(art);

  if (item.isPotion && item.form === "splash") {
    const tag = document.createElement("span");
    tag.className = "bag-tag";
    tag.textContent = "💥" + item.range;
    tile.appendChild(tag);
  }

  const cnt = document.createElement("span");
  cnt.className = "bag-count";
  cnt.textContent = "×" + count;
  tile.appendChild(cnt);

  const name = document.createElement("span");
  name.className = "bag-name";
  name.textContent = item.shortName || item.name;
  tile.appendChild(name);

  if (o.onClick && !o.disabled) {
    tile.addEventListener("click", function () { o.onClick(item); });
  }
  return tile;
}


/* ============================================
   ISI TAS
   ============================================ */

/** Item lama (ramuan versi sebelum racikan) di tas diganti padanan barunya. */
function normalizePlayerInventory() {
  const hasLegacy = Object.keys(playerInventory).some(function (id) { return !!LEGACY_POTION_MAP[id]; });
  if (hasLegacy) playerInventory = migrateLegacyInventory(playerInventory);
}
