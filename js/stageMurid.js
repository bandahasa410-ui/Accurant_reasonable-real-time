/* ============================================
   ACCURANT STAGE - STAGEMURID.JS
   Menyamakan kartu karakter (CHARACTER_DATABASE: nama, gambar, harga) dengan
   data real-time 30 murid (arena3d/murid.js: HP, MP, regen, 4 skill).
   Dimuat tepat setelah charactersExtra.js, jadi Daftar Karakter, Toko,
   Koleksi, Ensiklopedia, dan Kuis semuanya menampilkan angka real-time.
   Skill model giliran lama di characters.js / charactersExtra.js tidak
   dipakai dan tidak ditampilkan lagi.
   ============================================ */

(function syncStageMurid() {
  const list = window.ACCURANT_MURID || [];
  list.forEach(function (m) {
    const c = CHARACTER_DATABASE.find(function (x) { return x.id === "char_" + m.id; });
    if (!c) return;
    c.maxHP = m.hp;
    c.maxMana = m.mp;
    c.regen = m.regen;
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
