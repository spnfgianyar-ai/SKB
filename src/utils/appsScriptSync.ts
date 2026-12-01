import type {
  ClassDefaults,
  FotoDokumentasi,
  RaporDraft,
  SavedStudentRecord,
  StudentObservationInput,
} from '../types/rapor';
import { DEFAULT_CLASS_SETTINGS } from '../data/sampleObservations';

export interface WorkspaceResources {
  spreadsheetName?: string;
  spreadsheetUrl: string;
  photoFolderUrl: string;
}

export const APPS_SCRIPT_CODE = `// Tempel kode ini di Google Sheets > Ekstensi > Apps Script
// Lalu klik: Terapkan (Deploy) > Deployment baru > Jenis: Aplikasi Web
// Jalankan sebagai: Saya | Yang memiliki akses: Siapa saja (Anyone)

const TAB_MURID = 'DataMuridRapor';
const TAB_KELAS = 'PengaturanKelas';
const NAMA_FOLDER_FOTO = 'Foto Dokumentasi Anak';

const HEADER_MURID = [
  'ID Murid', 'Diperbarui Pada', 'Nama Murid', 'Nomor Induk', 'Usia Penilaian',
  'Kelompok Usia', 'Semester / TA', 'Wali Kelas', 'Jabatan Kepala Satuan',
  'Nama Kepala Satuan', 'Tanggal Rapor', 'Obs. Agama & Budi Pekerti',
  'Obs. Jati Diri', 'Obs. Literasi & STEAM', 'Obs. Kokurikuler',
  'Catatan Tambahan Guru', 'Tanggapan Orang Tua', 'Berat Badan (kg)',
  'Tinggi Badan (cm)', 'Lingkar Kepala (cm)', 'Sakit (hari)',
  'Izin (hari)', 'Tanpa Keterangan (hari)', 'Foto Drive (JSON)', 'Draf Narasi Rapor (JSON)',
  'NIP Wali Kelas', 'NIP Kepala Satuan'
];

const HEADER_KELAS = [
  'Kelompok Usia', 'Semester / Tahun Ajaran', 'Wali Kelas',
  'Jabatan Kepala Satuan', 'Nama Kepala Satuan', 'Tanggal Rapor', 'Diperbarui Pada',
  'NIP Wali Kelas', 'NIP Kepala Satuan'
];

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateFolderFoto(ss) {
  let parentFolder = DriveApp.getRootFolder();
  try {
    const parents = DriveApp.getFileById(ss.getId()).getParents();
    if (parents.hasNext()) parentFolder = parents.next();
  } catch (e) {}

  const existing = parentFolder.getFoldersByName(NAMA_FOLDER_FOTO);
  if (existing.hasNext()) return existing.next();
  return parentFolder.createFolder(NAMA_FOLDER_FOTO);
}

function ensureTabs(ss) {
  let sheetMurid = ss.getSheetByName(TAB_MURID);
  if (!sheetMurid) sheetMurid = ss.insertSheet(TAB_MURID);

  let sheetKelas = ss.getSheetByName(TAB_KELAS);
  if (!sheetKelas) sheetKelas = ss.insertSheet(TAB_KELAS);

  return { sheetMurid, sheetKelas };
}

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const folder = getOrCreateFolderFoto(ss);
    const action = (e && e.parameter && e.parameter.action) || 'ping';

    if (action === 'ping') {
      ensureTabs(ss);
      return jsonOut({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        photoFolderUrl: folder.getUrl()
      });
    }

    if (action === 'photo') {
      const fileId = e && e.parameter && e.parameter.fileId;
      if (!fileId) return jsonOut({ ok: false, error: 'fileId kosong.' });
      const file = DriveApp.getFileById(fileId);
      const blob = file.getBlob();
      const mime = blob.getContentType() || 'image/jpeg';
      const b64 = Utilities.base64Encode(blob.getBytes());
      return jsonOut({ ok: true, dataUrl: 'data:' + mime + ';base64,' + b64 });
    }

    if (action === 'load') {
      const { sheetMurid, sheetKelas } = ensureTabs(ss);
      const muridVals = sheetMurid.getDataRange().getValues();
      const kelasVals = sheetKelas.getDataRange().getValues();

      const studentRows = muridVals.length > 1 ? muridVals.slice(1) : [];
      const settingsRow = kelasVals.length > 1 ? kelasVals[1] : [];

      return jsonOut({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        photoFolderUrl: folder.getUrl(),
        studentRows: studentRows,
        settingsRow: settingsRow
      });
    }

    return jsonOut({ ok: false, error: 'Aksi GET tidak dikenal.' });
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const folder = getOrCreateFolderFoto(ss);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = body.action;

    if (action === 'uploadPhoto') {
      const foto = body.foto || {};
      const studentName = String(body.studentName || 'Murid_KB')
        .replace(/[^a-zA-Z0-9\\s_-]/g, '').trim().replace(/\\s+/g, '_') || 'Murid_KB';
      const parts = String(foto.dataUrl || '').split(',');
      if (parts.length < 2) return jsonOut({ ok: false, error: 'Data gambar tidak valid.' });
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const ext = mime.indexOf('png') >= 0 ? 'png' : 'jpg';
      const bytes = Utilities.base64Decode(parts[1]);
      const blob = Utilities.newBlob(bytes, mime, 'Foto_' + studentName + '_' + (foto.id || Date.now()) + '.' + ext);
      const file = folder.createFile(blob);
      if (foto.elemen || foto.caption) {
        file.setDescription((foto.elemen || '') + (foto.caption ? ' - ' + foto.caption : ''));
      }
      return jsonOut({
        ok: true,
        driveFileId: file.getId(),
        driveWebViewLink: file.getUrl(),
        spreadsheetUrl: ss.getUrl(),
        photoFolderUrl: folder.getUrl()
      });
    }

    if (action === 'deletePhoto') {
      const fileId = body.fileId;
      if (fileId) {
        try { DriveApp.getFileById(fileId).setTrashed(true); } catch (err) {}
      }
      return jsonOut({ ok: true });
    }

    if (action === 'save') {
      const { sheetMurid, sheetKelas } = ensureTabs(ss);
      const records = Array.isArray(body.records) ? body.records : [];
      const defaults = body.classDefaults || {};

      const rowsMurid = [HEADER_MURID];
      for (var i = 0; i < records.length; i++) {
        var rec = records[i] || {};
        var inp = rec.input || {};
        var pert = inp.pertumbuhan || {};
        var had = inp.kehadiran || {};
        var fotos = Array.isArray(inp.fotoDokumentasi) ? inp.fotoDokumentasi : [];
        var fotoMeta = fotos.map(function(f) {
          return {
            id: f.id,
            caption: f.caption || '',
            elemen: f.elemen || 'Literasi & STEAM',
            driveFileId: f.driveFileId || '',
            driveWebViewLink: f.driveWebViewLink || ''
          };
        });
        rowsMurid.push([
          inp.id || '', inp.updatedAt || '', inp.namaMurid || '', inp.nomorInduk || '',
          inp.usiaPenilaian || '', inp.kelompokUsia || '', inp.semesterTahunAjaran || '',
          inp.waliKelas || '', inp.jabatanKepalaSatuan || '', inp.kepalaSatuan || '',
          inp.tanggalRapor || '', inp.obsAgamaBudiPekerti || '', inp.obsJatiDiri || '',
          inp.obsLiterasiSteam || '', inp.obsKokurikuler || '', inp.catatanTambahanGuru || '',
          inp.tanggapanOrangTua || '', pert.beratBadan || '', pert.tinggiBadan || '',
          pert.lingkarKepala || '', had.sakit || '', had.izin || '', had.tanpaKeterangan || '',
          JSON.stringify(fotoMeta), rec.draft ? JSON.stringify(rec.draft) : '',
          inp.nipWaliKelas || '', inp.nipKepalaSatuan || ''
        ]);
      }

      sheetMurid.clearContents();
      sheetMurid.getRange(1, 1, rowsMurid.length, HEADER_MURID.length).setValues(rowsMurid);

      var rowsKelas = [
        HEADER_KELAS,
        [
          defaults.kelompokUsia || '', defaults.semesterTahunAjaran || '',
          defaults.waliKelas || '', defaults.jabatanKepalaSatuan || '',
          defaults.kepalaSatuan || '', defaults.tanggalRapor || '', new Date().toISOString(),
          defaults.nipWaliKelas || '', defaults.nipKepalaSatuan || ''
        ]
      ];
      sheetKelas.clearContents();
      sheetKelas.getRange(1, 1, rowsKelas.length, HEADER_KELAS.length).setValues(rowsKelas);

      return jsonOut({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        photoFolderUrl: folder.getUrl(),
        savedCount: records.length
      });
    }

    return jsonOut({ ok: false, error: 'Aksi POST tidak dikenal.' });
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  } finally {
    lock.releaseLock();
  }
}`;

