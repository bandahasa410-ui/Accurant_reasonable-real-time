/* ============================================================
   ACCURANT - ARSIP KARAKTER YANG DIKELUARKAN (12 Des 2026)
   File ini TIDAK dimuat oleh game (tidak ada di index.html).
   Isinya data asli semua karakter yang tidak termasuk daftar murid Akademi dari Alex.

   Cara mengembalikan satu karakter:
   - Karakter bentuk C("...") : salin bloknya ke js/charactersExtra.js,
     sebelum baris finalizeSkillCosts(); (dan tambahkan harganya di PRICE kalau mau).
   - Zaenal (bentuk objek { ... }) : salin ke array CHARACTER_DATABASE di js/characters.js.
   Mekanik khusus mereka (Afsoul, tanda kematian, kuncian, tiruan Clay, Confer,
   Mutation, dll) masih ada di js/mechanics.js, jadi langsung jalan lagi.
   ============================================================ */

/* ---------- Dikeluarkan ---------- */

/* Zaenal (Pernafasan Ular), dulu di characters.js, kedudukan Junior */
const ARSIP_ZAENAL = {
    id: "char_zaenal",
    name: "Zaenal",
    role: "Pernafasan Ular",
    icon: "🐍",
    elite: true,
    price: 1600,
    maxHP: 900,
    maxMana: 400,
    attack: 145,
    defense: 70,
    speed: 28,
    image: EMBLEM_IMG.sword,
    skills: [
      { id: "zaenal_s1", name: "Lilitan Piton", type: "single_attack", target: "single_enemy", manaCost: 55, power: 0.90, description: "Lilitan piton meremukkan satu musuh." },
      { id: "zaenal_s2", name: "Bisa", type: "single_attack", target: "single_enemy", manaCost: 60, power: 0.7, effect: { type: "dot", stat: "poison", percent: 0.17, turns: 3 }, description: "Gigitan berbisa, racun bekerja selama 3 giliran." },
      { id: "zaenal_s3", name: "Serbuan Ular", type: "area_attack", target: "all_enemies", manaCost: 110, power: 0.9, description: "Kawanan ular menyerbu seluruh musuh." },
      { id: "zaenal_s4", name: "Anaconda Perusuh", type: "area_attack", target: "all_enemies", manaCost: 140, power: 1.1, description: "Anaconda mengamuk ke seluruh musuh." },
      { id: "zaenal_s5", name: "Sengatan King Cobra", type: "single_attack", target: "single_enemy", manaCost: 100, power: 0.4, effect: { type: "dot", stat: "poison", percent: 2.0, turns: 1 }, description: "Sengatan kecil, tapi racun besar meledak di giliran berikutnya." },
      { id: "zaenal_s6", name: "Lahapan Titanoboa", type: "single_attack", target: "single_enemy", manaCost: 240, power: 0, execute: { belowHP: 310 }, description: "Dilahap Titanoboa. Musuh dengan HP di bawah 310 langsung kalah. Kalau syarat tidak terpenuhi, skill hangus." }
    ]
  };

C("oleander", "Oleander", "Pernafasan Binatang", "Breathing", "Junior", "🐗", { hp: 900, atk: 150, def: 65 }, [
  ["Raungan Binatang Buas", "AA", 200, "Raungan mengguncang seluruh musuh."],
  ["Jepitan Taring", "A1", 600, "Taring menjepit satu musuh."],
  ["Sundulan Babi Hutan", "A1", 800, "Sundulan babi hutan ke satu musuh."],
  ["Tebasan Cincang", "A1", 900, "Cincangan 150 x 6 ke satu musuh.", { hits: 6 }],
  ["Kurban T-Rex", "HA", 500, "Memakan korban T-Rex, memulihkan HP seluruh tim."],
  ["Terkaman Kejut", "X1", 2000, "Terkaman maut ke satu musuh."]
]);

C("eugeo", "Eugeo", "Sihir Pedang", "Magic", "Junior", "⚔️", { hp: 850, mana: 450, atk: 155 }, [
  ["Pengumpulan Pedang", "BS", 0, "Mengumpulkan pedang, damage naik 30% selama 3 giliran.", { buf: ["attack", 0.3, 3] }],
  ["Putaran Badai Pedang", "AA", 300, "Badai pedang ke seluruh musuh."],
  ["Sinar Pedang Suci", "HA", 300, "Sinar suci memulihkan Eugeo dan sekutu tepat di sebelahnya.", { near: true }],
  ["Hujan Pedang", "AA", 500, "Hujan pedang ke seluruh musuh."],
  ["Hantaman Giant Sword", "A1", 800, "Pedang raksasa menghantam satu musuh."],
  ["Pedang Penghakiman", "X1", 2000, "Pedang penghakiman ke satu musuh."]
]);

