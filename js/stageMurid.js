/* ============================================
   ACCURANT STAGE - STAGEMURID.JS
   Menyamakan kartu karakter (CHARACTER_DATABASE: nama, gambar, harga) dengan
   data real-time 30 murid (arena3d/murid.js: HP, MP, regen, 4 skill).
   Dimuat tepat setelah charactersExtra.js, jadi Daftar Karakter, Toko,
   Koleksi, Ensiklopedia, dan Kuis semuanya menampilkan angka real-time.
   Harga: 700-800 koin, makin besar HP + MP makin mahal (MURID_HARGA_...).
   Potret kartu: assets/murid/<id>.webp (render model 3D). Punya gambar sendiri
   untuk satu murid? Cukup ganti file itu (latar transparan, 300 x 400).
   Skill model giliran lama di characters.js / charactersExtra.js tidak
   dipakai dan tidak ditampilkan lagi.
   ============================================ */

const MURID_HARGA_MIN = 700, MURID_HARGA_MAX = 800;

(function syncStageMurid() {
  const list = window.ACCURANT_MURID || [];
  const kuat = function (m) { return m.hp + m.mp; };
  const semua = list.map(kuat), lo = Math.min.apply(null, semua), hi = Math.max.apply(null, semua);
  list.forEach(function (m) {
    const c = CHARACTER_DATABASE.find(function (x) { return x.id === "char_" + m.id; });
    if (!c) return;
    c.maxHP = m.hp;
    c.maxMana = m.mp;
    c.regen = m.regen;
    c.warna = m.warna;
    c.potret = "assets/murid/" + m.id + ".webp";
    c.price = MURID_HARGA_MIN + Math.round((kuat(m) - lo) / Math.max(1, hi - lo) * (MURID_HARGA_MAX - MURID_HARGA_MIN) / 10) * 10; // kelipatan 10
    c.role = m.sihir;
    c.peran = m.peran;
    c.energy = "mana";
    c.skills = m.skill.map(function (s, i) {
      return {
        id: m.id + "_rt" + (i + 1),
        name: s.nama,
        manaCost: s.mp,
        cd: s.cd,
        jarak: s.jarak,
        target: "",
        description: s.ket + " · cooldown " + s.cd + " dtk" + (s.jarak ? " · jarak " + s.jarak : "")
      };
    });
  });
})();

/** Keterangan singkat skill real-time: "38 MP · 7 dtk". */
function stageSkillMeta(skill) {
  return skill.manaCost + " MP" + (skill.cd ? " · " + skill.cd + " dtk" : "");
}