export function validateAppsScriptUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Mohon masukkan URL Web App Google Apps Script terlebih dahulu.');
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Format URL tidak valid. Pastikan dimulai dengan https://script.google.com/macros/...');
  }
  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname !== 'script.google.com' ||
    !parsed.pathname.startsWith('/macros/') ||
    !parsed.pathname.endsWith('/exec')
  ) {
    throw new Error(
      'URL harus berupa tautan Web App Google Apps Script resmi berakhiran /exec (https://script.google.com/macros/s/.../exec).'
    );
  }
  return parsed.toString();
}

export function sanitizeGoogleWorkspaceUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'docs.google.com' || parsed.hostname === 'drive.google.com')
    ) {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

async function callAppsScriptGet<T>(webAppUrl: string, params: Record<string, string>): Promise<T> {
  const safeBase = validateAppsScriptUrl(webAppUrl);
  const url = new URL(safeBase);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(
      `Gagal menghubungi Web App Apps Script (HTTP ${res.status}). Pastikan akses Web App disetel ke "Siapa saja / Anyone".`
    );
  }
  const data = (await res.json()) as T & { ok?: boolean; error?: string };
  if (data.ok === false) {
    throw new Error(data.error || 'Terjadi kesalahan pada Google Apps Script.');
  }
  return data;
}