C("alexandru", "Alexandru", "Pernafasan Uap", "Breathing", "Junior", "💨", { hp: 850, atk: 150 }, [
  ["Hembusan Asap", "BS", 0, "Mengumpulkan gas, damage naik 25% selama 3 giliran. Menambah dkg +300 [SEMENTARA: angka dkg buff belum ada di kartu].", { buf: ["attack", 0.25, 3], dkg: 300 }],
  ["Tebasan Asap Vertikal", "A1", 500, "Tebasan asap ke satu musuh. Menambah dkg +500.", { dkg: 500 }],
  ["Asap-Asap Penyerang", "A1", 400, "Asap menyerang satu musuh. Menambah dkg +400.", { dkg: 400 }],
  ["Asap Penyayat", "AA", 700, "Asap menyayat seluruh musuh. Menambah dkg +700.", { dkg: 700 }],
  ["Kebakaran Hutan", "BS", 0, "Gas berlimpah, damage naik 60% selama 3 giliran. Menambah dkg +600 [SEMENTARA: angka dkg buff belum ada di kartu].", { buf: ["attack", 0.6, 3], dkg: 600 }],
  ["Boom!", "AA", 1800, "Peledakan: seluruh musuh kena damage sebesar 50% dari dkg yang terkumpul, lalu dkg kembali ke 0.", { sp: "boom" }]
]);

C("vloryn", "Vloryn", "Pernafasan Jiwa", "Breathing", "Junior", "👻", { hp: 850, atk: 150 }, [
  ["Hembusan Jiwa Vloryn", "H1", 500, "Memulihkan HP satu sekutu."],
  ["Tebasan Jiwa yang Kejam", "A1", 700, "Tebasan jiwa ke satu musuh."],
  ["Kebaikan Jiwa Malaikat", "HA", 600, "Memulihkan HP seluruh tim."],
  ["Menyetarakan HP", "HA", 0, "HP seluruh sekutu disetarakan dengan HP Vloryn saat itu (tidak melebihi max HP masing-masing).", { sp: "hpequal" }],
  ["Pertukaran Jiwa", "H1", 0, "Vloryn menukar jiwanya dengan satu sekutu: HP keduanya bertukar.", { sp: "soulswap" }],
  ["Pembangkit Jiwa", "RV1", 1000, "Menghidupkan 1 sekutu yang kalah dengan HP besar. Giliran lalu berganti seperti biasa.", { sp: "revive" }]
]);

C("raser", "Raser", "Pernafasan Darah", "Breathing", "Junior", "🩸", { hp: 850, atk: 150 }, [
  ["Tebasan Darah", "A1", 400, "Tebasan darah ke satu musuh."],
  ["Cekraman Darah", "A1", 700, "Cengkeraman darah ke satu musuh."],
  ["Rantai Darah Pengerat", "A1", 700, "Rantai darah, musuh tidak bisa bermain 1x.", { stun: 1 }],
  ["Cabikan Darah Penghancur", "AA", 600, "Cabikan darah ke seluruh musuh."],
  ["Donor Darah", "H1", 500, "Mendonorkan darah, memulihkan satu sekutu."],
  ["Ledakan Pembuluh Darah", "XA", 1500, "Pembuluh darah meledak, seluruh musuh dicek."]
]);

C("gloo", "Gloo", "Pernafasan Slime", "Breathing", "Junior", "🟢", { hp: 870, atk: 148 }, [
  ["Slime Menjalar", "AA", 300, "Slime menjalar ke seluruh musuh."],
  ["Pantulan Slime", "SHS", 700, "Tubuh slime memantul: perisai 2 giliran, dan damage yang diterima Gloo dipantulkan ke SEMUA tim penyerang, dibagi rata.", { reflect: [1.0, 2, "spread"] }],
  ["Penjara Slime", "S1", 0, "Satu musuh terperangkap slime 3 giliran.", { stun: 3 }],
  ["Tebasan Slime Berpantul", "AA", 500, "Tebasan slime berpantul ke seluruh musuh."],
  ["Pecahan Slime", "BS", 0, "Gloo memecah diri, damage 2x untuk 1 serangan.", { buf: ["attack", 1.0, 1] }],
  ["Pengendalian Slime", "A1", 300, "Mengendalikan slime, musuh terkunci 3 giliran.", { stun: 3 }]
]);

