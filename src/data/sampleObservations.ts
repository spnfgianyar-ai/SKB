import type { ClassDefaults, RaporDraft, StudentObservationInput } from '../types/rapor';

export const INSTITUTION_INFO = {
  pemerintah: 'PEMERINTAH KABUPATEN GIANYAR',
  dinas: 'DINAS PENDIDIKAN',
  satuan: 'UPTD SPNF SKB KABUPATEN GIANYAR',
  alamat: 'Jl. Ratna No. 6, Tegal Tugu, Gianyar, Bali 80515',
  jenjang: 'Kelompok Bermain (KB) · Usia 2–4 Tahun',
  kurikulum: 'Kurikulum PAUD Fase Fondasi · Standar Proses PAUD 2026',
};

export const DEFAULT_CLASS_SETTINGS: ClassDefaults = {
  kelompokUsia: 'KB (Kelompok Bermain · Usia 2–4 Tahun)',
  semesterTahunAjaran: 'Ganjil / 2026–2027',
  waliKelas: '',
  nipWaliKelas: '',
  jabatanKepalaSatuan: 'Kepala UPTD SPNF SKB Kabupaten Gianyar',
  kepalaSatuan: '',
  nipKepalaSatuan: '',
  tanggalRapor: 'Gianyar, 19 Desember 2026',
};

export const OBSERVATION_TEMPLATES = {
  agama: [
    {
      label: 'Sikap Berdoa & Salam',
      text: 'Anekdot: Sebelum makan bekal dan memulai kegiatan pagi, ananda duduk tenang, menyatukan kedua tangan di dada, dan ikut melafalkan doa serta terbiasa mengucap salam "Om Swastyastu" dan terima kasih.',
    },
    {
      label: 'Peduli Alam & Berbagi',
      text: 'Ceklis: Ananda senang menyiram tanaman di halaman SKB menggunakan gayung kecil secara perlahan dan bersedia berbagi mainan maupun bekal dengan teman bermainnya.',
    },
  ],
  jatiDiri: [
    {
      label: 'Kemandirian Harian',
      text: 'Ceklis Kemandirian: Mampu melepas dan menaruh sepatu di rak bertanda namanya sendiri, mencuci tangan dengan sabun sebelum makan, dan makan bekal dengan tertib.',
    },
    {
      label: 'Regulasi Emosi & Motorik',
      text: 'Anekdot: Saat keinginannya belum terpenuhi atau mainannya tersenggol teman, ananda mulai belajar menenangkan diri dengan bernapas pelan bersama guru. Antusias melompat dua kaki dan meronce bunga/manik.',
    },
  ],
  literasiSteam: [
    {
      label: 'Menyimak Cerita & Bertutur',
      text: 'Bertutur & Menyimak: Antusias mendengarkan buku cerita bergambar dan mampu menjawab pertanyaan sederhana mengenai tokoh serta kejadian dalam cerita menggunakan 3–5 kata runtut.',
    },
    {
      label: 'Bilangan, Sains & Seni Alam',
      text: 'Hasil Karya: Mengelompokkan benda alam (batu kali, kerang, daun) berdasarkan ukuran besar–kecil, membilang 1 sampai 5 sambil menunjuk benda, dan melukis/kolase menggunakan bahan alam.',
    },
  ],
  kokurikuler: [
    {
      label: 'Projek Kebun Pucuk & Daur Ulang',
      text: 'Projek "Kebun Pucuk & Daur Ulang Gianyar": Ananda ikut mengenal tanaman obat dan bunga di pekarangan SKB, mengumpulkan daun gugur untuk kolase alam, serta menanam bibit pada pot botol bekas.',
    },
  ],
} as const;

export function createEmptyObservation(
  id?: string,
  defaults?: Partial<ClassDefaults>
): StudentObservationInput {
  return {
    id: id ?? `murid-${Date.now()}`,
    updatedAt: new Date().toISOString(),
    namaMurid: '',
    nomorInduk: '',
    kelompokUsia: defaults?.kelompokUsia ?? DEFAULT_CLASS_SETTINGS.kelompokUsia,
    usiaPenilaian: '',
    semesterTahunAjaran:
      defaults?.semesterTahunAjaran ?? DEFAULT_CLASS_SETTINGS.semesterTahunAjaran,
    waliKelas: defaults?.waliKelas ?? DEFAULT_CLASS_SETTINGS.waliKelas,
    nipWaliKelas: defaults?.nipWaliKelas ?? DEFAULT_CLASS_SETTINGS.nipWaliKelas,
    jabatanKepalaSatuan:
      defaults?.jabatanKepalaSatuan ?? DEFAULT_CLASS_SETTINGS.jabatanKepalaSatuan,
    kepalaSatuan: defaults?.kepalaSatuan ?? DEFAULT_CLASS_SETTINGS.kepalaSatuan,
    nipKepalaSatuan:
      defaults?.nipKepalaSatuan ?? DEFAULT_CLASS_SETTINGS.nipKepalaSatuan,
    tanggalRapor: defaults?.tanggalRapor ?? DEFAULT_CLASS_SETTINGS.tanggalRapor,
    obsAgamaBudiPekerti: '',
    obsJatiDiri: '',
    obsLiterasiSteam: '',
    obsKokurikuler: '',
    catatanTambahanGuru: '',
    tanggapanOrangTua: '',
    pertumbuhan: {
      beratBadan: '',
      tinggiBadan: '',
      lingkarKepala: '',
    },
    kehadiran: {
      sakit: '',
      izin: '',
      tanpaKeterangan: '',
    },
    fotoDokumentasi: [],
  };
}

