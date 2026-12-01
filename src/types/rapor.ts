export interface FotoDokumentasi {
  id: string;
  dataUrl: string;
  caption: string;
  elemen: 'Nilai Agama & Budi Pekerti' | 'Jati Diri' | 'Literasi & STEAM' | 'Kokurikuler';
  driveFileId?: string;
  driveWebViewLink?: string;
}

export interface StudentObservationInput {
  id: string;
  updatedAt: string;
  namaMurid: string;
  nomorInduk: string;
  kelompokUsia: string;
  usiaPenilaian: string;
  semesterTahunAjaran: string;
  waliKelas: string;
  nipWaliKelas: string;
  jabatanKepalaSatuan: string;
  kepalaSatuan: string;
  nipKepalaSatuan: string;
  tanggalRapor: string;
  obsAgamaBudiPekerti: string;
  obsJatiDiri: string;
  obsLiterasiSteam: string;
  obsKokurikuler: string;
  catatanTambahanGuru: string;
  tanggapanOrangTua: string;
  pertumbuhan: {
    beratBadan: string;
    tinggiBadan: string;
    lingkarKepala: string;
  };
  kehadiran: {
    sakit: string;
    izin: string;
    tanpaKeterangan: string;
  };
  fotoDokumentasi: FotoDokumentasi[];
}

export interface ClassDefaults {
  kelompokUsia: string;
  semesterTahunAjaran: string;
  waliKelas: string;
  nipWaliKelas: string;
  jabatanKepalaSatuan: string;
  kepalaSatuan: string;
  nipKepalaSatuan: string;
  tanggalRapor: string;
}

export interface CpElementNarrative {
  kemampuanBerkembang: string;
  buktiNyata: string;
  rencanaDukunganGuru: string;
  saranOrangTua: string;
}

export interface RaporDraft {
  ringkasanProfil: string;
  nilaiAgamaBudiPekerti: CpElementNarrative;
  jatiDiri: CpElementNarrative;
  literasiSteam: CpElementNarrative;
  kokurikuler: string;
  catatanWaliKelas: string;
  daftarBelumLengkap: string[];
}

export type NarrativeAlign = 'justify' | 'left';
export type RaporBackgroundMode = 'doodle' | 'plain';

export interface SavedStudentRecord {
  input: StudentObservationInput;
  draft: RaporDraft | null;
}