C("lylia", "Lylia", "Pernafasan Cinta", "Breathing", "Senior", "💗", { hp: 830, atk: 148 }, [
  ["Acara Manten", "HA", 250, "Acara manten, seluruh tim pulih."] /* MENUNGGU: bonus pengantin */,
  ["Di-Putusin Pacar", "BS", 0, "Lylia marah, damage naik 40% selama 2 giliran.", { buf: ["attack", 0.4, 2] }],
  ["Tampil Penuh Pesona", "SA", 0, "Musuh terpesona, tidak bisa bermain 2 giliran.", { stun: 2 }],
  ["Daring", "H1", 1000, "Memulihkan satu sekutu (kartu: tidak untuk Lylia sendiri)."],
  ["Cinta Palsu", "A1", 500, "Cinta palsu, musuh sedih (damage -30%) 3 giliran.", { deb: ["attack", 0.3, 3] }],
  ["Kiss [Buff]", "B1", 0, "Satu sekutu damage 2x selama 2 giliran.", { buf: ["attack", 1.0, 2] }]
]);

C("clay", "Clay", "Imitation Confer", "Confer", "Master", "🎭", { hp: 850, mana: 460, atk: 150 }, [
  ["Serangan Basic", "A1", 300, "Serangan dasar."],
  ["Meniru Damage Musuh yang Diterima", "SHS", 700, "Clay meniru damage terakhir yang ia terima menjadi perisai sebesar itu (minimal perisai dasar) selama 2 giliran.", { sp: "mimicshield" }],
  ["Meniru Skill Musuh Setelahnya", "BS", 0, "Clay bersiap: skill berikutnya yang dipakai musuh langsung ditiru dan dipakai balik oleh Clay (gratis).", { sp: "mimicnext" }],
  ["Meniru Skill Musuh Sebelumnya", "A1", 500, "Clay meniru skill terakhir yang dipakai musuh, memakai kekuatan Clay sendiri. Kalau musuh belum memakai skill, jadi serangan biasa.", { sp: "mimicprev" }],
  ["Penggandaan Damage yang Diterima", "A1", 0, "Melipatgandakan 2x damage terakhir yang diterima Clay, lalu dihantamkan ke satu musuh.", { sp: "doubleback" }],
  ["Peniruan Plek Skill Musuh", "D1", 0, "Meniru SEMUA skill satu musuh selama 4 kesempatan: Clay punya 12 skill (6 miliknya + 6 tiruan).", { sp: "mimicall" }]
]);

C("marcel", "Marcel", "Camera Artifact", "Artifact", "Master", "📷", { hp: 840, mana: 460, atk: 150 }, [
  ["Satu Dua...", "A1", 500, "Jepretan ke satu musuh."],
  ["Selfie Bro", "B1", 0, "Satu sekutu damage naik 50% selama 2 giliran.", { buf: ["attack", 0.5, 2] }],
  ["Kubikin Stiker Muka Lu", "A1", 600, "Stiker wajah ke satu musuh."],
  ["Zoom Out", "BA", 0, "Seluruh tim damage naik 30% selama 2 giliran.", { buf: ["attack", 0.3, 2] }],
  ["Zoom In", "BA", 0, "Seluruh tim damage 2x untuk 1 serangan.", { buf: ["attack", 1.0, 1] }],
  ["Zona Area Screenshot", "SA", 0, "Zona screenshot, seluruh musuh stun 2 giliran. Hanya bisa dipakai 1x per pertarungan.", { stun: 2, once: true }]
]);

C("danzo", "Danzo", "Obsidian Mutation", "Mutation", "Aberation", "🖤", { hp: 860, atk: 152 }, [
  ["Tebasan Obsidian Hitam", "A1", 400, "Tebasan obsidian hitam."],
  ["Tebasan Obsidian Tajam", "A1", 600, "Tebasan obsidian tajam (500 + 100)."],
  ["Penajaman Obsidian Tahap Pertama", "BS", 0, "Damage naik 30% selama 3 giliran.", { buf: ["attack", 0.3, 3] }],
  ["Penajaman Obsidian Tahap Kedua", "BS", 0, "Damage naik 60% selama 3 giliran.", { buf: ["attack", 0.6, 3] }],
  ["Denruman Lahar", "A1", 600, "Lahar menerjang, musuh tidak bisa bermain 1x.", { stun: 1 }],
  ["Pasukan Alien", "AA", 200, "Pasukan alien menyerang seluruh musuh terus-menerus selama Danzo masih hidup.", { poison: [0.33, 8], whileAlive: true }]
]);

