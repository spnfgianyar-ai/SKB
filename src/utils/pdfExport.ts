import { jsPDF } from 'jspdf';
import { INSTITUTION_INFO } from '../data/sampleObservations';
import type {
  CpElementNarrative,
  NarrativeAlign,
  RaporBackgroundMode,
  RaporDraft,
  StudentObservationInput,
} from '../types/rapor';

const MISSING_MARKER = '[PERLU DILENGKAPI GURU]';
const RAPOR_BG_URL = './assets/rapor-background.svg';

function valOrMarker(value: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : MISSING_MARKER;
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function loadSvgBackgroundAsPngDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const svgText = await response.text();
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = objectUrl;
      });
      if (!img) return null;
      const canvas = document.createElement('canvas');
      canvas.width = 1240;
      canvas.height = 1754;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 0.65;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

function safeFileName(name: string): string {
  const clean = (name || 'Murid_KB')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return clean || 'Murid_KB';
}

function renderSingleRaporToDoc(
  doc: jsPDF,
  input: StudentObservationInput,
  draft: RaporDraft,
  emblemDataUrl: string | null,
  bgDataUrl: string | null,
  startOnNewPage: boolean,
  narrativeAlign: NarrativeAlign = 'justify'
): void {
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 18;
  const marginTop = 16;
  const marginBottom = 18;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = marginTop;

  const paintPageBackground = () => {
    if (!bgDataUrl) return;
    try {
      doc.addImage(bgDataUrl, 'PNG', 0, 0, pageWidth, pageHeight);
    } catch {
      // ignore if background failed to paint
    }
  };

  if (startOnNewPage) {
    doc.addPage();
  }
  paintPageBackground();

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - marginBottom) {
      doc.addPage();
      paintPageBackground();
      cursorY = marginTop;
    }
  };

  const writeWrappedText = (
    text: string,
    x: number,
    maxWidth: number,
    lineHeight = 5.2,
    fontStyle: 'normal' | 'bold' | 'italic' = 'normal',
    fontSize = 10,
    color: [number, number, number] = [0, 0, 0]
  ) => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const paragraphs = text.split('\n');
    for (const paragraph of paragraphs) {
      const lines = doc.splitTextToSize(paragraph || ' ', maxWidth) as string[];
      for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const isLastLineInParagraph = lineIdx === lines.length - 1;
        ensureSpace(lineHeight + 2);
        const isMissing = line.includes(MISSING_MARKER);
        if (isMissing) {
          doc.setTextColor(0, 0, 0);
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setTextColor(color[0], color[1], color[2]);
          doc.setFont('helvetica', fontStyle);
        }

        const trimmedLine = line.trim();
        const words = trimmedLine ? trimmedLine.split(/\s+/) : [];
        let drewJustified = false;

        if (
          narrativeAlign === 'justify' &&
          !isLastLineInParagraph &&
          !isMissing &&
          words.length > 1
        ) {
          const wordsWidth = words.reduce((acc, w) => acc + doc.getTextWidth(w), 0);
          const gapWidth = (maxWidth - wordsWidth) / (words.length - 1);
          if (gapWidth > 0 && gapWidth <= 8) {
            let wordX = x;
            for (const word of words) {
              doc.text(word, wordX, cursorY);
              wordX += doc.getTextWidth(word) + gapWidth;
            }
            drewJustified = true;
          }
        }

        if (!drewJustified) {
          doc.text(line, x, cursorY);
        }
        cursorY += lineHeight;
      }
      cursorY += 1.2;
    }
  };

  // Kop Surat
  if (emblemDataUrl) {
    try {
      const emblemFormat = emblemDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(emblemDataUrl, emblemFormat, marginX, cursorY, 20, 20);
    } catch {
      // Fallback gracefully without emblem if image decoding fails
    }
  }

  const headerTextX = emblemDataUrl ? marginX + 24 : marginX;
  const headerTextWidth = emblemDataUrl ? contentWidth - 24 : contentWidth;
  const headerCenterX = headerTextX + headerTextWidth / 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(INSTITUTION_INFO.pemerintah, headerCenterX, cursorY + 4, { align: 'center' });
  doc.text(INSTITUTION_INFO.dinas, headerCenterX, cursorY + 8.8, { align: 'center' });

  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(0, 0, 0);
  doc.text(INSTITUTION_INFO.satuan, headerCenterX, cursorY + 14.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(0, 0, 0);
  doc.text(INSTITUTION_INFO.alamat, headerCenterX, cursorY + 19.3, { align: 'center' });

  cursorY += 23;
  doc.setDrawColor(20, 83, 45);
  doc.setLineWidth(0.7);
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
  doc.setLineWidth(0.25);
  doc.line(marginX, cursorY + 1.1, pageWidth - marginX, cursorY + 1.1);
  cursorY += 8;

  // Judul Dokumen
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(0, 0, 0);
  doc.text('LAPORAN CAPAIAN PEMBELAJARAN (RAPOR) SEMESTER', pageWidth / 2, cursorY, {
    align: 'center',
  });
  cursorY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(
    'Kelompok Bermain (KB) · Kurikulum PAUD Fase Fondasi & Standar Proses PAUD 2026',
    pageWidth / 2,
    cursorY,
    { align: 'center' }
  );
  cursorY += 8;

  // Identitas Murid Box (dynamic height so long names/values never truncate)
  const identityRows: Array<[string, string, string, string]> = [
    [
      'Nama Murid',
      valOrMarker(input.namaMurid),
      'Semester / TA',
      valOrMarker(input.semesterTahunAjaran),
    ],
    [
      'Usia Penilaian',
      valOrMarker(input.usiaPenilaian),
      'Nomor Induk',
      input.nomorInduk.trim() || '-',
    ],
    [
      'Kelompok / Jenjang',
      input.kelompokUsia.trim() || 'KB (Usia 2–4 Tahun)',
      'Wali Kelas',
      valOrMarker(input.waliKelas),
    ],
  ];

  doc.setFontSize(8.6);
  const measuredRows = identityRows.map(([l1, v1, l2, v2]) => {
    const leftLines = doc.splitTextToSize(v1, 56) as string[];
    const rightLines = doc.splitTextToSize(v2, 46) as string[];
    const lineCount = Math.max(1, leftLines.length, rightLines.length);
    return { l1, v1, leftLines, l2, v2, rightLines, lineCount };
  });
  const lineStep = 4.5;
  const boxHeight =
    6 + measuredRows.reduce((acc, r) => acc + r.lineCount * lineStep + 1.8, 0);

  doc.setFillColor(248, 246, 240);
  doc.setDrawColor(214, 206, 190);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, cursorY, contentWidth, boxHeight, 2, 2, 'FD');

  let idY = cursorY + 5.6;
  for (const row of measuredRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(0, 0, 0);
    doc.text(row.l1, marginX + 4, idY);
    doc.text(':', marginX + 34, idY);

    doc.setFont('helvetica', row.v1 === MISSING_MARKER ? 'bold' : 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(row.leftLines, marginX + 37, idY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text(row.l2, marginX + 96, idY);
    doc.text(':', marginX + 120, idY);

    doc.setFont('helvetica', row.v2 === MISSING_MARKER ? 'bold' : 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(row.rightLines, marginX + 123, idY);

    idY += row.lineCount * lineStep + 1.8;
  }

  cursorY += boxHeight + 6;

  // Ringkasan Profil
  const drawSectionBanner = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(238, 244, 239);
    doc.setDrawColor(20, 83, 45);
    doc.setLineWidth(0.35);
    doc.rect(marginX, cursorY, contentWidth, 7.5, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 0, 0);
    doc.text(title, marginX + 3.5, cursorY + 5.1);
    cursorY += 11.5;
  };

  drawSectionBanner('Profil Pembelajaran Mendalam Murid');
  writeWrappedText(
    draft.ringkasanProfil || MISSING_MARKER,
    marginX,
    contentWidth,
    5.2,
    'normal',
    9.8
  );
  cursorY += 3;

  const drawCpElement = (title: string, el: CpElementNarrative) => {
    drawSectionBanner(title);

    const subSections: Array<{ label: string; value: string }> = [
      { label: '1. Kemampuan dan Perilaku yang Berkembang', value: el.kemampuanBerkembang },
      { label: '2. Bukti Nyata Berdasarkan Observasi', value: el.buktiNyata },
      { label: '3. Hal yang Perlu Distimulasi & Rencana Dukungan Guru', value: el.rencanaDukunganGuru },
      { label: '4. Saran dan Contoh Aktivitas Praktis di Rumah', value: el.saranOrangTua },
    ];

    for (const sub of subSections) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.4);
      doc.setTextColor(0, 0, 0);
      doc.text(sub.label, marginX, cursorY);
      cursorY += 4.6;
      writeWrappedText(sub.value || MISSING_MARKER, marginX + 2, contentWidth - 2, 5.0, 'normal', 9.6);
      cursorY += 1.5;
    }
    cursorY += 2.5;
  };

  drawCpElement('A. Elemen Nilai Agama dan Budi Pekerti', draft.nilaiAgamaBudiPekerti);
  drawCpElement('B. Elemen Jati Diri', draft.jatiDiri);
  drawCpElement(
    'C. Elemen Dasar-Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni (STEAM)',
    draft.literasiSteam
  );

  // Kokurikuler
  drawSectionBanner('D. Kokurikuler / Projek Penguatan Profil Lulusan & Kegiatan Khas Satuan');
  writeWrappedText(draft.kokurikuler || MISSING_MARKER, marginX, contentWidth, 5.2, 'normal', 9.6);
  cursorY += 4;

  // Pertumbuhan & Kehadiran Table
  drawSectionBanner('E. Pertumbuhan Fisik dan Rekapitulasi Kehadiran');
  ensureSpace(32);
  const colWidths = [
    contentWidth * 0.24,
    contentWidth * 0.26,
    contentWidth * 0.24,
    contentWidth * 0.26,
  ];
  const tableRows: Array<[string, string, string, string]> = [
    [
      'Berat Badan (BB)',
      input.pertumbuhan.beratBadan.trim() ? `${input.pertumbuhan.beratBadan.trim()} kg` : MISSING_MARKER,
      'Sakit',
      input.kehadiran.sakit.trim() ? `${input.kehadiran.sakit.trim()} hari` : MISSING_MARKER,
    ],
    [
      'Tinggi Badan (TB)',
      input.pertumbuhan.tinggiBadan.trim() ? `${input.pertumbuhan.tinggiBadan.trim()} cm` : MISSING_MARKER,
      'Izin',
      input.kehadiran.izin.trim() ? `${input.kehadiran.izin.trim()} hari` : MISSING_MARKER,
    ],
    [
      'Lingkar Kepala',
      input.pertumbuhan.lingkarKepala.trim()
        ? `${input.pertumbuhan.lingkarKepala.trim()} cm`
        : 'Opsional / -',
      'Tanpa Keterangan',
      input.kehadiran.tanpaKeterangan.trim()
        ? `${input.kehadiran.tanpaKeterangan.trim()} hari`
        : MISSING_MARKER,
    ],
  ];

  let tableY = cursorY;
  doc.setDrawColor(214, 206, 190);
  doc.setLineWidth(0.25);

  for (const row of tableRows) {
    const cellLines = row.map((text, i) => {
      const w = colWidths[i];
      const isMissing = text === MISSING_MARKER;
      doc.setFont('helvetica', i % 2 === 0 || isMissing ? 'bold' : 'normal');
      doc.setFontSize(isMissing ? 7.3 : 8.5);
      return doc.splitTextToSize(text, w - 4) as string[];
    });
    const maxLines = Math.max(...cellLines.map((l) => l.length));
    const rowH = Math.max(8, maxLines * 4 + 3.8);

    let cellX = marginX;
    for (let i = 0; i < 4; i++) {
      const w = colWidths[i];
      const text = row[i];
      if (i % 2 === 0) {
        doc.setFillColor(248, 246, 240);
        doc.rect(cellX, tableY, w, rowH, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(0, 0, 0);
      } else {
        doc.setFillColor(255, 255, 255);
        doc.rect(cellX, tableY, w, rowH, 'FD');
        const isMissing = text === MISSING_MARKER;
        doc.setFont('helvetica', isMissing ? 'bold' : 'normal');
        doc.setFontSize(isMissing ? 7.3 : 8.5);
        doc.setTextColor(0, 0, 0);
      }
      doc.text(cellLines[i], cellX + 2.2, tableY + 4.8);
      cellX += w;
    }
    tableY += rowH;
  }
  cursorY = tableY + 7;

  // Foto Dokumentasi
  if (input.fotoDokumentasi.length > 0) {
    drawSectionBanner('F. Dokumentasi Karya dan Aktivitas Murid');
    const cardW = (contentWidth - 6) / 2;
    const imgH = 44;
    for (let i = 0; i < input.fotoDokumentasi.length; i += 2) {
      ensureSpace(imgH + 22);
      for (let j = 0; j < 2; j++) {
        const foto = input.fotoDokumentasi[i + j];
        if (!foto) continue;
        const x = marginX + j * (cardW + 6);
        doc.setDrawColor(214, 206, 190);
        doc.rect(x, cursorY, cardW, imgH + 14);
        try {
          const format = foto.dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
          const boxW = cardW - 4;
          const boxH = imgH - 2;
          let drawW = boxW;
          let drawH = boxH;
          try {
            const props = doc.getImageProperties(foto.dataUrl);
            if (props.width > 0 && props.height > 0) {
              const scale = Math.min(boxW / props.width, boxH / props.height);
              drawW = props.width * scale;
              drawH = props.height * scale;
            }
          } catch {
            // fallback to full box dimensions
          }
          const imgX = x + 2 + (boxW - drawW) / 2;
          const imgY = cursorY + 2 + (boxH - drawH) / 2;
          doc.addImage(foto.dataUrl, format, imgX, imgY, drawW, drawH);
        } catch {
          // ignore unreadable image
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(0, 0, 0);
        doc.text(foto.elemen, x + 3, cursorY + imgH + 4);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 0);
        const capLines = doc.splitTextToSize(foto.caption || 'Dokumentasi kegiatan murid', cardW - 6) as string[];
        doc.text(capLines.slice(0, 2), x + 3, cursorY + imgH + 8.5);
      }
      cursorY += imgH + 18;
    }
  }

  // Catatan Wali Kelas
  const hasFoto = input.fotoDokumentasi.length > 0;
  const waliLetter = hasFoto ? 'G' : 'F';
  drawSectionBanner(`${waliLetter}. Catatan Wali Kelas & Refleksi Singkat untuk Orang Tua`);
  writeWrappedText(draft.catatanWaliKelas || MISSING_MARKER, marginX, contentWidth, 5.2, 'normal', 9.6);
  cursorY += 4;

  // Tanggapan Orang Tua
  const parentLetter = hasFoto ? 'H' : 'G';
  drawSectionBanner(`${parentLetter}. Tanggapan / Refleksi Orang Tua / Wali Murid`);
  const parentNote = input.tanggapanOrangTua?.trim() ?? '';
  if (parentNote) {
    writeWrappedText(parentNote, marginX, contentWidth, 5.2, 'normal', 9.6);
    cursorY += 5;
  } else {
    ensureSpace(26);
    doc.setDrawColor(214, 206, 190);
    doc.setLineWidth(0.25);
    doc.rect(marginX, cursorY, contentWidth, 21);
    for (let lineIdx = 1; lineIdx <= 3; lineIdx++) {
      const lineY = cursorY + lineIdx * 5.8;
      doc.line(marginX + 4, lineY, marginX + contentWidth - 4, lineY);
    }
    cursorY += 27;
  }

  // Blok Tanda Tangan
  ensureSpace(48);
  const signLeftX = marginX + 6;
  const signRightX = pageWidth - marginX - 66;
  const signColWidth = 64;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);

  doc.text('Mengetahui,', signLeftX, cursorY);
  doc.text('Orang Tua / Wali Murid', signLeftX, cursorY + 5);

  const dateLines = doc.splitTextToSize(
    input.tanggalRapor.trim() || 'Gianyar, ........................ 2026',
    signColWidth
  ) as string[];
  doc.text(dateLines[0] || 'Gianyar, ........................ 2026', signRightX, cursorY);
  doc.text('Wali Kelas / Pendidik KB', signRightX, cursorY + 5);

  cursorY += 23;
  doc.setFont('helvetica', 'bold');
  doc.text('( ........................................ )', signLeftX, cursorY);
  const waliLines = doc.splitTextToSize(valOrMarker(input.waliKelas), signColWidth) as string[];
  doc.text(waliLines, signRightX, cursorY);

  let waliBlockHeight = waliLines.length * 4.5;
  const nipWali = input.nipWaliKelas?.trim();
  if (nipWali) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`NIP. ${nipWali}`, signRightX, cursorY + waliBlockHeight + 0.5);
    doc.setFontSize(9.5);
    waliBlockHeight += 4.5;
  }

  cursorY += Math.max(11, waliBlockHeight + 6);
  ensureSpace(40);
  const jabatanKepala =
    input.jabatanKepalaSatuan?.trim() || 'Kepala UPTD SPNF SKB Kabupaten Gianyar';
  const jabatanLines = doc.splitTextToSize(jabatanKepala, contentWidth - 20) as string[];
  doc.setFont('helvetica', 'normal');
  doc.text('Mengetahui,', pageWidth / 2, cursorY, { align: 'center' });
  doc.text(jabatanLines, pageWidth / 2, cursorY + 5, { align: 'center' });
  cursorY += 17 + jabatanLines.length * 4.5;
  doc.setFont('helvetica', 'bold');
  const kepalaLines = doc.splitTextToSize(valOrMarker(input.kepalaSatuan), contentWidth - 20) as string[];
  doc.text(kepalaLines, pageWidth / 2, cursorY, { align: 'center' });
  const nipKepala = input.nipKepalaSatuan?.trim();
  if (nipKepala) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`NIP. ${nipKepala}`, pageWidth / 2, cursorY + kepalaLines.length * 4.5 + 0.5, {
      align: 'center',
    });
  }
}

