import type {
  CpElementNarrative,
  FotoDokumentasi,
  RaporDraft,
  StudentObservationInput,
} from '../types/rapor';

const MISSING = '[PERLU DILENGKAPI GURU]';

function getDisplayName(input: StudentObservationInput): string {
  const trimmed = input.namaMurid.trim();
  return trimmed.length > 0 ? trimmed : 'Ananda';
}

function getElementPhotos(
  fotos: FotoDokumentasi[],
  elemen: FotoDokumentasi['elemen']
): FotoDokumentasi[] {
  return fotos.filter((f) => f.elemen === elemen && f.caption.trim().length > 0);
}

function formatPhotoEvidence(fotos: FotoDokumentasi[]): string {
  if (fotos.length === 0) return '';
  const captions = fotos.map((f) => `"${f.caption.trim()}"`).join('; ');
  return ` Dokumentasi foto kegiatan turut merekam momen belajar anak (${captions}).`;
}

function includesAny(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

export function buildLiveCpElement(
  element: 'agama' | 'jatiDiri' | 'literasiSteam',
  input: StudentObservationInput
): CpElementNarrative {
  const child = getDisplayName(input);
  const rawObs =
    element === 'agama'
      ? input.obsAgamaBudiPekerti.trim()
      : element === 'jatiDiri'
      ? input.obsJatiDiri.trim()
      : input.obsLiterasiSteam.trim();

  const matchingPhotos = getElementPhotos(
    input.fotoDokumentasi,
    element === 'agama'
      ? 'Nilai Agama & Budi Pekerti'
      : element === 'jatiDiri'
      ? 'Jati Diri'
      : 'Literasi & STEAM'
  );

  if (!rawObs && matchingPhotos.length === 0) {
    return {
      kemampuanBerkembang: MISSING,
      buktiNyata: MISSING,
      rencanaDukunganGuru: MISSING,
      saranOrangTua: MISSING,
    };
  }

  const combinedText = `${rawObs} ${matchingPhotos.map((p) => p.caption).join(' ')}`;
  const photoSentence = formatPhotoEvidence(matchingPhotos);

  if (element === 'agama') {
    const strengths: string[] = [];
    if (includesAny(combinedText, ['doa', 'berdoa', 'sembahyang', 'syukur'])) {
      strengths.push('kebiasaan berdoa dan bersyukur sebelum serta sesudah berkegiatan');
    }
    if (includesAny(combinedText, ['salam', 'santun', 'maaf', 'terima kasih', 'tolong', 'sopan'])) {
      strengths.push('tutur kata santun serta pembiasaan mengucap salam dan terima kasih');
    }
    if (includesAny(combinedText, ['tanaman', 'siram', 'hewan', 'alam', 'sampah', 'bersih', 'kebun'])) {
      strengths.push('kepedulian merawat makhluk hidup dan menjaga kebersihan lingkungan sekitar');
    }
    if (includesAny(combinedText, ['berbagi', 'teman', 'antre', 'giliran', 'bantu', 'tolong'])) {
      strengths.push('sikap ramah, mau berbagi, dan peduli terhadap teman bermain');
    }

    const strengthClause =
      strengths.length > 0
        ? strengths.join(', ')
        : 'pembiasaan sikap berdoa, tutur kata santun, serta kepedulian terhadap lingkungan dan sesama';

    return {
      kemampuanBerkembang: `${child} menunjukkan perkembangan yang menggembirakan pada aspek nilai agama dan budi pekerti, khususnya dalam ${strengthClause} sesuai tahap perkembangan anak Kelompok Bermain.`,
      buktiNyata: `${rawObs || 'Terekam melalui dokumentasi kegiatan anak.'}${photoSentence}`,
      rencanaDukunganGuru: `Pada semester berikutnya, pendidik akan terus mendampingi ${child} melalui pembiasaan doa harian dengan suasana tenang, keteladanan berkomunikasi santun, serta kegiatan merawat kebun dan bermain peran berbagi bersama teman sebaya.`,
      saranOrangTua: `Ayah dan Ibu di rumah dapat terus mengajak ${child} membiasakan doa sederhana sebelum makan dan tidur, mengucap salam/terima kasih dalam keseharian keluarga, serta melibatkan ananda menyiram tanaman atau merawat hewan peliharaan di pekarangan rumah.`,
    };
  }

  if (element === 'jatiDiri') {
    const strengths: string[] = [];
    if (includesAny(combinedText, ['mandiri', 'sepatu', 'tas', 'makan', 'minum', 'toilet', 'baju', 'simpan'])) {
      strengths.push('kemandirian merawat diri dan merapikan perlengkapan pribadinya');
    }
    if (includesAny(combinedText, ['emosi', 'senang', 'marah', 'sedih', 'tenang', 'sabar', 'antre', 'percaya diri'])) {
      strengths.push('keberanian mengekspresikan perasaan dan belajar mengelola emosi secara positif');
    }
    if (includesAny(combinedText, ['bali', 'tari', 'adat', 'canang', 'bunga', 'budaya', 'keluarga', 'nama'])) {
      strengths.push('rasa bangga terhadap identitas diri dan tradisi budaya lokal Bali');
    }
    if (includesAny(combinedText, ['lompat', 'lari', 'seimbang', 'motorik', 'meronce', 'gunting', 'remas', 'tempel'])) {
      strengths.push('kelenturan koordinasi gerak motorik kasar maupun motorik halus saat bermain');
    }

    const strengthClause =
      strengths.length > 0
        ? strengths.join(', ')
        : 'kemandirian merawat diri, pengenalan emosi, kebanggaan identitas diri, serta koordinasi motorik kasar dan halus';

    return {
      kemampuanBerkembang: `${child} menunjukkan perkembangan bertahap yang positif pada aspek jati diri, terutama dalam ${strengthClause}.`,
      buktiNyata: `${rawObs || 'Terekam melalui dokumentasi kegiatan anak.'}${photoSentence}`,
      rencanaDukunganGuru: `Pada semester berikutnya, pendidik akan terus menghadirkan lingkungan bermain yang aman dan suportif agar ${child} makin percaya diri berlatih kemandirian harian, mengenali ragam perasaan secara verbal, dan mengeksplorasi gerak tari serta keterampilan jari-jemari.`,
      saranOrangTua: `Berikan kesempatan dan waktu yang sabar di rumah agar ${child} terbiasa memakai sepatu, makan sendiri, atau memilih pakaiannya, serta ajak ananda melakukan permainan gerak lagu, menari santai, atau meronce bunga dan daun di halaman.`,
    };
  }

  const strengths: string[] = [];
  if (includesAny(combinedText, ['cerita', 'buku', 'kata', 'bicara', 'tanya', 'simak', 'nyanyi', 'lagu'])) {
    strengths.push('ketertarikan menyimak buku cerita, bercakap-cakap, dan mengungkapkan gagasan sederhana');
  }
  if (includesAny(combinedText, ['hitung', 'bilang', 'angka', 'warna', 'bentuk', 'ukuran', 'pola', 'kelompok'])) {
    strengths.push('kemampuan awal membilang, mengenal warna/bentuk, serta membandingkan ukuran benda');
  }
  if (includesAny(combinedText, ['sains', 'air', 'tanah', 'batu', 'daun', 'tumbuh', 'campur', 'eksperimen', 'balok', 'susun'])) {
    strengths.push('rasa ingin tahu melalui eksplorasi sains bahan alam dan konstruksi sederhana');
  }
  if (includesAny(combinedText, ['lukis', 'gambar', 'warna', 'karya', 'seni', 'kolase', 'plastisin', 'playdough', 'musik'])) {
    strengths.push('daya imajinasi dan ekspresi seni melalui beragam media kreatif');
  }

  const strengthClause =
    strengths.length > 0
      ? strengths.join(', ')
      : 'kemampuan menyimak cerita, mengenal konsep bilangan/ukuran, eksplorasi bahan alam, serta berkarya seni';

  return {
    kemampuanBerkembang: `${child} menunjukkan rasa ingin tahu yang antusias dalam dasar-dasar literasi dan STEAM, terlihat melalui ${strengthClause}.`,
    buktiNyata: `${rawObs || 'Terekam melalui dokumentasi kegiatan anak.'}${photoSentence}`,
    rencanaDukunganGuru: `Pada semester berikutnya, pendidik akan memperkaya stimulasi ${child} melalui kegiatan membaca nyaring disertai pertanyaan terbuka, permainan menyortir dan membilang benda alam sekitar, serta proyek konstruksi dan seni bahan alam.`,
    saranOrangTua: `Luangkan waktu di rumah untuk membacakan buku bergambar sebelum tidur bersama ${child}, mengajak ananda menghitung buah atau peralatan makan di dapur, serta berkreasi menggunakan daun, kerikil, atau kardus bekas di rumah.`,
  };
}

export function buildLiveDraftFromObservation(input: StudentObservationInput): RaporDraft {
  const hasName = input.namaMurid.trim().length > 0;
  const hasUsia = input.usiaPenilaian.trim().length > 0;
  const hasSemester = input.semesterTahunAjaran.trim().length > 0;
  const hasAnyObs = Boolean(
    input.obsAgamaBudiPekerti.trim() ||
      input.obsJatiDiri.trim() ||
      input.obsLiterasiSteam.trim() ||
      input.obsKokurikuler.trim() ||
      input.fotoDokumentasi.some((f) => f.caption.trim().length > 0)
  );

  const namaText = hasName ? input.namaMurid.trim() : MISSING;
  const usiaText = hasUsia ? input.usiaPenilaian.trim() : MISSING;
  const semesterText = hasSemester ? input.semesterTahunAjaran.trim() : MISSING;

  const ringkasanProfil = hasAnyObs
    ? `Selama ${semesterText} di Kelompok Bermain UPTD SPNF SKB Kabupaten Gianyar, ${namaText} (usia ${usiaText}) mengikuti kegiatan bermain sambil belajar yang berkesadaran, bermakna, dan menggembirakan. Rangkuman capaian pembelajaran berikut disusun secara objektif berdasarkan catatan anekdot, hasil karya, foto dokumentasi, dan ceklis observasi guru.`
    : `Selama ${semesterText} di Kelompok Bermain UPTD SPNF SKB Kabupaten Gianyar, ${namaText} (usia ${usiaText}) mengikuti kegiatan bermain sambil belajar. Gambaran profil pembelajaran mendalam masih ${MISSING} setelah catatan observasi guru diisi.`;

  const kokurikulerPhotos = getElementPhotos(input.fotoDokumentasi, 'Kokurikuler');
  const kokurikulerBase = input.obsKokurikuler.trim();
  const kokurikuler = kokurikulerBase
    ? `${kokurikulerBase}${formatPhotoEvidence(kokurikulerPhotos)}`
    : kokurikulerPhotos.length > 0
    ? `Kegiatan kokurikuler/khas satuan terekam melalui dokumentasi foto anak.${formatPhotoEvidence(kokurikulerPhotos)}`
    : `${MISSING} — Catatan kegiatan kokurikuler / projek penguatan profil lulusan belum diisi guru.`;

  const childShort = hasName ? input.namaMurid.trim() : 'ananda';
  const catatanWaliKelas = input.catatanTambahanGuru.trim()
    ? `Terima kasih kepada Ayah dan Ibu atas dukungan hangat selama semester ini. ${input.catatanTambahanGuru.trim()} Mari terus kita jaga kemitraan rumah dan sekolah untuk mendampingi tumbuh kembang ${childShort} dengan penuh kasih.`
    : hasAnyObs
    ? `Terima kasih kepada Ayah dan Ibu atas kerja sama yang baik dalam mendampingi ${childShort} di Kelompok Bermain UPTD SPNF SKB Kabupaten Gianyar. Mari terus bersinergi menghadirkan pengalaman bermain sambil belajar yang menggembirakan di rumah.`
    : `${MISSING} — Catatan refleksi wali kelas untuk orang tua akan tampil setelah catatan observasi atau catatan tambahan guru dilengkapi.`;

  const daftarBelumLengkap: string[] = [];
  if (!hasName) daftarBelumLengkap.push('Nama Murid');
  if (!hasUsia) daftarBelumLengkap.push('Usia Saat Penilaian');
  if (!hasSemester) daftarBelumLengkap.push('Semester / Tahun Ajaran');
  if (
    !input.obsAgamaBudiPekerti.trim() &&
    getElementPhotos(input.fotoDokumentasi, 'Nilai Agama & Budi Pekerti').length === 0
  ) {
    daftarBelumLengkap.push('Nilai Agama & Budi Pekerti');
  }
  if (
    !input.obsJatiDiri.trim() &&
    getElementPhotos(input.fotoDokumentasi, 'Jati Diri').length === 0
  ) {
    daftarBelumLengkap.push('Jati Diri');
  }
  if (
    !input.obsLiterasiSteam.trim() &&
    getElementPhotos(input.fotoDokumentasi, 'Literasi & STEAM').length === 0
  ) {
    daftarBelumLengkap.push('Dasar-Dasar Literasi dan STEAM');
  }
  if (!input.obsKokurikuler.trim() && kokurikulerPhotos.length === 0) {
    daftarBelumLengkap.push('Kokurikuler / Kegiatan Khas Satuan');
  }

  return {
    ringkasanProfil,
    nilaiAgamaBudiPekerti: buildLiveCpElement('agama', input),
    jatiDiri: buildLiveCpElement('jatiDiri', input),
    literasiSteam: buildLiveCpElement('literasiSteam', input),
    kokurikuler,
    catatanWaliKelas,
    daftarBelumLengkap,
  };
}

/**
 * Composes a complete narrative RaporDraft 100% locally in the browser
 * (zero server/API cost) aligned with Kurikulum PAUD Fase Fondasi.
 */
export function composeRaporDraftLocally(input: StudentObservationInput): RaporDraft {
  return buildLiveDraftFromObservation(input);
}

/**
 * Keeps an existing RaporDraft synchronized immediately whenever the teacher
 * edits observation text boxes in ObservationForm.
 */
export function syncDraftWithInputChange(
  prevInput: StudentObservationInput,
  nextInput: StudentObservationInput,
  prevDraft: RaporDraft | null
): RaporDraft | null {
  if (!prevDraft) {
    return null;
  }

  const nextDraft: RaporDraft = { ...prevDraft };

  if (
    prevInput.namaMurid !== nextInput.namaMurid ||
    prevInput.usiaPenilaian !== nextInput.usiaPenilaian ||
    prevInput.semesterTahunAjaran !== nextInput.semesterTahunAjaran
  ) {
    const live = buildLiveDraftFromObservation(nextInput);
    const hasPrevIdent =
      prevInput.namaMurid.trim() &&
      prevInput.usiaPenilaian.trim() &&
      prevInput.semesterTahunAjaran.trim();
    if (!hasPrevIdent || prevDraft.ringkasanProfil.includes(MISSING)) {
      nextDraft.ringkasanProfil = live.ringkasanProfil;
    }
  }

  if (prevInput.obsAgamaBudiPekerti !== nextInput.obsAgamaBudiPekerti) {
    const nextTrimmed = nextInput.obsAgamaBudiPekerti.trim();
    if (!nextTrimmed) {
      nextDraft.nilaiAgamaBudiPekerti = buildLiveCpElement('agama', nextInput);
    } else if (prevDraft.nilaiAgamaBudiPekerti.buktiNyata.includes(MISSING)) {
      nextDraft.nilaiAgamaBudiPekerti = buildLiveCpElement('agama', nextInput);
    } else {
      nextDraft.nilaiAgamaBudiPekerti = {
        ...nextDraft.nilaiAgamaBudiPekerti,
        buktiNyata: nextTrimmed,
      };
    }
  }

  if (prevInput.obsJatiDiri !== nextInput.obsJatiDiri) {
    const nextTrimmed = nextInput.obsJatiDiri.trim();
    if (!nextTrimmed) {
      nextDraft.jatiDiri = buildLiveCpElement('jatiDiri', nextInput);
    } else if (prevDraft.jatiDiri.buktiNyata.includes(MISSING)) {
      nextDraft.jatiDiri = buildLiveCpElement('jatiDiri', nextInput);
    } else {
      nextDraft.jatiDiri = {
        ...nextDraft.jatiDiri,
        buktiNyata: nextTrimmed,
      };
    }
  }

  if (prevInput.obsLiterasiSteam !== nextInput.obsLiterasiSteam) {
    const nextTrimmed = nextInput.obsLiterasiSteam.trim();
    if (!nextTrimmed) {
      nextDraft.literasiSteam = buildLiveCpElement('literasiSteam', nextInput);
    } else if (prevDraft.literasiSteam.buktiNyata.includes(MISSING)) {
      nextDraft.literasiSteam = buildLiveCpElement('literasiSteam', nextInput);
    } else {
      nextDraft.literasiSteam = {
        ...nextDraft.literasiSteam,
        buktiNyata: nextTrimmed,
      };
    }
  }

  if (prevInput.obsKokurikuler !== nextInput.obsKokurikuler) {
    const nextTrimmed = nextInput.obsKokurikuler.trim();
    nextDraft.kokurikuler = nextTrimmed
      ? nextTrimmed
      : `${MISSING} — Catatan kegiatan kokurikuler / kegiatan khas satuan belum diisi guru.`;
  }

  if (prevInput.catatanTambahanGuru !== nextInput.catatanTambahanGuru) {
    const nextTrimmed = nextInput.catatanTambahanGuru.trim();
    if (nextTrimmed) {
      const nama = getDisplayName(nextInput);
      nextDraft.catatanWaliKelas = `Terima kasih kepada Ayah dan Ibu atas dukungan hangat selama semester ini. ${nextTrimmed} Mari terus kita jaga kemitraan rumah dan sekolah untuk mendampingi tumbuh kembang ${nama} dengan penuh kasih.`;
    } else if (prevDraft.catatanWaliKelas.includes(MISSING)) {
      nextDraft.catatanWaliKelas = buildLiveDraftFromObservation(nextInput).catatanWaliKelas;
    }
  }

  return nextDraft;
}