C("milhyea", "Milhyea", "Pembidik Artifact", "Artifact", "Aberation", "🎯", { hp: 840, mana: 460, atk: 152 }, [
  ["Bidikan Tepat", "A1", 400, "Bidikan tepat ke satu musuh, menembus pertahanan.", { ignoreDef: true }],
  ["Penguncian Target", "DA", 0, "Mengunci seluruh target: pertahanan musuh turun 40% dan mereka TERKUNCI selama 3 giliran.", { deb: ["defense", 0.4, 3], lockOn: 3 }],
  ["Accuration Bullet", "A1", 700, "Peluru akurat ke satu musuh, menembus pertahanan.", { ignoreDef: true }],
  ["Golden Bullet", "A1", 500, "Peluru emas menembus pertahanan, musuh tidak bisa bermain 1x.", { stun: 1, ignoreDef: true }],
  ["Headshot", "X1", 1900, "Tembakan kepala."],
  ["Deadly Eye", "A1", 1300, "Mata maut menembus pertahanan. Hanya bisa dipakai ke musuh yang sudah TERKUNCI (skill 2).", { ignoreDef: true, needsLock: true }]
], { note: "Semua serangan Milhyea menembus pertahanan (anti-defense)." });

C("zelonc", "Zelonc", "Elektro Confer", "Confer", "Vanguard", "🔌", { hp: 850, mana: 460, atk: 150, spd: 40 }, [
  ["Cidori", "A1", 500, "Cidori menusuk satu musuh."],
  ["Electric Ball", "AA", 400, "Bola listrik ke seluruh musuh."],
  ["Mati Lampu", "SA", 0, "Mati lampu, seluruh musuh tidak bisa bermain 2 giliran.", { stun: 2 }],
  ["Mencolek Mata Musuh", "A1", 700, "Mencolek mata, musuh tidak bisa bermain 1x.", { stun: 1 }],
  ["Gempa Listrik", "AA", 900, "Gempa listrik ke seluruh musuh."],
  ["Zelonc Disambar Petir", "BS", 0, "Damage 2x untuk 1 serangan.", { buf: ["attack", 1.0, 1] }]
]);

C("simon", "Simon Reinbert", "Pernafasan Bulan", "Breathing", "Vanguard", "🌙", { hp: 860, atk: 152 }, [
  ["Tebasan Bulan Sabit", "AA", 400, "Bulan sabit menjangkau 3 musuh.", { n: 3 }],
  ["Kilauan Pedang Cahaya Bulan Purnama", "SA", 0, "Seluruh musuh tidak bisa bermain 1x.", { stun: 1 }],
  ["Putaran Bulan Alat Penggal Tajam", "A1", 1000, "Alat penggal bulan ke satu musuh."],
  ["Bulan Ramadhan Penuh Berkah", "HA", 500, "Berkah bulan memulihkan seluruh tim."],
  ["Putaran Bulan Malapetaka", "AA", 900, "Bulan malapetaka ke seluruh musuh."],
  ["Kekejaman Masa Bulan Terakhir", "AA", 1100, "Bulan terakhir ke seluruh musuh."]
]);

C("annerose", "Annerose", "Sihir Kutukan", "Magic", "Sentinel", "☠️", { hp: 850, mana: 470, atk: 150 }, [
  ["Mengutuk Gerakan", "S1", 0, "Membatalkan gerakan satu musuh, tidak bisa bermain 1x.", { stun: 1 }],
  ["Santet", "A1", 400, "Santet ke satu musuh."],
  ["Devil Conjurer", "A1", 500, "Kutukan setan, racun berjalan 3 giliran.", { poison: [0.5, 3] }],
  ["Mendekatkan Kematian", "A1", 500, "Curse of Death mendekat: satu musuh kena damage dan tanda kematian. Tiap tanda menaikkan batas eksekusi Curse of Death (skill 6) ke musuh itu +25% (maks 4 tanda).", { deathMark: true }],
  ["Pengutukan Jiwa", "S1", 0, "Satu musuh tidak bisa bergerak 4 giliran.", { stun: 4 }],
  ["Curse of Death", "X1", 2000, "Target mati seketika saat HP rendah. Batasnya naik +25% per tanda kematian (skill 4).", { markExec: true }]
]);

