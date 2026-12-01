import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  Columns2,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ConfirmDialogModal,
  type ConfirmDialogState,
} from './components/ConfirmDialogModal';
import { GoogleWorkspacePanel } from './components/GoogleWorkspacePanel';
import { ObservationForm } from './components/ObservationForm';
import { RaporPreview } from './components/RaporPreview';
import {
  createEmptyObservation,
  INSTITUTION_INFO,
  SAMPLE_COMPLETE_DRAFT,
  SAMPLE_COMPLETE_GIANYAR,
  SAMPLE_PARTIAL_GIANYAR,
} from './data/sampleObservations';
import type {
  ClassDefaults,
  FotoDokumentasi,
  NarrativeAlign,
  RaporBackgroundMode,
  RaporDraft,
  SavedStudentRecord,
  StudentObservationInput,
} from './types/rapor';
import {
  downloadArchiveCsv,
  downloadArchiveJson,
  parseArchiveJsonFile,
} from './utils/archiveExport';
import {
  deletePhotoViaAppsScript,
  loadDatabaseViaAppsScript,
  pingAppsScriptConnection,
  saveDatabaseViaAppsScript,
  validateAppsScriptUrl,
  type WorkspaceResources,
} from './utils/appsScriptSync';
import {
  buildLiveDraftFromObservation,
  composeRaporDraftLocally,
  syncDraftWithInputChange,
} from './utils/liveDraft';
import {
  loadClassDefaults,
  loadSavedRecords,
  persistClassDefaults,
  persistSavedRecords,
} from './utils/storage';

const HERO_IMAGE_URL = './assets/aistudio/2026_07_14_15_26_26_IMG_4151_6318b3af.JPG';
const EMBLEM_IMAGE_URL = './assets/aistudio/image_cca7e989.png';

type LayoutMode = 'split' | 'form' | 'preview';
type ArchiveStatusFilter = 'all' | 'draft' | 'obs';

function extractClassDefaults(input: StudentObservationInput): ClassDefaults {
  return {
    kelompokUsia: input.kelompokUsia,
    semesterTahunAjaran: input.semesterTahunAjaran,
    waliKelas: input.waliKelas,
    nipWaliKelas: input.nipWaliKelas,
    jabatanKepalaSatuan: input.jabatanKepalaSatuan,
    kepalaSatuan: input.kepalaSatuan,
    nipKepalaSatuan: input.nipKepalaSatuan,
    tanggalRapor: input.tanggalRapor,
  };
}

const ALIGN_STORAGE_KEY = 'kb_skb_gianyar_narrative_align';
const BG_MODE_STORAGE_KEY = 'kb_skb_gianyar_bg_mode';
const APPS_SCRIPT_URL_KEY = 'kb_skb_gianyar_apps_script_url';