function addPdfFooters(doc: jsPDF): void {
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 18;
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    doc.text(
      `UPTD SPNF SKB Kabupaten Gianyar · Rapor KB Fase Fondasi`,
      marginX,
      pageHeight - 9
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
      align: 'right',
    });
  }
}

export async function exportRaporToPdf(
  input: StudentObservationInput,
  draft: RaporDraft,
  emblemUrl: string,
  narrativeAlign: NarrativeAlign = 'justify',
  backgroundMode: RaporBackgroundMode = 'doodle'
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const [emblemDataUrl, bgDataUrl] = await Promise.all([
    loadImageAsDataUrl(emblemUrl),
    backgroundMode === 'doodle'
      ? loadSvgBackgroundAsPngDataUrl(RAPOR_BG_URL)
      : Promise.resolve(null),
  ]);
  renderSingleRaporToDoc(
    doc,
    input,
    draft,
    emblemDataUrl,
    bgDataUrl,
    false,
    narrativeAlign
  );
  addPdfFooters(doc);

  const filename = `Rapor_KB_${safeFileName(input.namaMurid)}_${safeFileName(
    input.semesterTahunAjaran
  )}.pdf`;
  doc.save(filename);
}

export async function exportAllRaporsToPdf(
  items: Array<{ input: StudentObservationInput; draft: RaporDraft }>,
  emblemUrl: string,
  narrativeAlign: NarrativeAlign = 'justify',
  backgroundMode: RaporBackgroundMode = 'doodle'
): Promise<void> {
  if (items.length === 0) return;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const [emblemDataUrl, bgDataUrl] = await Promise.all([
    loadImageAsDataUrl(emblemUrl),
    backgroundMode === 'doodle'
      ? loadSvgBackgroundAsPngDataUrl(RAPOR_BG_URL)
      : Promise.resolve(null),
  ]);
  items.forEach((item, index) => {
    renderSingleRaporToDoc(
      doc,
      item.input,
      item.draft,
      emblemDataUrl,
      bgDataUrl,
      index > 0,
      narrativeAlign
    );
  });
  addPdfFooters(doc);

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`Rapor_KB_Semua_Murid_SKB_Gianyar_${stamp}.pdf`);
}