C("loki", "Loki Maurer", "Sihir Skala", "Magic", "Sentinel", "⚖️", { hp: 850, mana: 480, atk: 150 }, [
  ["Penekanan Mana Musuh", "SA", 0, "Menekan mana: seluruh musuh pengguna SIHIR tidak bisa bermain 2 giliran.", { stun: 2, onlyMagic: true }],
  ["Tekanan Gravitasi", "SA", 0, "Seluruh musuh tidak bisa bergerak 2 giliran.", { stun: 2 }],
  ["Gravitasi Jatuh", "A1", 800, "Gravitasi jatuh menimpa satu musuh."],
  ["Kelipatan Pertahanan", "BA", 0, "Penguatan fisik: HP (sisa dan max) seluruh tim jadi 2x lipat selama 3 giliran. Setelah habis, sisa HP dibagi 2 lagi.", { sp: "hpx2", turns: 3 }],
  ["Sihir Misterius", "B1", 0, "Seluruh ability (ATK, DEF, SPD) satu sekutu jadi 2x selama 2 giliran, tapi Loki tidak bisa bermain 2 giliran.", { bufs: [["attack", 1.0, 2], ["defense", 1.0, 2], ["speed", 1.0, 2]], selfStun: 2 }],
  ["Penghakiman Tidak Adil", "DA", 0, "Seluruh ability musuh jadi 0,5x dan seluruh ability timmu jadi 1,5x selama 3 giliran.", { debs: [["attack", 0.5, 3], ["defense", 0.5, 3], ["speed", 0.5, 3]], teamBufs: [["attack", 0.5, 3], ["defense", 0.5, 3], ["speed", 0.5, 3]] }]
]);

C("kaiser", "Kaiser", "Ice Confer", "Confer", "Sentinel", "🧊", { hp: 950, mana: 480, atk: 148, def: 80 }, [
  ["Pembekuan Ruang Serangan", "SHS", 0, "Membekukan ruang di sekitar Kaiser: serangan apa pun hancur, kebal 1 giliran.", { sh: "absolute", turns: 1 }],
  ["Kristal Menjalar", "A1", 700, "Kristal es menghantam satu musuh lalu menjalar ke musuh di sebelahnya.", { also: 1 }],
  ["Pembekuan Udara", "AA", 1100, "Pembekuan udara ke seluruh musuh."],
  ["Tembok Kutub", "SHA", 4000, "Perisai 4000 untuk seluruh tim sampai hancur.", { sh: "amount" }],
  ["Pembekuan Ruang Waktu", "SA", 0, "Time Frozen: giliran musuh dicuri 3 kali (timmu jalan terus). Bukan stun: musuh tetap bisa kena damage, racun/bakar tetap jalan.", { sp: "timelock", lock: 3 }],
  ["Pembentangan Kerajaan Iceland", "AA", 1000, "Kerajaan es terbentang ke seluruh musuh: damage, lalu SEMUA stat musuh (ATK, DEF, SPD) turun sebesar 50% dari energi yang dipakai skill ini, selama 3 giliran.", { nerf: { stats: ["attack", "defense", "speed"], ratio: 0.5, turns: 3 } }]
]);

C("neobert", "Neobert", "Lightning Darkness Mutation", "Mutation", "Devil", "🌩️", { hp: 860, atk: 152 }, [
  ["Scary Haze", "A1", 200, "Kabut menakutkan ke satu musuh (damage kecil). Afsoul +1.", { afsoul: 1 }],
  ["Petir Penghancur", "A1", 500, "Petir penghancur ke satu musuh. Afsoul +1.", { afsoul: 1 }],
  ["Sambaran Lima Sisi", "A1", 1000, "Sambaran petir lima sisi ke satu musuh. Afsoul +1.", { afsoul: 1 }],
  ["Ketakutan Rakyat", "DA", 0, "Ketakutan menyebar, damage seluruh musuh turun 40% selama 3 giliran.", { deb: ["attack", 0.4, 3] }],
  ["Ledakan Petir Hitam", "AA", 500, "Petir hitam meledak di seluruh musuh. Afsoul +4 (hanya +1 kalau musuh tinggal 1).", { afsoul: 4, afsoulSolo: 1 }],
  ["NIGHTMARE", "SA", 0, "Seluruh musuh Blind sebanyak stack Afsoul dan giliran musuh dicuri sebanyak itu juga. Lalu Afsoul kembali ke 0. Biaya 60% max Energy.", { sp: "nightmare", pct: 0.6 }]
]);

