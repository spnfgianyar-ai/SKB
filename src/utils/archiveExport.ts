import type { SavedStudentRecord } from '../types/rapor';

function formatDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

function formatCpBlock(
  el?: {
    kemampuanBerkembang?: string;
    buktiNyata?: string;
    rencanaDukunganGuru?: string;
    saranOrangTua?: string;
  } | null
): string {
  if (!el) return '';
  return [
    `1. Kemampuan Berkembang: ${el.kemampuanBerkembang || ''}`,
    `2. Bukti Nyata: ${el.buktiNyata || ''}`,
    `3. Rencana Dukungan Guru: ${el.rencanaDukunganGuru || ''}`,
    `4. Saran Orang Tua: ${el.saranOrangTua || ''}`,
  ].join('\n');
}

export function downloadArchiveCsv(records: SavedStudentRecord[]): void {
  const headers = [
    'No',
    'ID Arsip',
    'Terakhir Diperbarui',
    'Nama Murid',
    'Nomor Induk',
    'Kelompok Usia',
    'Usia Penilaian',
    'Semester / Tahun Ajaran',
    'Wali Kelas',
    'NIP Wali Kelas',
    'Jabatan Kepala Satuan',
    'Kepala Satuan',
    'NIP Kepala Satuan',
    'Tanggal Rapor',
    'Berat Badan (kg)',
    'Tinggi Badan (cm)',
    'Lingkar Kepala (cm)',
    'Sakit (hari)',
    'Izin (hari)',
    'Tanpa Keterangan (hari)',
    'Status Draf',
    'Jumlah Foto Dokumentasi',
    'Observasi Nilai Agama & Budi Pekerti',
    'Observasi Jati Diri',
    'Observasi Literasi & STEAM',
    'Observasi Kokurikuler',
    'Catatan Tambahan Guru',
    'Ringkasan Profil Rapor',
    'Narasi Nilai Agama & Budi Pekerti',
    'Narasi Jati Diri',
    'Narasi Literasi & STEAM',
    'Narasi Kokurikuler',
    'Catatan Wali Kelas',
    'Tanggapan Orang Tua',
    'Item Belum Lengkap',
  ];

  const rows = records.map((rec, index) => {
    const { input, draft } = rec;
    return [
      index + 1,
      input.id,
      input.updatedAt,
      input.namaMurid,
      input.nomorInduk,
      input.kelompokUsia,
      input.usiaPenilaian,
      input.semesterTahunAjaran,
      input.waliKelas,
      input.nipWaliKelas ?? '',
      input.jabatanKepalaSatuan ?? 'Kepala UPTD SPNF SKB Kabupaten Gianyar',
      input.kepalaSatuan,
      input.nipKepalaSatuan ?? '',
      input.tanggalRapor,
      input.pertumbuhan.beratBadan,
      input.pertumbuhan.tinggiBadan,
      input.pertumbuhan.lingkarKepala,
      input.kehadiran.sakit,
      input.kehadiran.izin,
      input.kehadiran.tanpaKeterangan,
      draft ? 'Narasi Tersusun' : 'Catatan Observasi',
      input.fotoDokumentasi.length,
      input.obsAgamaBudiPekerti,
      input.obsJatiDiri,
      input.obsLiterasiSteam,
      input.obsKokurikuler,
      input.catatanTambahanGuru,
      draft?.ringkasanProfil || '',
      formatCpBlock(draft?.nilaiAgamaBudiPekerti),
      formatCpBlock(draft?.jatiDiri),
      formatCpBlock(draft?.literasiSteam),
      draft?.kokurikuler || '',
      draft?.catatanWaliKelas || '',
      input.tanggapanOrangTua ?? '',
      draft?.daftarBelumLengkap?.join('; ') || '',
    ]
      .map(sanitizeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerFileDownload(blob, `Arsip_Rapor_KB_SKB_Gianyar_${formatDateStamp()}.csv`);
}

export function downloadArchiveJson(records: SavedStudentRecord[]): void {
  const payload = {
    satuan: 'UPTD SPNF SKB Kabupaten Gianyar',
    exportedAt: new Date().toISOString(),
    totalRecords: records.length,
    records,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerFileDownload(blob, `Cadangan_Arsip_Rapor_KB_SKB_Gianyar_${formatDateStamp()}.json`);
}

export async function parseArchiveJsonFile(file: File): Promise<SavedStudentRecord[]> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Berkas JSON tidak valid atau rusak.');
  }

  const candidateList = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown }).records)
    ? (parsed as { records: unknown[] }).records
    : null;

  if (!candidateList || candidateList.length === 0) {
    throw new Error('Berkas cadangan tidak berisi daftar arsip murid.');
  }

  const asStr = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
  const validRecords: SavedStudentRecord[] = [];
  for (const item of candidateList) {
    if (
      item &&
      typeof item === 'object' &&
      'input' in item &&
      item.input &&
      typeof item.input === 'object' &&
      typeof (item.input as { id?: unknown }).id === 'string'
    ) {
      const rawIn = item.input as Record<string, unknown>;
      const rawPertumbuhan =
        rawIn.pertumbuhan && typeof rawIn.pertumbuhan === 'object'
          ? (rawIn.pertumbuhan as Record<string, unknown>)
          : {};
      const rawKehadiran =
        rawIn.kehadiran && typeof rawIn.kehadiran === 'object'
          ? (rawIn.kehadiran as Record<string, unknown>)
          : {};
      const rawFoto = Array.isArray(rawIn.fotoDokumentasi) ? rawIn.fotoDokumentasi : [];

      validRecords.push({
        input: {
          id: asStr(rawIn.id, `murid-${Date.now()}`),
          updatedAt: asStr(rawIn.updatedAt, new Date().toISOString()),
          namaMurid: asStr(rawIn.namaMurid),
          nomorInduk: asStr(rawIn.nomorInduk),
          kelompokUsia: asStr(rawIn.kelompokUsia, 'KB (Kelompok Bermain · Usia 2–4 Tahun)'),
          usiaPenilaian: asStr(rawIn.usiaPenilaian),
          semesterTahunAjaran: asStr(rawIn.semesterTahunAjaran),
          waliKelas: asStr(rawIn.waliKelas),
          nipWaliKelas: asStr(rawIn.nipWaliKelas),
          jabatanKepalaSatuan: asStr(
            rawIn.jabatanKepalaSatuan,
            'Kepala UPTD SPNF SKB Kabupaten Gianyar'
          ),
          kepalaSatuan: asStr(rawIn.kepalaSatuan),
          nipKepalaSatuan: asStr(rawIn.nipKepalaSatuan),
          tanggalRapor: asStr(rawIn.tanggalRapor),
          obsAgamaBudiPekerti: asStr(rawIn.obsAgamaBudiPekerti),
          obsJatiDiri: asStr(rawIn.obsJatiDiri),
          obsLiterasiSteam: asStr(rawIn.obsLiterasiSteam),
          obsKokurikuler: asStr(rawIn.obsKokurikuler),
          catatanTambahanGuru: asStr(rawIn.catatanTambahanGuru),
          tanggapanOrangTua: asStr(rawIn.tanggapanOrangTua),
          pertumbuhan: {
            beratBadan: asStr(rawPertumbuhan.beratBadan),
            tinggiBadan: asStr(rawPertumbuhan.tinggiBadan),
            lingkarKepala: asStr(rawPertumbuhan.lingkarKepala),
          },
          kehadiran: {
            sakit: asStr(rawKehadiran.sakit),
            izin: asStr(rawKehadiran.izin),
            tanpaKeterangan: asStr(rawKehadiran.tanpaKeterangan),
          },
          fotoDokumentasi: rawFoto.filter(
            (f): f is SavedStudentRecord['input']['fotoDokumentasi'][number] =>
              Boolean(f && typeof f === 'object' && typeof (f as { dataUrl?: unknown }).dataUrl === 'string')
          ),
        },
        draft:
          'draft' in item && item.draft && typeof item.draft === 'object'
            ? (item.draft as SavedStudentRecord['draft'])
            : null,
      });
    }
  }

  if (validRecords.length === 0) {
    throw new Error('Format data murid pada berkas cadangan tidak dikenali.');
  }

  return validRecords;
}