async function callAppsScriptPost<T>(webAppUrl: string, payload: unknown): Promise<T> {
  const safeBase = validateAppsScriptUrl(webAppUrl);
  const res = await fetch(safeBase, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(
      `Gagal mengirim data ke Web App Apps Script (HTTP ${res.status}). Pastikan Deployment terbaru sudah aktif.`
    );
  }
  const data = (await res.json()) as T & { ok?: boolean; error?: string };
  if (data.ok === false) {
    throw new Error(data.error || 'Terjadi kesalahan saat menyimpan ke Google Apps Script.');
  }
  return data;
}

export async function pingAppsScriptConnection(
  webAppUrl: string
): Promise<WorkspaceResources> {
  const data = await callAppsScriptGet<{
    spreadsheetName?: string;
    spreadsheetUrl?: string;
    photoFolderUrl?: string;
  }>(webAppUrl, { action: 'ping' });

  return {
    spreadsheetName: data.spreadsheetName || 'Google Sheets Rapor KB',
    spreadsheetUrl: sanitizeGoogleWorkspaceUrl(data.spreadsheetUrl),
    photoFolderUrl: sanitizeGoogleWorkspaceUrl(data.photoFolderUrl),
  };
}

export async function saveDatabaseViaAppsScript(
  webAppUrl: string,
  records: SavedStudentRecord[],
  classDefaults: ClassDefaults
): Promise<{
  resources: WorkspaceResources;
  updatedRecords: SavedStudentRecord[];
  uploadedPhotoCount: number;
}> {
  let uploadedPhotoCount = 0;
  let lastSpreadsheetUrl = '';
  let lastPhotoFolderUrl = '';
  const updatedRecords: SavedStudentRecord[] = [];

  // Upload pending photos one-by-one to Google Drive via Apps Script
  for (const rec of records) {
    const nextPhotos: FotoDokumentasi[] = [];
    for (const foto of rec.input.fotoDokumentasi) {
      if (!foto.driveFileId && foto.dataUrl.startsWith('data:image/')) {
        const upRes = await callAppsScriptPost<{
          driveFileId?: string;
          driveWebViewLink?: string;
          spreadsheetUrl?: string;
          photoFolderUrl?: string;
        }>(webAppUrl, {
          action: 'uploadPhoto',
          studentName: rec.input.namaMurid,
          foto: {
            id: foto.id,
            caption: foto.caption,
            elemen: foto.elemen,
            dataUrl: foto.dataUrl,
          },
        });
        uploadedPhotoCount += 1;
        if (upRes.spreadsheetUrl) lastSpreadsheetUrl = upRes.spreadsheetUrl;
        if (upRes.photoFolderUrl) lastPhotoFolderUrl = upRes.photoFolderUrl;

        nextPhotos.push({
          ...foto,
          driveFileId: upRes.driveFileId,
          driveWebViewLink: sanitizeGoogleWorkspaceUrl(upRes.driveWebViewLink),
        });
      } else {
        nextPhotos.push(foto);
      }
    }
    updatedRecords.push({
      ...rec,
      input: {
        ...rec.input,
        fotoDokumentasi: nextPhotos,
      },
    });
  }

  // Strip base64 dataUrl before sending rows to Google Sheets (Sheets cells store Drive file IDs)
  const lightweightRecords = updatedRecords.map((rec) => ({
    draft: rec.draft,
    input: {
      ...rec.input,
      fotoDokumentasi: rec.input.fotoDokumentasi.map((f) => ({
        id: f.id,
        caption: f.caption,
        elemen: f.elemen,
        driveFileId: f.driveFileId,
        driveWebViewLink: f.driveWebViewLink,
      })),
    },
  }));

  const saveRes = await callAppsScriptPost<{
    spreadsheetName?: string;
    spreadsheetUrl?: string;
    photoFolderUrl?: string;
  }>(webAppUrl, {
    action: 'save',
    records: lightweightRecords,
    classDefaults,
  });

  return {
    resources: {
      spreadsheetName: saveRes.spreadsheetName || 'Google Sheets Rapor KB',
      spreadsheetUrl: sanitizeGoogleWorkspaceUrl(
        saveRes.spreadsheetUrl || lastSpreadsheetUrl
      ),
      photoFolderUrl: sanitizeGoogleWorkspaceUrl(
        saveRes.photoFolderUrl || lastPhotoFolderUrl
      ),
    },
    updatedRecords,
    uploadedPhotoCount,
  };
}

