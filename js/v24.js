/* ============================================
   ACCURANT - V24.JS
   Halaman Pergi: tombol persegi panjang di tengah layar, bertumpuk ke bawah
   (Berpetualang, Bertempur, lalu tujuan yang masih terkunci). Mula-mula hanya
   Berpetualang yang terlihat utuh; tombol berikutnya muncul saat digulir.
   Menggantikan kartu besar dua kolom di v22.js. Daftar tujuannya tetap
   V22_PERGI (v22.js), jadi menambah tujuan cukup di sana.
   Dimuat setelah v20.js dan v22.js.
   ============================================ */

const V24_PERGI_ICON = { Berpetualang: "ic-go", Bertempur: "ic-swords" };

function v24MenuBtn(d, i) {
  const b = v20El("button", "v24-btn" + (d.locked ? " locked" : ""));
  b.type = "button";
  b.style.setProperty("--i", String(i));
  if (!d.locked && d.rgb) b.style.setProperty("--bc", d.rgb);

  if (!d.locked && d.img) {
    const art = v20El("span", "v24-btn-art");
    art.style.backgroundImage = "url('" + d.img + "')";
    b.appendChild(art);
  }
  const ic = v20El("span", "v24-btn-ic");
  ic.innerHTML = '<svg class="ic"><use href="#' + (d.locked ? "ic-lock" : (V24_PERGI_ICON[d.label] || "ic-go")) + '"/></svg>';
  b.appendChild(ic);
  const txt = v20El("span", "v24-btn-txt");
  txt.appendChild(v20El("span", "v24-btn-label", d.locked ? "Terkunci" : d.label));
  txt.appendChild(v20El("span", "v24-btn-sub", d.sub));
  b.appendChild(txt);
  b.appendChild(v20El("span", "v24-btn-chev", d.locked ? "" : "›"));

  if (d.locked) {
    b.addEventListener("click", function () {
      b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
      v20Toast("Tujuan ini belum dibuka. Tunggu update berikutnya.");
    });
  } else {
    b.addEventListener("click", d.go);
  }
  return b;
}

renderPergi = function (screen) { // v22.js
  screen.innerHTML = "";
  screen.appendChild(v20Scene("assets/v20/kastil.jpg", 2520 / 1069, "pg-scene"));
  screen.appendChild(v20El("div", "v20-vignette pg-dim"));
  v22TopBar(screen, "Beranda", goToHomeScreen);

  const wrap = v20El("div", "v24-pergi");
  const head = v20El("div", "pg-head");
  head.appendChild(v20El("div", "pg-kicker", "Gerbang Kota"));
  head.appendChild(v20El("h2", "pg-title", "Pergi"));
  wrap.appendChild(head);

  const menu = v20El("nav", "v24-menu");
  V22_PERGI.forEach(function (d, i) { menu.appendChild(v24MenuBtn(d, i)); });
  wrap.appendChild(menu);

  // Mula-mula hanya tombol paling atas yang terlihat utuh; gulir ke bawah untuk tombol berikutnya.
  const hint = v20El("div", "v24-hint", "Gulir ke bawah ⌄");
  wrap.appendChild(hint);
  menu.addEventListener("scroll", function () {
    const end = menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 6;
    menu.classList.toggle("at-end", end);
    hint.classList.toggle("gone", end);
  }, { passive: true });
  screen.appendChild(wrap);
};