export const SAMPLE_COMPLETE_GIANYAR: StudentObservationInput = {
  id: 'sample-gek-ayu',
  updatedAt: '2026-11-28T09:00:00.000Z',
  namaMurid: 'Ni Putu Ayu Pradnya Putri (Gek Ayu)',
  nomorInduk: 'KB-2026-014',
  kelompokUsia: 'KB (Kelompok Bermain · Usia 2–4 Tahun)',
  usiaPenilaian: '3 tahun 5 bulan',
  semesterTahunAjaran: 'Ganjil / 2026–2027',
  waliKelas: 'Ni Luh Putu Sari Dewi, S.Pd.',
  nipWaliKelas: '19890412 201503 2 004',
  jabatanKepalaSatuan: 'Kepala UPTD SPNF SKB Kabupaten Gianyar',
  kepalaSatuan: 'I Wayan Sudarma, S.Pd., M.Pd.',
  nipKepalaSatuan: '19740817 200012 1 003',
  tanggalRapor: 'Gianyar, 19 Desember 2026',
  obsAgamaBudiPekerti:
    'Anekdot (14 Okt): Sebelum makan bekal bersama, Gek Ayu langsung duduk bersila, menyatukan kedua tangan di dada (cakupan tangan), dan ikut melafalkan doa makan bersama teman-teman dengan tenang. Hasil Karya & Ceklis: Saat kegiatan merawat kebun mini SKB, ia menyiram tanaman pucuk bang dengan gayung kecil secara perlahan dan mengingatkan temannya, "Jangan diinjak bunganya ya, nanti sakit." Terbiasa mengucapkan "Om Swastyastu", "terima kasih", dan berbagi potongan buah pepaya dengan teman sebangku. Masih perlu diingatkan saat terburu-buru bermain agar meletakkan kembali alat sembahyang mainan ke tempatnya.',
  obsJatiDiri:
    'Ceklis Kemandirian: Sudah mampu melepas dan menaruh sepatu di rak bertanda namanya sendiri, minum dari botol tanpa tumpah, dan mencoba memakai kaus kaki sendiri walau bagian tumit masih sesekali terbalik. Regulasi Emosi (Anekdot 3 Nov): Ketika balok susunannya tersenggol teman hingga roboh, Gek Ayu sempat mengerutkan dahi dan matanya berkaca-kaca, lalu setelah didampingi guru bernapas pelan ia mampu berkata, "Aku sedih, ayo bangun lagi." Identitas Budaya & Motorik: Antusias menari gerakan dasar Tari Pendet sederhana sambil tersenyum, mampu melompat dua kaki melewati garis kapur, serta terampil meronce bunga kamboja dan daun pandan dengan benang kasur.',
  obsLiterasiSteam:
    'Bertutur & Menyimak: Senang menyimak buku cerita bergambar "Bubu Si Penyu Bali" dan menjawab pertanyaan sederhana seperti siapa tokohnya dan warna cangkangnya menggunakan 4–6 kata runtut. Konsep Matematika & Sains (Foto Karya 18 Nov): Mengelompokkan batu kali dan kerang pantai berdasarkan ukuran besar–kecil dan membilang 1 sampai 6 sambil menunjuk satu per satu. Bereksperimen mencampur kunyit parut dan air daun suji untuk melukis di kertas manila, serta menyusun jembatan dari potongan bambu pendek dan kardus bekas agar mobil kayu dapat melintas tanpa jatuh.',
  obsKokurikuler:
    'Projek "Kebun Pucuk & Daur Ulang Gianyar": Gek Ayu aktif mengikuti jalan santai mengenal tanaman obat keluarga di halaman SKB Gianyar, memetik daun sirih dan bunga kamboja gugur untuk kolase alam, serta bersama teman membuat pot bibit cabai dari botol air mineral bekas.',
  catatanTambahanGuru:
    'Gek Ayu sangat nyaman belajar di area luar ruang (beranda taman) dan menunjukkan kepekaan tinggi terhadap teman yang baru beradaptasi di awal semester.',
  tanggapanOrangTua: '',
  pertumbuhan: {
    beratBadan: '14,2',
    tinggiBadan: '96,5',
    lingkarKepala: '49,0',
  },
  kehadiran: {
    sakit: '2',
    izin: '1',
    tanpaKeterangan: '0',
  },
  fotoDokumentasi: [],
};