interface StoredPhotoMeta {
  id: string;
  caption: string;
  elemen: FotoDokumentasi['elemen'];
  driveFileId?: string;
  driveWebViewLink?: string;
}

export async function loadDatabaseViaAppsScript(
  webAppUrl: string,
  localRecordsForPhotoCache: SavedStudentRecord[]
): Promise<{
  resources: WorkspaceResources;
  records: SavedStudentRecord[];
  classDefaults: ClassDefaults;
}> {
  const localPhotoCache = new Map<string, string>();
  for (const rec of localRecordsForPhotoCache) {
    for (const foto of rec.input.fotoDokumentasi) {
      if (foto.dataUrl.startsWith('data:image/')) {
        if (foto.driveFileId) localPhotoCache.set(foto.driveFileId, foto.dataUrl);
        localPhotoCache.set(foto.id, foto.dataUrl);
      }
    }
  }

  const loadRes = await callAppsScriptGet<{
    spreadsheetName?: string;
    spreadsheetUrl?: string;
    photoFolderUrl?: string;
    studentRows?: unknown[][];
    settingsRow?: unknown[];
  }>(webAppUrl, { action: 'load' });

  const settingsRow = (loadRes.settingsRow ?? []).map((c) =>
    c == null ? '' : String(c)
  );
  const classDefaults: ClassDefaults = {
    kelompokUsia: settingsRow[0] || DEFAULT_CLASS_SETTINGS.kelompokUsia,
    semesterTahunAjaran:
      settingsRow[1] || DEFAULT_CLASS_SETTINGS.semesterTahunAjaran,
    waliKelas: settingsRow[2] || '',
    nipWaliKelas: settingsRow[7] || '',
    jabatanKepalaSatuan:
      settingsRow[3] || DEFAULT_CLASS_SETTINGS.jabatanKepalaSatuan,
    kepalaSatuan: settingsRow[4] || '',
    nipKepalaSatuan: settingsRow[8] || '',
    tanggalRapor: settingsRow[5] || DEFAULT_CLASS_SETTINGS.tanggalRapor,
  };

  const records: SavedStudentRecord[] = [];
  const studentRows = loadRes.studentRows ?? [];
  for (const rawRow of studentRows) {
    const row = rawRow.map((c) => (c == null ? '' : String(c)));
    const id = row[0]?.trim();
    if (!id) continue;

    let photoMetaList: StoredPhotoMeta[] = [];
    if (row[23]) {
      try {
        const parsed = JSON.parse(row[23]);
        if (Array.isArray(parsed)) photoMetaList = parsed;
      } catch {
        photoMetaList = [];
      }
    }

    const fotoDokumentasi: FotoDokumentasi[] = [];
    for (const meta of photoMetaList) {
      let dataUrl =
        (meta.driveFileId ? localPhotoCache.get(meta.driveFileId) : undefined) ||
        localPhotoCache.get(meta.id) ||
        '';
      if (!dataUrl && meta.driveFileId) {
        try {
          const photoRes = await callAppsScriptGet<{ dataUrl?: string }>(webAppUrl, {
            action: 'photo',
            fileId: meta.driveFileId,
          });
          if (photoRes.dataUrl && photoRes.dataUrl.startsWith('data:image/')) {
            dataUrl = photoRes.dataUrl;
          }
        } catch {
          // keep metadata even if photo could not be fetched
        }
      }
      if (dataUrl || meta.driveFileId) {
        fotoDokumentasi.push({
          id: meta.id,
          dataUrl,
          caption: meta.caption || '',
          elemen: meta.elemen || 'Literasi & STEAM',
          driveFileId: meta.driveFileId,
          driveWebViewLink: sanitizeGoogleWorkspaceUrl(meta.driveWebViewLink),
        });
      }
    }

    let draft: RaporDraft | null = null;
    if (row[24]) {
      try {
        draft = JSON.parse(row[24]) as RaporDraft;
      } catch {
        draft = null;
      }
    }

    const input: StudentObservationInput = {
      id,
      updatedAt: row[1] || new Date().toISOString(),
      namaMurid: row[2] || '',
      nomorInduk: row[3] || '',
      usiaPenilaian: row[4] || '',
      kelompokUsia: row[5] || classDefaults.kelompokUsia,
      semesterTahunAjaran: row[6] || classDefaults.semesterTahunAjaran,
      waliKelas: row[7] || classDefaults.waliKelas,
      nipWaliKelas: row[25] || classDefaults.nipWaliKelas,
      jabatanKepalaSatuan: row[8] || classDefaults.jabatanKepalaSatuan,
      kepalaSatuan: row[9] || classDefaults.kepalaSatuan,
      nipKepalaSatuan: row[26] || classDefaults.nipKepalaSatuan,
      tanggalRapor: row[10] || classDefaults.tanggalRapor,
      obsAgamaBudiPekerti: row[11] || '',
      obsJatiDiri: row[12] || '',
      obsLiterasiSteam: row[13] || '',
      obsKokurikuler: row[14] || '',
      catatanTambahanGuru: row[15] || '',
      tanggapanOrangTua: row[16] || '',
      pertumbuhan: {
        beratBadan: row[17] || '',
        tinggiBadan: row[18] || '',
        lingkarKepala: row[19] || '',
      },
      kehadiran: {
        sakit: row[20] || '',
        izin: row[21] || '',
        tanpaKeterangan: row[22] || '',
      },
      fotoDokumentasi,
    };

    records.push({ input, draft });
  }

  return {
    resources: {
      spreadsheetName: loadRes.spreadsheetName || 'Google Sheets Rapor KB',
      spreadsheetUrl: sanitizeGoogleWorkspaceUrl(loadRes.spreadsheetUrl),
      photoFolderUrl: sanitizeGoogleWorkspaceUrl(loadRes.photoFolderUrl),
    },
    records,
    classDefaults,
  };
}

export async function deletePhotoViaAppsScript(
  webAppUrl: string,
  driveFileId: string
): Promise<void> {
  await callAppsScriptPost(webAppUrl, {
    action: 'deletePhoto',
    fileId: driveFileId,
  });
}
