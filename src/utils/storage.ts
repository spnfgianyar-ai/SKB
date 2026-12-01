import type { ClassDefaults, SavedStudentRecord } from '../types/rapor';
import {
  DEFAULT_CLASS_SETTINGS,
  SAMPLE_COMPLETE_DRAFT,
  SAMPLE_COMPLETE_GIANYAR,
  SAMPLE_PARTIAL_GIANYAR,
} from '../data/sampleObservations';

const STORAGE_KEY = 'skb_gianyar_rapor_kb_records_v1';
const CLASS_DEFAULTS_KEY = 'skb_gianyar_rapor_kb_class_defaults_v1';

export function loadClassDefaults(): ClassDefaults {
  try {
    const raw = window.localStorage.getItem(CLASS_DEFAULTS_KEY);
    if (!raw) return DEFAULT_CLASS_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClassDefaults>;
    return {
      kelompokUsia:
        typeof parsed.kelompokUsia === 'string' && parsed.kelompokUsia.trim()
          ? parsed.kelompokUsia
          : DEFAULT_CLASS_SETTINGS.kelompokUsia,
      semesterTahunAjaran:
        typeof parsed.semesterTahunAjaran === 'string' && parsed.semesterTahunAjaran.trim()
          ? parsed.semesterTahunAjaran
          : DEFAULT_CLASS_SETTINGS.semesterTahunAjaran,
      waliKelas: typeof parsed.waliKelas === 'string' ? parsed.waliKelas : '',
      nipWaliKelas: typeof parsed.nipWaliKelas === 'string' ? parsed.nipWaliKelas : '',
      jabatanKepalaSatuan:
        typeof parsed.jabatanKepalaSatuan === 'string' && parsed.jabatanKepalaSatuan.trim()
          ? parsed.jabatanKepalaSatuan
          : DEFAULT_CLASS_SETTINGS.jabatanKepalaSatuan,
      kepalaSatuan: typeof parsed.kepalaSatuan === 'string' ? parsed.kepalaSatuan : '',
      nipKepalaSatuan:
        typeof parsed.nipKepalaSatuan === 'string' ? parsed.nipKepalaSatuan : '',
      tanggalRapor:
        typeof parsed.tanggalRapor === 'string' && parsed.tanggalRapor.trim()
          ? parsed.tanggalRapor
          : DEFAULT_CLASS_SETTINGS.tanggalRapor,
    };
  } catch {
    return DEFAULT_CLASS_SETTINGS;
  }
}

export function persistClassDefaults(defaults: ClassDefaults): void {
  try {
    window.localStorage.setItem(CLASS_DEFAULTS_KEY, JSON.stringify(defaults));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSavedRecords(): SavedStudentRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return [
        { input: SAMPLE_COMPLETE_GIANYAR, draft: SAMPLE_COMPLETE_DRAFT },
        { input: SAMPLE_PARTIAL_GIANYAR, draft: null },
      ];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [
        { input: SAMPLE_COMPLETE_GIANYAR, draft: SAMPLE_COMPLETE_DRAFT },
        { input: SAMPLE_PARTIAL_GIANYAR, draft: null },
      ];
    }
    return (parsed as SavedStudentRecord[]).map((rec) => ({
      ...rec,
      input: {
        ...rec.input,
        nipWaliKelas:
          typeof rec?.input?.nipWaliKelas === 'string' ? rec.input.nipWaliKelas : '',
        jabatanKepalaSatuan:
          typeof rec?.input?.jabatanKepalaSatuan === 'string'
            ? rec.input.jabatanKepalaSatuan
            : 'Kepala UPTD SPNF SKB Kabupaten Gianyar',
        nipKepalaSatuan:
          typeof rec?.input?.nipKepalaSatuan === 'string'
            ? rec.input.nipKepalaSatuan
            : '',
        tanggapanOrangTua:
          typeof rec?.input?.tanggapanOrangTua === 'string'
            ? rec.input.tanggapanOrangTua
            : '',
      },
    }));
  } catch {
    return [
      { input: SAMPLE_COMPLETE_GIANYAR, draft: SAMPLE_COMPLETE_DRAFT },
      { input: SAMPLE_PARTIAL_GIANYAR, draft: null },
    ];
  }
}

export function persistSavedRecords(records: SavedStudentRecord[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function compressImageFile(file: File, maxDimension = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}