export const SAMPLE_PARTIAL_GIANYAR: StudentObservationInput = {
  id: 'sample-made-satria',
  updatedAt: '2026-11-28T10:15:00.000Z',
  namaMurid: 'I Made Satria Wiguna (Satria)',
  nomorInduk: '',
  kelompokUsia: 'KB (Kelompok Bermain · Usia 2–4 Tahun)',
  usiaPenilaian: '2 tahun 10 bulan',
  semesterTahunAjaran: 'Ganjil / 2026–2027',
  waliKelas: 'Ni Luh Putu Sari Dewi, S.Pd.',
  nipWaliKelas: '19890412 201503 2 004',
  jabatanKepalaSatuan: 'Kepala UPTD SPNF SKB Kabupaten Gianyar',
  kepalaSatuan: '',
  nipKepalaSatuan: '',
  tanggalRapor: 'Gianyar, 19 Desember 2026',
  obsAgamaBudiPekerti:
    'Ceklis Guru: Mulai menirukan sikap tangan berdoa sebelum kegiatan pagi selama 5–10 detik. Saat melihat ulat kecil di daun mangga halaman SKB, Satria memanggil guru untuk melihatnya tanpa menyentuh kasar.',
  obsJatiDiri: '',
  obsLiterasiSteam:
    'Anekdot (22 Okt): Satria sangat tertarik bermain air dan corong plastik di bak sensorik; ia menuang air berulang kali dari gelas besar ke botol kecil sambil tertawa dan menyebutkan kata "penuh!" dan "tumpah!".',
  obsKokurikuler: '',
  catatanTambahanGuru: '',
  tanggapanOrangTua: '',
  pertumbuhan: {
    beratBadan: '13,0',
    tinggiBadan: '',
    lingkarKepala: '',
  },
  kehadiran: {
    sakit: '1',
    izin: '',
    tanpaKeterangan: '0',
  },
  fotoDokumentasi: [],
};

