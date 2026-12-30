/* ACCURANT - sw.js
   Service worker supaya game bisa dipasang ke layar utama dan tetap jalan offline.
   - Saat dipasang, semua file inti langsung disimpan (precache), jadi offline
     sudah jalan sejak kunjungan pertama, bukan hanya file yang pernah dibuka.
   - Strategi: ambil dari internet dulu (update langsung terlihat), kalau gagal
     pakai salinan di cache.
   - NAIKKAN CACHE_VERSION setiap rilis supaya cache lama dibersihkan.
   - Nama cache "accurant-stage-...": Accurant Arena ada di alamat github.io yang
     sama, jadi masing-masing hanya membersihkan cache miliknya sendiri. */
const CACHE_VERSION = "2.8.0-arunika.384.15";
const CACHE_PREFIX = "accurant-stage-";
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const CORE_FILES = [
  "./",
  "index.html",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "assets/lobby-poster.jpg",
  "assets/bg/beranda.jpg",
  "assets/bg/arena-menu.jpg",
  "assets/bg/toko.jpg",
  "assets/bg/toko-artefak.jpg",
  "assets/bg/alkemis.jpg",
  "assets/bg/alat-seduh.svg",
  "css/arena-loading.css",
  "css/baca.css",
  "css/v19.css",
  "css/v20.css",
  "css/profil.css",
  "css/v22.css",
  "css/v23.css",
  "css/v24.css",
  "assets/dunia/arena-tempur.jpg",
  "assets/dunia/pilih-tim.jpg",
  "assets/dunia/ruang-batu.jpg",
  "assets/dunia/pengaturan.jpg",
  "assets/dunia/daftar-karakter.jpg",
  "assets/dunia/baca.jpg",
  "assets/dunia/menang.jpg",
  "assets/dunia/kalah.jpg",
  "assets/museum/museum-ruang.jpg",
  "assets/museum/museum-gedung.jpg",
  "assets/v20/kamar.jpg",
  "assets/v20/kastil.jpg",
  "assets/v20/akademi.jpg",
  "assets/v20/kelas.jpg",
  "assets/v20/pelatihan.jpg",
  "assets/v20/peralatan.jpg",
  "assets/v20/pena.png",
  "assets/v20/tongkat-1.jpg",
  "assets/v20/tongkat-2.jpg",
  "assets/v20/tongkat-3.jpg",
  "assets/v20/tongkat-4.jpg",
  "assets/v20/tongkat-5.jpg",
  "assets/v20/tongkat-6.jpg",
  "assets/v20/latihan-tanya.jpg",
  "assets/v20/tut-boneka3.jpg",
  "assets/v20/tut-boneka5.jpg",
  "assets/v20/petualang.jpg",
  "assets/v20/arena-latih-1.jpg",
  "assets/v20/misi.jpg",
  "assets/v20/pergi-petualang.jpg",
  "assets/v20/pergi-tempur.jpg",
  "assets/v20/pangkat/seed.webp",
  "assets/v20/pangkat/sprout.webp",
  "assets/v20/pangkat/grove.webp",
  "assets/v20/pangkat/forest.webp",
  "assets/v20/pangkat/ridge.webp",
  "assets/v20/pangkat/summit.webp",
  "css/arena-menu.css",
  "css/arena-polish.css",
  "css/home.css",
  "css/museum.css",
  "css/shop-hub.css",
  "css/daftar.css",
  "css/style.css",
  "css/v16.css",
  "css/v17.css",
  "js/account.js",
  "js/ambience.js",
  "js/arena.js",
  "js/arenaIntro.js",
  "js/bag.js",
  "js/baca.js",
  "js/characters.js",
  "js/charactersExtra.js",
  "js/craft.js",
  "js/emblems.js",
  "js/items.js",
  "js/main.js",
  "js/museum.js",
  "js/orientation.js",
  "js/potionArt.js",
  "js/potions.js",
  "js/progression.js",
  "js/shop.js",
  "js/shopHub.js",
  "js/daftar.js",
  "js/showcase.js",
  "js/storage.js",
  "js/systemEmblems.js",
  "js/uiPatches.js",
  "js/unlocks.js",
  "js/v16.js",
  "js/v17.js",
  "js/v20.js",
  "js/profil.js",
  "js/v22.js",
  "js/v24.js",
  "js/backButton.js",
  "js/stageData.js",
  "js/realtime.js",
  "js/petualang.js",
  "js/stageMurid.js",
  "css/realtime.css",
  "css/pembuka.css",
  "css/pratinjau.css",
  "css/setelan.css",
  "js/pembuka.js",
  "js/pratinjau.js",
  "js/setelan.js",
  "js/kode.js",
  "assets/realtime/murid_akademi.webp",
  "assets/lambang.webp",
  // Potret 30 murid
  "assets/murid/angel.webp",
  "assets/murid/clefa.webp",
  "assets/murid/dinara.webp",
  "assets/murid/emanuel.webp",
  "assets/murid/eric.webp",
  "assets/murid/ficarne.webp",
  "assets/murid/garan.webp",
  "assets/murid/jeff.webp",
  "assets/murid/julian.webp",
  "assets/murid/leon.webp",
  "assets/murid/liora.webp",
  "assets/murid/lira.webp",
  "assets/murid/loid.webp",
  "assets/murid/lucaria.webp",
  "assets/murid/mala.webp",
  "assets/murid/mircea.webp",
  "assets/murid/nicolay.webp",
  "assets/murid/nowrt.webp",
  "assets/murid/peter.webp",
  "assets/murid/quinn.webp",
  "assets/murid/rey.webp",
  "assets/murid/ruben.webp",
  "assets/murid/rumia.webp",
  "assets/murid/shelly.webp",
  "assets/murid/steven.webp",
  "assets/murid/venesa.webp",
  "assets/murid/victor.webp",
  "assets/murid/vincent.webp",
  "assets/murid/vlad.webp",
  "assets/murid/zoeel.webp",
  // Arena real-time 3D
  "arena3d/index.html",
  "arena3d/main.js",
  "arena3d/murid.js",
  "arena3d/skills.js",
  "arena3d/bot.js",
  "arena3d/bidik.js",
  "arena3d/ikon_tas.webp",
  "arena3d/lib.js",
  "arena3d/nyala.js",
  "arena3d/hero.js",
  "arena3d/eric.js",
  "arena3d/ericfx.js",
  "arena3d/indikator.js",
  "arena3d/tembak.js",
  "arena3d/sihir.webp",
  "arena3d/eric.glb",
  "arena3d/petualang/bentang.js",
  "arena3d/petualang/padat.js",
  "arena3d/petualang/grafis.js",
  "arena3d/petualang/layar.js",
  "arena3d/petualang/menuGrafis.js",
  "arena3d/petualang/utara.js",
  "arena3d/petualang/kota.js",
  "arena3d/petualang/lanskap.js",
  "arena3d/petualang/tanah.js",
  "arena3d/petualang/ruas.js",
  "arena3d/petualang/bata.js",
  "arena3d/petualang/kanopi.js",
  "arena3d/petualang/panorama.js",
  "arena3d/petualang/data/panorama.js",
  "arena3d/petualang/medan.js",
  "arena3d/petualang/jembatan.js",
  "arena3d/petualang/pancuran.js",
  "arena3d/petualang/kerajaan.js",
  "arena3d/petualang/matahari.js",
  "arena3d/petualang/kompas.js",

  "arena3d/world.js",
  "arena3d/latih.js",
  "arena3d/tutor.js",
  "arena3d/benteng.js",
  "arena3d/petualang/petualang.js",
  "arena3d/petualang/dunia.js",
  "arena3d/petualang/arunika.js",
  "arena3d/petualang/balai.js",
  "arena3d/petualang/unggun.js",
  "arena3d/petualang/peta.js",
  "arena3d/petualang/monster.js",
  "arena3d/petualang/model.js",
  "arena3d/petualang/progres.js",
  "arena3d/petualang/ui.js",
  "arena3d/petualang/pengaturan.js",
  "arena3d/petualang/ruang.js",
  "arena3d/petualang/tingkat.js",
  "arena3d/petualang/cek.js",
  "arena3d/petualang/data/dunia.js",
  "arena3d/petualang/data/monster.js",
  "arena3d/petualang/data/item.js",
  "arena3d/petualang/data/misi.js",
  "arena3d/petualang/data/dialog.js",
  "arena3d/three.module.js",
  "arena3d/three.core.js",
  "arena3d/ruang_pelatihan.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (c) {
      // Satu per satu: kalau satu file gagal, sisanya tetap tersimpan.
      return Promise.all(CORE_FILES.map(function (url) {
        return c.add(url).catch(function () { /* abaikan */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  // Video & musik diminta per potongan (Range) dan tidak bisa disimpan di sini.
  if (/\.(mp4|mp3)(\?|$)/i.test(event.request.url)) return;
  event.respondWith(
    fetch(event.request).then(function (res) {
      // Hanya simpan jawaban yang berhasil (jangan simpan halaman error 404/500).
      if (res && res.ok && res.type === "basic") {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put(event.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
        return hit || (event.request.mode === "navigate" ? caches.match("index.html") : undefined);
      });
    })
  );
});