export default function App() {
  const [initialRecords] = useState<SavedStudentRecord[]>(() => loadSavedRecords());
  const [records, setRecords] = useState<SavedStudentRecord[]>(initialRecords);
  const [classDefaults, setClassDefaults] = useState<ClassDefaults>(() =>
    loadClassDefaults()
  );
  const [narrativeAlign, setNarrativeAlign] = useState<NarrativeAlign>(() => {
    try {
      const saved = window.localStorage.getItem(ALIGN_STORAGE_KEY);
      return saved === 'left' ? 'left' : 'justify';
    } catch {
      return 'justify';
    }
  });
  const [backgroundMode, setBackgroundMode] = useState<RaporBackgroundMode>(() => {
    try {
      const saved = window.localStorage.getItem(BG_MODE_STORAGE_KEY);
      return saved === 'plain' ? 'plain' : 'doodle';
    } catch {
      return 'doodle';
    }
  });
  const [activeInput, setActiveInput] = useState<StudentObservationInput>(
    () => initialRecords[0]?.input ?? SAMPLE_COMPLETE_GIANYAR
  );
  const [activeDraft, setActiveDraft] = useState<RaporDraft | null>(
    () => initialRecords[0]?.draft ?? SAMPLE_COMPLETE_DRAFT
  );
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('split');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingAllPdf, setIsExportingAllPdf] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [saveStatusMessage, setSaveStatusMessage] = useState<string | null>(null);
  const [archiveNotice, setArchiveNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [exportingRowId, setExportingRowId] = useState<string | null>(null);
  const [archiveSearchQuery, setArchiveSearchQuery] = useState('');
  const [archiveStatusFilter, setArchiveStatusFilter] =
    useState<ArchiveStatusFilter>('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const archiveFileInputRef = useRef<HTMLInputElement | null>(null);

  // Google Sheets & Drive via Google Apps Script Web App (Zero Cloud API)
  const [webAppUrl, setWebAppUrl] = useState<string>(() => {
    try {
      return window.localStorage.getItem(APPS_SCRIPT_URL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isConnected, setIsConnected] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [isLoadingFromCloud, setIsLoadingFromCloud] = useState(false);
  const [workspaceResources, setWorkspaceResources] =
    useState<WorkspaceResources | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudStatusMessage, setCloudStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [isConfirmProcessing, setIsConfirmProcessing] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(ALIGN_STORAGE_KEY, narrativeAlign);
    } catch {
      // ignore storage failure
    }
  }, [narrativeAlign]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BG_MODE_STORAGE_KEY, backgroundMode);
    } catch {
      // ignore storage failure
    }
  }, [backgroundMode]);

  useEffect(() => {
    if (!webAppUrl) return;
    let cancelled = false;
    setIsTestingConnection(true);
    pingAppsScriptConnection(webAppUrl)
      .then((res) => {
        if (cancelled) return;
        setWorkspaceResources(res);
        setIsConnected(true);
      })
      .catch(() => {
        if (cancelled) return;
        setIsConnected(false);
      })
      .finally(() => {
        if (!cancelled) setIsTestingConnection(false);
      });
    return () => {
      cancelled = true;
    };
    // Verify saved Web App URL once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pendingLocalPhotoCount = records.reduce(
    (sum, rec) =>
      sum +
      rec.input.fotoDokumentasi.filter(
        (f) => !f.driveFileId && f.dataUrl.startsWith('data:image/')
      ).length,
    0
  );

  const normalizedArchiveSearch = archiveSearchQuery.trim().toLowerCase();
  const filteredRecords = records.filter((rec) => {
    const matchesSearch = !normalizedArchiveSearch
      ? true
      : (rec.input.namaMurid.trim() || 'Murid Tanpa Nama')
          .toLowerCase()
          .includes(normalizedArchiveSearch);
    const matchesStatus =
      archiveStatusFilter === 'all'
        ? true
        : archiveStatusFilter === 'draft'
        ? Boolean(rec.draft)
        : !rec.draft;
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    persistSavedRecords(records);
  }, [records]);

  const upsertRecord = (input: StudentObservationInput, draft: RaporDraft | null) => {
    setRecords((prev) => {
      const idx = prev.findIndex((r) => r.input.id === input.id);
      const entry: SavedStudentRecord = { input, draft };
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [entry, ...prev];
    });
  };

  const handleInputChange = (nextInput: StudentObservationInput) => {
    const syncedDraft = syncDraftWithInputChange(activeInput, nextInput, activeDraft);
    setActiveInput(nextInput);
    if (syncedDraft !== activeDraft) {
      setActiveDraft(syncedDraft);
    }
    const nextDefaults = extractClassDefaults(nextInput);
    setClassDefaults(nextDefaults);
    persistClassDefaults(nextDefaults);
    upsertRecord(nextInput, syncedDraft);
  };

  const handleApplyClassDefaultsToAll = () => {
    const nextDefaults = extractClassDefaults(activeInput);
    setClassDefaults(nextDefaults);
    persistClassDefaults(nextDefaults);
    const stamp = new Date().toISOString();
    setRecords((prev) =>
      prev.map((rec) => ({
        ...rec,
        input: {
          ...rec.input,
          ...nextDefaults,
          updatedAt: stamp,
        },
      }))
    );
    setSaveStatusMessage(
      'Identitas kelas, wali kelas & NIP, jabatan & nama/NIP kepala/Plt., serta tanggal rapor berhasil disinkronkan ke seluruh arsip murid.'
    );
    window.setTimeout(() => setSaveStatusMessage(null), 4500);
  };

  const handleSaveToArchive = () => {
    upsertRecord(activeInput, activeDraft);
    setSaveStatusMessage(
      `Draf atas nama "${activeInput.namaMurid.trim() || 'Murid Tanpa Nama'}" tersimpan pada arsip peramban.`
    );
    window.setTimeout(() => setSaveStatusMessage(null), 4000);
  };

  const handleGenerate = () => {
    setGenerationError(null);
    setSaveStatusMessage(null);
    setIsGenerating(true);

    try {
      const newDraft = composeRaporDraftLocally(activeInput);
      setActiveDraft(newDraft);
      upsertRecord(activeInput, newDraft);
      setSaveStatusMessage(
        'Draf narasi rapor berhasil disusun langsung di peramban (gratis tanpa server/API).'
      );
      window.setTimeout(() => setSaveStatusMessage(null), 4000);

      const previewEl = document.getElementById('pratinjau-rapor');
      if (previewEl && window.innerWidth < 1024) {
        previewEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      setGenerationError(
        err instanceof Error
          ? err.message
          : 'Gagal menyusun draf narasi rapor.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPdf = async () => {
    const draftToExport = activeDraft ?? buildLiveDraftFromObservation(activeInput);
    setIsExportingPdf(true);
    try {
      const { exportRaporToPdf } = await import('./utils/pdfExport');
      await exportRaporToPdf(
        activeInput,
        draftToExport,
        EMBLEM_IMAGE_URL,
        narrativeAlign,
        backgroundMode
      );
    } catch (err) {
      setGenerationError(
        err instanceof Error ? err.message : 'Gagal membuat file PDF rapor.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleSelectRecord = (rec: SavedStudentRecord) => {
    setGenerationError(null);
    setSaveStatusMessage(null);
    setActiveInput(rec.input);
    setActiveDraft(rec.draft);
    document
      .getElementById('input-observasi')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const removeRecordLocally = (id: string) => {
    setRecords((prev) => {
      const filtered = prev.filter((r) => r.input.id !== id);
      if (activeInput.id === id) {
        const fallback = filtered[0];
        if (fallback) {
          setActiveInput(fallback.input);
          setActiveDraft(fallback.draft);
        } else {
          setActiveInput(createEmptyObservation(undefined, classDefaults));
          setActiveDraft(null);
        }
      }
      return filtered;
    });
  };

  const handleDeleteRecord = (id: string) => {
    const target = records.find((r) => r.input.id === id);
    if (!target) return;
    const drivePhotos = target.input.fotoDokumentasi.filter((f) => f.driveFileId);

    if (drivePhotos.length > 0 && isConnected && webAppUrl) {
      setConfirmDialog({
        title: 'Hapus Murid & Foto di Google Drive?',
        description: `Data murid "${
          target.input.namaMurid.trim() || 'Murid Tanpa Nama'
        }" memiliki ${drivePhotos.length} foto dokumentasi yang tersimpan di Google Drive.`,
        details: [
          `Memindahkan ${drivePhotos.length} file foto di folder Google Drive "Foto Dokumentasi Anak" ke Sampah`,
          'Menghapus draf murid ini dari daftar arsip',
        ],
        confirmLabel: 'Ya, Hapus Murid & Foto',
        variant: 'danger',
        onConfirm: async () => {
          setIsConfirmProcessing(true);
          try {
            for (const foto of drivePhotos) {
              if (foto.driveFileId) {
                await deletePhotoViaAppsScript(webAppUrl, foto.driveFileId);
              }
            }
            removeRecordLocally(id);
            setCloudStatusMessage({
              type: 'success',
              text: `Data murid & ${drivePhotos.length} foto Drive berhasil dihapus. Klik "Simpan ke Google Sheets & Drive" untuk menyelaraskan spreadsheet.`,
            });
            setConfirmDialog(null);
          } catch (err) {
            setCloudStatusMessage({
              type: 'error',
              text:
                err instanceof Error
                  ? err.message
                  : 'Gagal menghapus foto dari Google Drive.',
            });
          } finally {
            setIsConfirmProcessing(false);
          }
        },
      });
      return;
    }

    removeRecordLocally(id);
  };

  const handleRequestRemovePhoto = (foto: FotoDokumentasi) => {
    if (!foto.driveFileId || !isConnected || !webAppUrl) {
      handleInputChange({
        ...activeInput,
        updatedAt: new Date().toISOString(),
        fotoDokumentasi: activeInput.fotoDokumentasi.filter((f) => f.id !== foto.id),
      });
      return;
    }

    setConfirmDialog({
      title: 'Hapus Foto dari Google Drive?',
      description:
        'Foto dokumentasi ini tersimpan di Google Drive. Menghapusnya akan memindahkan file foto dari folder Google Drive Anda ke Sampah.',
      details: [
        `Elemen / Keterangan: ${foto.caption || foto.elemen}`,
        `ID Berkas Drive: ${foto.driveFileId}`,
      ],
      confirmLabel: 'Hapus Foto dari Drive',
      variant: 'danger',
      onConfirm: async () => {
        setIsConfirmProcessing(true);
        try {
          await deletePhotoViaAppsScript(webAppUrl, foto.driveFileId!);
          handleInputChange({
            ...activeInput,
            updatedAt: new Date().toISOString(),
            fotoDokumentasi: activeInput.fotoDokumentasi.filter(
              (f) => f.id !== foto.id
            ),
          });
          setCloudStatusMessage({
            type: 'success',
            text: 'Foto berhasil dihapus dari Google Drive dan formulir rapor.',
          });
          setConfirmDialog(null);
        } catch (err) {
          setCloudStatusMessage({
            type: 'error',
            text:
              err instanceof Error
                ? err.message
                : 'Gagal menghapus foto dari Google Drive.',
          });
        } finally {
          setIsConfirmProcessing(false);
        }
      },
    });
  };

  const handleSaveUrlAndTest = async (rawUrl: string) => {
    setCloudStatusMessage(null);
    let validatedUrl: string;
    try {
      validatedUrl = validateAppsScriptUrl(rawUrl);
    } catch (err) {
      setCloudStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'URL Web App Apps Script tidak valid.',
      });
      return;
    }

    setIsTestingConnection(true);
    try {
      const resources = await pingAppsScriptConnection(validatedUrl);
      setWebAppUrl(validatedUrl);
      setWorkspaceResources(resources);
      setIsConnected(true);
      try {
        window.localStorage.setItem(APPS_SCRIPT_URL_KEY, validatedUrl);
      } catch {
        // ignore storage failure
      }

      // Read-only check if the spreadsheet already has saved records
      const loaded = await loadDatabaseViaAppsScript(validatedUrl, records);
      setWorkspaceResources(loaded.resources);
      if (loaded.records.length > 0) {
        setRecords(loaded.records);
        setClassDefaults(loaded.classDefaults);
        persistClassDefaults(loaded.classDefaults);
        setActiveInput(loaded.records[0].input);
        setActiveDraft(loaded.records[0].draft);
        setLastSyncedAt(new Date().toISOString());
        setCloudStatusMessage({
          type: 'success',
          text: `Terhubung ke "${loaded.resources.spreadsheetName || 'Google Sheets'}". Berhasil memuat ${loaded.records.length} data murid beserta fotonya.`,
        });
      } else {
        setCloudStatusMessage({
          type: 'success',
          text: `Terhubung ke "${resources.spreadsheetName || 'Google Sheets'}" & folder Drive "Foto Dokumentasi Anak". Klik "Simpan ke Google Sheets & Drive" untuk menyimpan data saat ini.`,
        });
      }
    } catch (err) {
      setIsConnected(false);
      setCloudStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal terhubung ke Web App Google Apps Script.',
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleDisconnectAppsScript = () => {
    try {
      window.localStorage.removeItem(APPS_SCRIPT_URL_KEY);
    } catch {
      // ignore storage failure
    }
    setWebAppUrl('');
    setIsConnected(false);
    setWorkspaceResources(null);
    setLastSyncedAt(null);
    setCloudStatusMessage({
      type: 'success',
      text: 'Tautan Web App Apps Script dilepas. Data tetap aman tersimpan di arsip lokal peramban.',
    });
  };

  const handleRequestSaveToCloud = () => {
    if (!isConnected || !webAppUrl) {
      setCloudStatusMessage({
        type: 'error',
        text: 'Mohon masukkan URL Web App Google Apps Script lalu klik "Hubungkan URL" terlebih dahulu.',
      });
      return;
    }

    setConfirmDialog({
      title: 'Simpan Database ke Google Sheets & Google Drive?',
      description:
        'Seluruh baris data murid, catatan observasi, narasi rapor, dan pengaturan kelas akan ditulis/diperbarui pada Google Sheets, serta foto karya anak akan diunggah ke folder Google Drive melalui Apps Script.',
      details: [
        `Spreadsheet: "${workspaceResources?.spreadsheetName || 'Google Sheets Rapor KB'}" (${records.length} data murid)`,
        `Folder Foto Drive: "Foto Dokumentasi Anak" (${pendingLocalPhotoCount} foto baru akan diunggah)`,
      ],
      confirmLabel: 'Ya, Simpan ke Sheets & Drive',
      onConfirm: async () => {
        setIsConfirmProcessing(true);
        setIsSyncingCloud(true);
        setCloudStatusMessage(null);
        try {
          const result = await saveDatabaseViaAppsScript(
            webAppUrl,
            records,
            classDefaults
          );
          setWorkspaceResources(result.resources);
          setRecords(result.updatedRecords);
          const refreshedActive = result.updatedRecords.find(
            (r) => r.input.id === activeInput.id
          );
          if (refreshedActive) {
            setActiveInput(refreshedActive.input);
          }
          setLastSyncedAt(new Date().toISOString());
          setCloudStatusMessage({
            type: 'success',
            text: `Berhasil menyimpan ${result.updatedRecords.length} data murid ke Google Sheets dan mengunggah ${result.uploadedPhotoCount} foto baru ke Google Drive.`,
          });
          setConfirmDialog(null);
        } catch (err) {
          setCloudStatusMessage({
            type: 'error',
            text:
              err instanceof Error
                ? err.message
                : 'Gagal menyimpan database ke Google Sheets & Drive.',
          });
        } finally {
          setIsSyncingCloud(false);
          setIsConfirmProcessing(false);
        }
      },
    });
  };

  const handleRequestLoadFromCloud = () => {
    if (!isConnected || !webAppUrl) {
      setCloudStatusMessage({
        type: 'error',
        text: 'Mohon masukkan URL Web App Google Apps Script lalu klik "Hubungkan URL" terlebih dahulu.',
      });
      return;
    }

    setConfirmDialog({
      title: 'Muat Data Terbaru dari Google Sheets & Drive?',
      description:
        'Data arsip lokal pada tampilan saat ini akan diperbarui mengikuti data terbaru dari Google Sheets dan foto dari folder Google Drive Anda.',
      details: [
        `Spreadsheet Sumber: "${workspaceResources?.spreadsheetName || 'Google Sheets Rapor KB'}"`,
        'Foto Sumber: Folder Google Drive "Foto Dokumentasi Anak"',
      ],
      confirmLabel: 'Ya, Muat dari Cloud',
      onConfirm: async () => {
        setIsConfirmProcessing(true);
        setIsLoadingFromCloud(true);
        setCloudStatusMessage(null);
        try {
          const loaded = await loadDatabaseViaAppsScript(webAppUrl, records);
          setWorkspaceResources(loaded.resources);
          if (loaded.records.length > 0) {
            setRecords(loaded.records);
            setClassDefaults(loaded.classDefaults);
            persistClassDefaults(loaded.classDefaults);
            setActiveInput(loaded.records[0].input);
            setActiveDraft(loaded.records[0].draft);
            setLastSyncedAt(new Date().toISOString());
            setCloudStatusMessage({
              type: 'success',
              text: `Berhasil memuat ${loaded.records.length} data murid dan foto dokumentasi dari Google Sheets & Google Drive.`,
            });
          } else {
            setCloudStatusMessage({
              type: 'error',
              text: 'Tab DataMuridRapor pada Google Sheets masih kosong. Gunakan tombol "Simpan ke Google Sheets & Drive" untuk mengisi data awal.',
            });
          }
          setConfirmDialog(null);
        } catch (err) {
          setCloudStatusMessage({
            type: 'error',
            text:
              err instanceof Error
                ? err.message
                : 'Gagal memuat database dari Google Sheets & Drive.',
          });
        } finally {
          setIsLoadingFromCloud(false);
          setIsConfirmProcessing(false);
        }
      },
    });
  };

  const handleLoadCompleteSample = () => {
    setGenerationError(null);
    setSaveStatusMessage(null);
    setActiveInput(SAMPLE_COMPLETE_GIANYAR);
    setActiveDraft(SAMPLE_COMPLETE_DRAFT);
    upsertRecord(SAMPLE_COMPLETE_GIANYAR, SAMPLE_COMPLETE_DRAFT);
  };

  const handleLoadPartialSample = () => {
    setGenerationError(null);
    setSaveStatusMessage(null);
    setActiveInput(SAMPLE_PARTIAL_GIANYAR);
    setActiveDraft(null);
    upsertRecord(SAMPLE_PARTIAL_GIANYAR, null);
  };

  const handleResetEmpty = () => {
    setGenerationError(null);
    setSaveStatusMessage(null);
    const emptyObs = createEmptyObservation(undefined, classDefaults);
    setActiveInput(emptyObs);
    setActiveDraft(null);
    upsertRecord(emptyObs, null);
  };

  const handleDraftChange = (nextDraft: RaporDraft) => {
    setActiveDraft(nextDraft);
    upsertRecord(activeInput, nextDraft);
  };

  const showArchiveNotice = (type: 'success' | 'error', text: string) => {
    setArchiveNotice({ type, text });
    window.setTimeout(() => {
      setArchiveNotice((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const handleDownloadArchiveCsv = () => {
    if (records.length === 0) {
      showArchiveNotice('error', 'Belum ada data arsip murid untuk diunduh.');
      return;
    }
    downloadArchiveCsv(records);
    showArchiveNotice(
      'success',
      `Rekap CSV (${records.length} data murid) berhasil diunduh untuk dibuka di Excel.`
    );
  };

  const handleDownloadArchiveJson = () => {
    if (records.length === 0) {
      showArchiveNotice('error', 'Belum ada data arsip murid untuk dicadangkan.');
      return;
    }
    downloadArchiveJson(records);
    showArchiveNotice(
      'success',
      `Cadangan lengkap JSON (${records.length} data murid beserta foto & narasi) berhasil diunduh.`
    );
  };

  const handleImportArchiveJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseArchiveJsonFile(file);
      setRecords((prev) => {
        const mergedMap = new Map<string, SavedStudentRecord>();
        for (const rec of imported) {
          mergedMap.set(rec.input.id, rec);
        }
        for (const rec of prev) {
          if (!mergedMap.has(rec.input.id)) {
            mergedMap.set(rec.input.id, rec);
          }
        }
        return Array.from(mergedMap.values());
      });
      setActiveInput(imported[0].input);
      setActiveDraft(imported[0].draft);
      showArchiveNotice(
        'success',
        `Berhasil memulihkan ${imported.length} data arsip murid dari berkas cadangan.`
      );
    } catch (err) {
      showArchiveNotice(
        'error',
        err instanceof Error ? err.message : 'Gagal membaca berkas cadangan JSON.'
      );
    } finally {
      if (archiveFileInputRef.current) {
        archiveFileInputRef.current.value = '';
      }
    }
  };

  const handleDownloadRowPdf = async (rec: SavedStudentRecord) => {
    const draftToExport = rec.draft ?? buildLiveDraftFromObservation(rec.input);
    setExportingRowId(rec.input.id);
    try {
      const { exportRaporToPdf } = await import('./utils/pdfExport');
      await exportRaporToPdf(
        rec.input,
        draftToExport,
        EMBLEM_IMAGE_URL,
        narrativeAlign,
        backgroundMode
      );
    } catch (err) {
      showArchiveNotice(
        'error',
        err instanceof Error ? err.message : 'Gagal mengunduh PDF rapor murid.'
      );
    } finally {
      setExportingRowId(null);
    }
  };

  const handleDownloadAllPdf = async () => {
    if (filteredRecords.length === 0) {
      showArchiveNotice('error', 'Belum ada data murid untuk diekspor menjadi PDF kelas.');
      return;
    }
    setIsExportingAllPdf(true);
    try {
      const { exportAllRaporsToPdf } = await import('./utils/pdfExport');
      const items = filteredRecords.map((rec) => ({
        input: rec.input,
        draft: rec.draft ?? buildLiveDraftFromObservation(rec.input),
      }));
      await exportAllRaporsToPdf(
        items,
        EMBLEM_IMAGE_URL,
        narrativeAlign,
        backgroundMode
      );
      showArchiveNotice(
        'success',
        `Berhasil mengekspor ${items.length} rapor murid ke dalam 1 berkas PDF kelas.`
      );
    } catch (err) {
      showArchiveNotice(
        'error',
        err instanceof Error ? err.message : 'Gagal membuat berkas PDF 1 kelas.'
      );
    } finally {
      setIsExportingAllPdf(false);
    }
  };

  const handleDuplicateRecord = (rec: SavedStudentRecord) => {
    const stamp = Date.now();
    const clonedInput: StudentObservationInput = {
      ...rec.input,
      id: `murid-${stamp}`,
      updatedAt: new Date(stamp).toISOString(),
      namaMurid: `${rec.input.namaMurid.trim() || 'Murid Tanpa Nama'} (Salinan)`,
      pertumbuhan: { ...rec.input.pertumbuhan },
      kehadiran: { ...rec.input.kehadiran },
      fotoDokumentasi: rec.input.fotoDokumentasi.map((f, idx) => ({
        ...f,
        id: `foto-${stamp}-${idx}`,
      })),
    };
    const clonedDraft: RaporDraft | null = rec.draft
      ? {
          ...rec.draft,
          nilaiAgamaBudiPekerti: { ...rec.draft.nilaiAgamaBudiPekerti },
          jatiDiri: { ...rec.draft.jatiDiri },
          literasiSteam: { ...rec.draft.literasiSteam },
          daftarBelumLengkap: [...rec.draft.daftarBelumLengkap],
        }
      : null;

    setRecords((prev) => [{ input: clonedInput, draft: clonedDraft }, ...prev]);
    setActiveInput(clonedInput);
    setActiveDraft(clonedDraft);
    showArchiveNotice(
      'success',
      `Draf "${clonedInput.namaMurid}" berhasil diduplikasi dan dibuka di editor.`
    );
  };

  return (
    <div className="min-h-screen bg-white text-black flex flex-col relative">
      {backgroundMode === 'doodle' && (
        <div
          aria-hidden="true"
          className="no-print fixed inset-0 z-0 pointer-events-none bg-no-repeat bg-cover bg-center opacity-55"
          style={{ backgroundImage: "url('./assets/rapor-background.svg')" }}
        />
      )}
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#E5DFD3]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#"
            className="font-serif text-lg font-bold tracking-tight text-black whitespace-nowrap shrink-0"
          >
            SKB Gianyar · Rapor KB
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-black">
            <a
              href="#panduan"
              className="hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Panduan
            </a>
            <a
              href="#input-observasi"
              className="hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Input Observasi
            </a>
            <a
              href="#pratinjau-rapor"
              className="hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pratinjau Rapor
            </a>
            <a
              href="#arsip-murid"
              className="hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Arsip Murid
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'Menyiapkan...' : 'Unduh PDF Rapor'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        {/* Hero Institutional Split */}
        <section className="no-print border-b border-[#E5DFD3] bg-transparent">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 lg:py-14 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <p className="text-xs font-medium tracking-wider uppercase text-black">
                    {INSTITUTION_INFO.satuan} · {INSTITUTION_INFO.alamat}
                  </p>
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-black leading-tight text-balance">
                    Penyusunan Narasi Rapor Semester Kelompok Bermain Berbasis Observasi Nyata
                  </h1>
                  <p className="text-base text-black leading-relaxed max-w-2xl">
                    Didesain khusus untuk pendidik PAUD di UPTD SPNF SKB Kabupaten Gianyar agar setiap catatan anekdot, hasil karya, dan ceklis perkembangan terangkum menjadi laporan yang hangat, memuliakan anak, selaras Kurikulum PAUD Fase Fondasi dan Standar Proses PAUD 2026.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#input-observasi"
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] transition-colors whitespace-nowrap shrink-0"
                  >
                    Mulai Susun Rapor
                  </a>
                  <a
                    href="#pratinjau-rapor"
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-black bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0"
                  >
                    Lihat Pratinjau Rapor
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative h-64 sm:h-80 lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-[#E5DFD3] bg-[#F3EFE6]">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt="Kegiatan pendampingan dan pengukuran tumbuh kembang anak di beranda belajar KB UPTD SPNF SKB Kabupaten Gianyar"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
                      <BookOpen className="w-8 h-8 text-black" />
                      <p className="font-serif text-base font-semibold text-black">
                        UPTD SPNF SKB Kabupaten Gianyar
                      </p>
                      <p className="text-xs text-black">
                        Kelompok Bermain · Usia 2–4 Tahun
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-[#FBF9F5]/92 border-t border-[#E5DFD3] px-4 py-3">
                    <p className="text-xs text-black font-medium">
                      Lingkungan Belajar Bermakna · Beranda Bermain KB SKB Gianyar
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Institutional Standards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 space-y-1">
                <p className="text-xs font-medium text-black">01. Fase Fondasi</p>
                <p className="text-sm font-semibold text-black">
                  Pembelajaran Mendalam
                </p>
                <p className="text-xs text-black leading-relaxed">
                  Berkesadaran, bermakna, dan menggembirakan sesuai usia 2–4 tahun.
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 space-y-1">
                <p className="text-xs font-medium text-black">02. Struktur CP Lengkap</p>
                <p className="text-sm font-semibold text-black">
                  4 Komponen Tiap Elemen
                </p>
                <p className="text-xs text-black leading-relaxed">
                  Capaian muncul, bukti nyata, rencana stimulasi, dan aktivitas rumah.
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 space-y-1">
                <p className="text-xs font-medium text-black">03. Objektivitas Data</p>
                <p className="text-sm font-semibold text-black">
                  Tanpa Mengarang Fakta
                </p>
                <p className="text-xs text-black leading-relaxed">
                  Data kosong otomatis ditandai [PERLU DILENGKAPI GURU].
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 space-y-1">
                <p className="text-xs font-medium text-black">04. Arsip Siap Bagikan</p>
                <p className="text-sm font-semibold text-black">
                  Ekspor Dokumen PDF A4
                </p>
                <p className="text-xs text-black leading-relaxed">
                  Format kop surat resmi SKB Gianyar terjaga rapi saat dibagikan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Panduan Ringkas */}
        <section id="panduan" className="no-print border-b border-[#E5DFD3] bg-[#F3EFE6]/50">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <h2 className="font-serif text-base font-semibold text-black">
                  Bahasa Positif &amp; Memuliakan Anak
                </h2>
                <p className="text-xs sm:text-sm text-black leading-relaxed">
                  Narasi disusun dengan tutur yang santun, inklusif, menghindari label negatif maupun perbandingan antar-anak, dan menghargai proses belajar bertahap anak KB.
                </p>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-serif text-base font-semibold text-black">
                  Kontekstual Keluarga Gianyar &amp; Bali
                </h2>
                <p className="text-xs sm:text-sm text-black leading-relaxed">
                  Saran untuk orang tua menghadirkan contoh aktivitas nyata yang akrab dengan keseharian keluarga di Gianyar—seperti menyiram tanaman, meronce bunga, dan bercerita bersama.
                </p>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-serif text-base font-semibold text-black">
                  Sunting &amp; Simpan Sebagai PDF
                </h2>
                <p className="text-xs sm:text-sm text-black leading-relaxed">
                  Setelah draf tersusun, pendidik dapat menyunting kalimat secara langsung pada pratinjau rapor lalu mengunduhnya dalam bentuk berkas PDF A4 siap cetak atau dibagikan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Main Workspace */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 lg:py-10 space-y-6">
          {/* Workspace Mode Toolbar */}
          <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-sm text-black">
              Sedang menyusun rapor:{' '}
              <span className="font-semibold text-black">
                {activeInput.namaMurid.trim() || 'Murid Baru (Belum Bernama)'}
              </span>
              <span className="mx-2 text-black" aria-hidden="true">
                ·
              </span>
              <span>{activeInput.semesterTahunAjaran || 'Semester Belum Diisi'}</span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE6] border border-[#E5DFD3] rounded-lg self-start">
              <button
                type="button"
                onClick={() => setLayoutMode('split')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
                  layoutMode === 'split'
                    ? 'bg-white shadow-sm'
                    : 'hover:bg-white/60'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Berdampingan</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('form')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
                  layoutMode === 'form'
                    ? 'bg-white shadow-sm'
                    : 'hover:bg-white/60'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Fokus Input</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
                  layoutMode === 'preview'
                    ? 'bg-white shadow-sm'
                    : 'hover:bg-white/60'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Fokus Rapor A4</span>
              </button>
            </div>
          </div>

          {generationError && layoutMode === 'preview' && (
            <div
              role="alert"
              className="no-print p-3.5 text-sm text-black bg-red-50 border border-red-300 rounded-lg"
            >
              {generationError}
            </div>
          )}

          <div
            className={`grid gap-8 items-start ${
              layoutMode === 'split'
                ? 'grid-cols-1 xl:grid-cols-12'
                : 'grid-cols-1 max-w-4xl mx-auto'
            }`}
          >
            {layoutMode !== 'preview' && (
              <div
                id="input-observasi"
                className={`no-print ${layoutMode === 'split' ? 'xl:col-span-5' : ''}`}
              >
                <ObservationForm
                  value={activeInput}
                  onChange={handleInputChange}
                  onGenerate={handleGenerate}
                  onSaveToArchive={handleSaveToArchive}
                  onApplyClassDefaultsToAll={handleApplyClassDefaultsToAll}
                  onRequestRemovePhoto={handleRequestRemovePhoto}
                  isGoogleConnected={isConnected}
                  onLoadCompleteSample={handleLoadCompleteSample}
                  onLoadPartialSample={handleLoadPartialSample}
                  onResetEmpty={handleResetEmpty}
                  isGenerating={isGenerating}
                  generationError={generationError}
                  saveStatusMessage={saveStatusMessage}
                />
              </div>
            )}

            {layoutMode !== 'form' && (
              <div
                id="pratinjau-rapor"
                className={layoutMode === 'split' ? 'xl:col-span-7' : ''}
              >
                <RaporPreview
                  input={activeInput}
                  draft={activeDraft}
                  emblemUrl={EMBLEM_IMAGE_URL}
                  narrativeAlign={narrativeAlign}
                  onChangeNarrativeAlign={setNarrativeAlign}
                  backgroundMode={backgroundMode}
                  onChangeBackgroundMode={setBackgroundMode}
                  onUpdateDraft={handleDraftChange}
                  onUpdateInput={handleInputChange}
                  onDownloadPdf={handleDownloadPdf}
                  onGenerate={handleGenerate}
                  isGenerating={isGenerating}
                  isExportingPdf={isExportingPdf}
                />
              </div>
            )}
          </div>
        </section>

        {/* Arsip Murid & Database Google Sheets / Drive */}
        <section
          id="arsip-murid"
          className="no-print border-t border-[#E5DFD3] bg-white/85"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-5">
            <GoogleWorkspacePanel
              webAppUrl={webAppUrl}
              isConnected={isConnected}
              isTestingConnection={isTestingConnection}
              isSyncing={isSyncingCloud}
              isLoadingFromCloud={isLoadingFromCloud}
              resources={workspaceResources}
              lastSyncedAt={lastSyncedAt}
              pendingLocalPhotoCount={pendingLocalPhotoCount}
              statusMessage={cloudStatusMessage}
              onSaveUrlAndTest={handleSaveUrlAndTest}
              onDisconnect={handleDisconnectAppsScript}
              onRequestSaveToCloud={handleRequestSaveToCloud}
              onRequestLoadFromCloud={handleRequestLoadFromCloud}
            />

            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-black">
                  Arsip Draf Rapor Murid
                </h2>
                <p className="text-xs sm:text-sm text-black mt-1">
                  Kelola daftar murid yang tersimpan di Google Sheets &amp; cadangan lokal peramban, serta unduh rekap atau PDF kelas.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadAllPdf}
                  disabled={filteredRecords.length === 0 || isExportingAllPdf}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isExportingAllPdf
                      ? 'Menyiapkan PDF Kelas...'
                      : 'Unduh Semua PDF (1 Kelas)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadArchiveCsv}
                  disabled={records.length === 0}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-[#EEF4EF] border border-[#14532D]/40 rounded-lg hover:bg-[#DCE9DF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Unduh Data CSV (Excel)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadArchiveJson}
                  disabled={records.length === 0}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileJson className="w-4 h-4" />
                  <span>Unduh Cadangan JSON</span>
                </button>
                <input
                  ref={archiveFileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportArchiveJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => archiveFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pulihkan JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetEmpty}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>Buat Draf Murid Baru</span>
                </button>
              </div>
            </div>

            {archiveNotice && (
              <div
                role={archiveNotice.type === 'error' ? 'alert' : 'status'}
                className={`p-3 text-xs font-medium text-black rounded-lg border ${
                  archiveNotice.type === 'error'
                    ? 'bg-red-50 border-red-300'
                    : 'bg-[#EEF4EF] border-[#14532D]/30'
                }`}
              >
                {archiveNotice.text}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto flex-1">
                <div className="relative w-full sm:max-w-sm">
                  <Search className="w-4 h-4 text-black absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={archiveSearchQuery}
                    onChange={(e) => setArchiveSearchQuery(e.target.value)}
                    placeholder="Cari nama murid..."
                    aria-label="Cari nama murid pada arsip lokal"
                    className="w-full pl-9 pr-9 py-2 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                  />
                  {archiveSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setArchiveSearchQuery('')}
                      aria-label="Bersihkan pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-black hover:bg-[#F3EFE6] rounded cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  value={archiveStatusFilter}
                  onChange={(e) =>
                    setArchiveStatusFilter(e.target.value as ArchiveStatusFilter)
                  }
                  aria-label="Filter status draf murid"
                  className="px-3 py-2 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
                >
                  <option value="all">Semua Status</option>
                  <option value="draft">Narasi Tersusun</option>
                  <option value="obs">Catatan Observasi</option>
                </select>
              </div>
              <p className="text-xs text-black tabular-nums whitespace-nowrap shrink-0">
                Menampilkan {filteredRecords.length} dari {records.length} murid
              </p>
            </div>

            <div className="overflow-x-auto border border-[#E5DFD3] rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#FBF9F5] border-b border-[#E5DFD3] text-xs font-semibold text-black">
                    <th className="py-3 px-4">Nama Murid</th>
                    <th className="py-3 px-4">Usia</th>
                    <th className="py-3 px-4">Semester / TA</th>
                    <th className="py-3 px-4">Status Draf</th>
                    <th className="py-3 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD3]">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center text-sm text-black">
                        <div className="space-y-3">
                          <p>Belum ada data murid tersimpan di arsip lokal.</p>
                          <button
                            type="button"
                            onClick={handleLoadCompleteSample}
                            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-[#EEF4EF] border border-[#14532D]/30 rounded-md hover:bg-[#DCE9DF] transition-colors cursor-pointer"
                          >
                            Muat Contoh Rapor KB Gianyar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center text-sm text-black">
                        <div className="space-y-3">
                          <p>
                            {archiveSearchQuery.trim()
                              ? `Tidak ada nama murid yang cocok dengan kata kunci "${archiveSearchQuery.trim()}".`
                              : 'Tidak ada data murid untuk filter status ini.'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setArchiveSearchQuery('');
                              setArchiveStatusFilter('all');
                            }}
                            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#F3EFE6] transition-colors cursor-pointer"
                          >
                            Tampilkan Semua Murid
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const isActive = rec.input.id === activeInput.id;
                      const isRowExporting = exportingRowId === rec.input.id;
                      return (
                        <tr
                          key={rec.input.id}
                          className={isActive ? 'bg-[#EEF4EF]/60' : 'bg-white hover:bg-[#FBF9F5]'}
                        >
                          <td className="py-3 px-4 font-medium text-black">
                            {rec.input.namaMurid.trim() || 'Murid Tanpa Nama'}
                          </td>
                          <td className="py-3 px-4 text-black tabular-nums">
                            {rec.input.usiaPenilaian.trim() || '-'}
                          </td>
                          <td className="py-3 px-4 text-black">
                            {rec.input.semesterTahunAjaran.trim() || '-'}
                          </td>
                          <td className="py-3 px-4 text-xs text-black">
                            {rec.draft ? 'Narasi Tersusun' : 'Catatan Observasi'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleSelectRecord(rec)}
                                className="px-3 py-1.5 text-xs font-medium text-black bg-[#EEF4EF] border border-[#14532D]/30 rounded-md hover:bg-[#DCE9DF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {isActive ? 'Sedang Dibuka' : 'Buka Draf'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadRowPdf(rec)}
                                disabled={isRowExporting}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#F3EFE6] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{isRowExporting ? 'PDF...' : 'Unduh PDF'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateRecord(rec)}
                                title="Duplikat draf murid"
                                aria-label="Duplikat draf murid"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Duplikat</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(rec.input.id)}
                                aria-label="Hapus draf murid"
                                className="p-1.5 text-black hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="no-print relative z-10 border-t border-[#E5DFD3] bg-white/90">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-black">
          <p>
            {INSTITUTION_INFO.satuan} · {INSTITUTION_INFO.alamat}
          </p>
          <p>
            Kelompok Bermain (KB) · Kurikulum PAUD Fase Fondasi &amp; Standar Proses PAUD 2026
          </p>
        </div>
      </footer>

      <ConfirmDialogModal
        dialog={confirmDialog}
        isProcessing={isConfirmProcessing}
        onClose={() => {
          if (!isConfirmProcessing) setConfirmDialog(null);
        }}
      />
    </div>
  );
}