export const SAMPLE_COMPLETE_DRAFT: RaporDraft = {
  ringkasanProfil:
    'Selama Semester Ganjil Tahun Ajaran 2026–2027 di Kelompok Bermain UPTD SPNF SKB Kabupaten Gianyar, Ni Putu Ayu Pradnya Putri (Gek Ayu) menjalani hari-hari bermain yang penuh rasa ingin tahu, berkesadaran, bermakna, dan menggembirakan. Di usia 3 tahun 5 bulan, Gek Ayu menunjukkan ketenangan dalam berinteraksi dengan teman sebaya maupun lingkungan alam sekitar, terutama saat bereksplorasi di beranda taman dan area bahan alam.',
  nilaiAgamaBudiPekerti: {
    kemampuanBerkembang:
      'Gek Ayu mulai menunjukkan pembiasaan sikap berdoa dengan tenang, menggunakan sapaan santun dalam keseharian, serta menumbuhkan kepedulian nyata terhadap makhluk hidup dan teman bermain.',
    buktiNyata:
      'Berdasarkan catatan anekdot tanggal 14 Oktober, sebelum makan bekal bersama Gek Ayu langsung duduk bersila, menyatukan kedua tangan di dada, dan ikut melafalkan doa bersama teman. Saat merawat kebun mini SKB, ia menyiram tanaman pucuk bang dengan gayung kecil secara perlahan dan mengingatkan temannya dengan lembut agar tidak menginjak bunga. Ia juga terbiasa mengucapkan salam "Om Swastyastu", "terima kasih", serta berbagi potongan pepaya dengan teman sebangku.',
    rencanaDukunganGuru:
      'Hal yang masih terus distimulasi adalah konsistensi menjaga ketertiban saat mengembalikan alat main bertema ibadah setelah selesai digunakan, terutama ketika berpindah aktivitas dengan antusias. Pada semester berikutnya, pendidik akan mendampingi melalui pengingat visual di rak alat main serta lagu transisi merapikan benda bersama sebelum kegiatan penutup.',
    saranOrangTua:
      'Ayah dan Ibu di rumah dapat mengajak Gek Ayu membiasakan diri menaruh kembali perlengkapan sembahyang atau mainan ke wadahnya setelah digunakan dengan iringan hitung mundur yang ceria. Libatkan pula ananda saat menyiram tanaman di pekarangan rumah atau menyiapkan canang sederhana di pagi hari sambil berdialog tentang rasa syukur.',
  },
  jatiDiri: {
    kemampuanBerkembang:
      'Kemandirian dasar dalam merawat diri, kesadaran mengelola emosi secara bertahap, kebanggaan terhadap budaya lokal Bali, serta koordinasi motorik kasar dan halus Gek Ayu berkembang sangat selaras dengan usianya.',
    buktiNyata:
      'Pada ceklis kemandirian, Gek Ayu sudah mampu melepas dan menaruh sepatu di rak bertanda namanya sendiri, minum dari botol tanpa tumpah, serta berupaya memakai kaus kaki secara mandiri meskipun bagian tumit sesekali masih terbalik. Pada 3 November, ketika susunan baloknya tersenggol teman, ia sempat berkaca-kaca lalu mampu menenangkan diri dengan bernapas pelan bersama guru dan mengungkapkan perasaannya ("Aku sedih, ayo bangun lagi"). Dalam gerak dan budaya lokal, ia antusias mengikuti gerakan dasar Tari Pendet sederhana, melompat dua kaki melewati garis kapur, serta meronce bunga kamboja dan daun pandan dengan benang kasur.',
    rencanaDukunganGuru:
      'Pendidik akan terus menstimulasi ketepatan arah saat memakai kaus kaki dan baju berkancing besar melalui permainan peran berpakaian, serta memperkaya kosakata emosi agar Gek Ayu semakin percaya diri menyampaikan keinginannya secara verbal tanpa ragu.',
    saranOrangTua:
      'Berikan kesempatan dan waktu ekstra di rumah agar Gek Ayu berlatih memakai kaus kaki dan sandal sendiri sambil bermain tebak bagian tumit dan ujung jari kaki. Ayah dan Ibu juga dapat memutar gending atau tari Bali ringan di ruang keluarga untuk menari bersama guna melatih kelenturan gerak sekaligus kehangatan ikatan keluarga.',
  },
  literasiSteam: {
    kemampuanBerkembang:
      'Kemampuan menyimak cerita, bertutur dalam kalimat runtut sederhana, mengenali konsep ukuran dan membilang benda nyata, serta rasa ingin tahu dalam bereksplorasi sains bahan alam dan rekayasa sederhana tumbuh dengan menggembirakan.',
    buktiNyata:
      'Gek Ayu senang menyimak buku cerita bergambar "Bubu Si Penyu Bali" dan mampu menjawab pertanyaan tentang tokoh serta warna cangkangnya dalam kalimat 4–6 kata yang runtut. Pada dokumentasi karya 18 November, ia mengelompokkan batu kali dan kerang pantai berdasarkan ukuran besar–kecil serta membilang 1 sampai 6 sambil menunjuk benda satu per satu. Ia juga mengeksplorasi warna alami dari kunyit parut dan air daun suji di kertas manila, serta merancang jembatan dari potongan bambu pendek dan kardus bekas agar mobil kayu dapat melintas.',
    rencanaDukunganGuru:
      'Pada semester mendatang, guru akan memperkaya stimulasi korespondensi satu-satu untuk bilangan 1–10 menggunakan bahan alam (biji-bijian, kerang, ranting) serta mengajak Gek Ayu menceritakan kembali alur karya konstruksinya dengan pertanyaan terbuka seperti "Bagaimana caranya agar jembatan ini lebih kuat?".',
    saranOrangTua:
      'Luangkan waktu 10–15 menit sebelum tidur untuk membacakan buku cerita bergambar dan mengajak Gek Ayu menebak lanjutan cerita. Saat berada di dapur atau halaman rumah di Gianyar, ajak ananda menghitung buah jeruk atau bunga kamboja (1–6) dan membandingkan ukuran daun yang besar dan kecil.',
  },
  kokurikuler:
    'Melalui Projek Penguatan Profil Lulusan bertema "Kebun Pucuk & Daur Ulang Gianyar", Gek Ayu berpartisipasi aktif dalam kegiatan jalan santai mengenal tanaman obat keluarga di lingkungan SKB Gianyar. Ia memetik daun sirih dan mengumpulkan bunga kamboja yang gugur untuk kolase alam, serta bersama teman-temannya menanam bibit cabai di pot daur ulang dari botol air mineral bekas dengan penuh keceriaan.',
  catatanWaliKelas:
    'Terima kasih kepada Ayah dan Ibu atas dukungan dan kerja sama yang hangat sepanjang semester ini. Gek Ayu menunjukkan kepekaan sosial yang indah, terutama saat menemani teman yang baru beradaptasi, serta selalu berbinar ketika belajar di beranda taman. Mari terus kita jaga ritme bermain sambil belajar yang penuh kasih di rumah agar fondasi rasa percaya diri dan rasa ingin tahunya bertumbuh alami sesuai masanya.',
  daftarBelumLengkap: [],
};