C("qmark", "?", "Weather Report Confer", "Confer", "Devil", "🌦️", { hp: 850, mana: 460, atk: 150, spd: 40 }, [
  ["Cuaca Dingin", "AA", 100, "Udara dingin melukai seluruh musuh dan membekukan mereka 1 kesempatan (tidak bisa bermain).", { stun: 1 }],
  ["Cuaca Cerah", "HA", 400, "Matahari cerah memulihkan HP seluruh tim."],
  ["Cuaca Panas Menyengat", "AA", 500, "Panas menyengat melukai seluruh musuh."],
  ["Cuaca Hujan Petir", "AA", 400, "Petir menyambar NETRAL: semua karakter di arena terkena, kawan maupun lawan (kecuali ? sendiri).", { neutral: true }], /* TEBAKAN: arti "netral" */
  ["Cuaca Badai Gelap", "AA", 700, "Badai gelap menghantam seluruh musuh."],
  ["Cuaca Berantakan", "AA", 1000, "Cuaca kacau balau menghantam seluruh musuh."]
]);

/* ---------- Data asli sebelum diganti nama (12 Des 2026) ----------
   Sam -> Lira (Sihir Api), Kanae -> Liora (Sihir Anggrek), Napoleon -> Julian (Sihir Cermin).
   Skill-nya tetap dipakai oleh nama baru; ini salinan aslinya. */

C("sam", "Sam", "Pernafasan Api", "Breathing", "Junior", "🔥", { hp: 900, atk: 150, def: 70 }, [
  ["Tebasan Jalan Api", "A1", 250, "Tebasan api ke satu musuh."],
  ["Pembakaran", "A1", 400, "10 x 40 serangan api beruntun.", { hits: 40 }],
  ["Tebasan Roda Api", "A1", 650, "Tebasan roda api ke satu musuh."],
  ["Kobaran Api Melingkar", "AA", 400, "Kobaran api melingkar menjangkau 3 musuh.", { n: 3 }],
  ["Neraka Bulatan", "AA", 500, "Neraka api ke seluruh musuh."],
  ["Tebasan Lautan Api", "AA", 100, "Lautan api membakar seluruh musuh dan terus menyala selama Sam masih hidup.", { burn: [0.17, 6], whileAlive: true }]
]);

C("kanae", "Kanae", "Orchid Growing Confer", "Confer", "Master", "🌺", { hp: 850, mana: 460, atk: 150 }, [
  ["Tebasan Cahaya Anggrek", "A1", 400, "Tebasan cahaya anggrek."],
  ["Cahaya Anggrek Penyilauan", "AA", 400, "Cahaya anggrek menyilaukan seluruh musuh."],
  ["Tusukan Anggrek Beracun", "A1", 300, "Tusukan beracun, racun x3.", { poison: [0.33, 3] }],
  ["Anggrek Kibasan", "AA", 600, "Kibasan anggrek ke seluruh musuh."],
  ["Penyengat Aroma", "AA", 900, "Aroma menyengat ke seluruh musuh."],
  ["Anggerek Raksasa", "A1", 1200, "Anggrek raksasa menghantam satu musuh."] /* MENUNGGU: arti "-400" di kartu */
]);

C("napoleon", "Napoleon", "Sihir Cermin", "Magic", "Sovereign", "🪟", { hp: 850, mana: 470, atk: 150 }, [
  ["Serpihan Kaca", "AA", 300, "Serpihan kaca ke seluruh musuh."],
  ["Conceal", "SHS", 0, "Tidak bisa diserang selama 2 giliran.", { sh: "absolute", turns: 2 }],
  ["Pemecahan Cermin", "A1", 400, "Cermin pecah, musuh tidak bisa bermain 1x.", { stun: 1 }],
  ["Bayangan Cermin", "BS", 0, "Bayangan cermin menahan setengah damage yang mengenai Napoleon selama 2 giliran.", { dmgReduce: [0.5, 2] }],
  ["Matahari Silau Pantulan", "AA", 500, "Pantulan matahari ke seluruh musuh."],
  ["Cermin Kutukan", "BS", 0, "Selama 3 putaran, damage apa pun yang mengenai Napoleon dipantulkan penuh ke penyerangnya.", { sp: "mirror" }]
]);
