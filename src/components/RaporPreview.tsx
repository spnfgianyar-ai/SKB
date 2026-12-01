import React, { useState } from 'react';
import {
  AlertTriangle,
  AlignJustify,
  AlignLeft,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Image as ImageIcon,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { INSTITUTION_INFO } from '../data/sampleObservations';
import type {
  CpElementNarrative,
  NarrativeAlign,
  RaporBackgroundMode,
  RaporDraft,
  StudentObservationInput,
} from '../types/rapor';
import { buildLiveDraftFromObservation } from '../utils/liveDraft';

interface RaporPreviewProps {
  input: StudentObservationInput;
  draft: RaporDraft | null;
  emblemUrl: string;
  narrativeAlign?: NarrativeAlign;
  onChangeNarrativeAlign?: (align: NarrativeAlign) => void;
  backgroundMode?: RaporBackgroundMode;
  onChangeBackgroundMode?: (mode: RaporBackgroundMode) => void;
  onUpdateDraft: (nextDraft: RaporDraft) => void;
  onUpdateInput?: (nextInput: StudentObservationInput) => void;
  onDownloadPdf: () => Promise<void>;
  onGenerate?: () => void;
  isGenerating?: boolean;
  isExportingPdf: boolean;
}

const MISSING_TOKEN = '[PERLU DILENGKAPI GURU]';

function renderHighlightedText(text: string): React.ReactNode {
  const safeText = text?.trim() ? text : MISSING_TOKEN;
  if (!safeText.includes(MISSING_TOKEN)) {
    return safeText;
  }

  const parts = safeText.split(MISSING_TOKEN);
  return (
    <>
      {parts.map((part, idx) => (
        <React.Fragment key={idx}>
          {part}
          {idx < parts.length - 1 && (
            <span className="inline-flex items-center gap-1 font-semibold text-black bg-amber-100 border border-amber-500 px-1.5 py-0.5 rounded text-[0.85em]">
              {MISSING_TOKEN}
            </span>
          )}
        </React.Fragment>
      ))}
    </>
  );
}

function collectMissingFields(
  input: StudentObservationInput,
  draft: RaporDraft | null
): string[] {
  const missing: string[] = [];
  if (!input.namaMurid.trim()) missing.push('Nama Murid');
  if (!input.usiaPenilaian.trim()) missing.push('Usia Saat Penilaian');
  if (!input.semesterTahunAjaran.trim()) missing.push('Semester / Tahun Ajaran');
  if (!input.waliKelas.trim()) missing.push('Nama Wali Kelas');
  if (!input.kepalaSatuan.trim()) missing.push('Nama Kepala SKB');
  if (!input.pertumbuhan.beratBadan.trim()) missing.push('Berat Badan');
  if (!input.pertumbuhan.tinggiBadan.trim()) missing.push('Tinggi Badan');
  if (!input.kehadiran.sakit.trim()) missing.push('Kehadiran (Sakit)');
  if (!input.kehadiran.izin.trim()) missing.push('Kehadiran (Izin)');
  if (!input.kehadiran.tanpaKeterangan.trim()) missing.push('Kehadiran (Tanpa Keterangan)');

  if (draft) {
    const checkStr = (label: string, val: string) => {
      if (!val.trim() || val.includes(MISSING_TOKEN)) {
        missing.push(label);
      }
    };
    checkStr('Profil Pembelajaran Mendalam', draft.ringkasanProfil);
    checkStr('Nilai Agama & Budi Pekerti', draft.nilaiAgamaBudiPekerti.buktiNyata);
    checkStr('Jati Diri', draft.jatiDiri.buktiNyata);
    checkStr('Literasi & STEAM', draft.literasiSteam.buktiNyata);
    checkStr('Kokurikuler / Kegiatan Khas', draft.kokurikuler);
    checkStr('Catatan Wali Kelas', draft.catatanWaliKelas);
  }
  return Array.from(new Set(missing));
}

export const RaporPreview: React.FC<RaporPreviewProps> = ({
  input,
  draft,
  emblemUrl,
  narrativeAlign = 'justify',
  onChangeNarrativeAlign,
  backgroundMode = 'doodle',
  onChangeBackgroundMode,
  onUpdateDraft,
  onUpdateInput,
  onDownloadPdf,
  onGenerate,
  isGenerating = false,
  isExportingPdf,
}) => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const isLiveMode = draft === null;
  const effectiveDraft = draft ?? buildLiveDraftFromObservation(input);
  const missingList = collectMissingFields(input, effectiveDraft);
  const alignClass = narrativeAlign === 'justify' ? 'text-justify' : 'text-left';

  const updateCpField = (
    elementKey: 'nilaiAgamaBudiPekerti' | 'jatiDiri' | 'literasiSteam',
    subKey: keyof CpElementNarrative,
    value: string
  ) => {
    onUpdateDraft({
      ...effectiveDraft,
      [elementKey]: {
        ...effectiveDraft[elementKey],
        [subKey]: value,
      },
    });
  };

  const cpSections: Array<{
    key: 'nilaiAgamaBudiPekerti' | 'jatiDiri' | 'literasiSteam';
    title: string;
    data: CpElementNarrative;
  }> = [
    {
      key: 'nilaiAgamaBudiPekerti',
      title: 'A. Elemen Nilai Agama dan Budi Pekerti',
      data: effectiveDraft.nilaiAgamaBudiPekerti,
    },
    {
      key: 'jatiDiri',
      title: 'B. Elemen Jati Diri',
      data: effectiveDraft.jatiDiri,
    },
    {
      key: 'literasiSteam',
      title:
        'C. Elemen Dasar-Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni (STEAM)',
      data: effectiveDraft.literasiSteam,
    },
  ];

  const subLabels: Array<{ field: keyof CpElementNarrative; label: string }> = [
    { field: 'kemampuanBerkembang', label: '1. Kemampuan dan Perilaku yang Berkembang' },
    { field: 'buktiNyata', label: '2. Bukti Nyata Kontekstual (Berdasarkan Observasi)' },
    {
      field: 'rencanaDukunganGuru',
      label: '3. Hal yang Perlu Distimulasi & Rencana Dukungan Guru',
    },
    {
      field: 'saranOrangTua',
      label: '4. Saran & Contoh Aktivitas Praktis di Rumah',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Control Ribbon (No-Print) */}
      <div className="no-print bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditMode(false)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
              !isEditMode
                ? 'bg-[#DCE9DF] border border-[#14532D]'
                : 'bg-[#FBF9F5] border border-[#E5DFD3] hover:bg-[#F3EFE6]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau Dokumen</span>
          </button>
          <button
            type="button"
            onClick={() => setIsEditMode(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
              isEditMode
                ? 'bg-[#DCE9DF] border border-[#14532D]'
                : 'bg-[#FBF9F5] border border-[#E5DFD3] hover:bg-[#F3EFE6]'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Sunting Narasi</span>
          </button>
          {onChangeNarrativeAlign && (
            <div
              role="group"
              aria-label="Perataan teks deskripsi rapor"
              className="inline-flex items-center gap-1 p-0.5 bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg"
            >
              <button
                type="button"
                onClick={() => onChangeNarrativeAlign('justify')}
                title="Rata kanan dan kiri"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
                  narrativeAlign === 'justify'
                    ? 'bg-[#DCE9DF] border border-[#14532D]'
                    : 'hover:bg-[#F3EFE6]'
                }`}
              >
                <AlignJustify className="w-3.5 h-3.5" />
                <span>Rata Kanan-Kiri</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeNarrativeAlign('left')}
                title="Rata kiri"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
                  narrativeAlign === 'left'
                    ? 'bg-[#DCE9DF] border border-[#14532D]'
                    : 'hover:bg-[#F3EFE6]'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Rata Kiri</span>
              </button>
            </div>
          )}
          {onChangeBackgroundMode && (
            <button
              type="button"
              onClick={() =>
                onChangeBackgroundMode(backgroundMode === 'doodle' ? 'plain' : 'doodle')
              }
              title="Ubah latar belakang rapor"
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer text-black ${
                backgroundMode === 'doodle'
                  ? 'bg-[#DCE9DF] border border-[#14532D]'
                  : 'bg-[#FBF9F5] border border-[#D6CEBE] hover:bg-[#F3EFE6]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{backgroundMode === 'doodle' ? 'Latar: Motif PAUD' : 'Latar: Polos'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak A4</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExportingPdf ? 'Menyiapkan PDF...' : 'Unduh PDF Resmi'}</span>
          </button>
        </div>
      </div>

      {/* Live Sync Notice (No-Print) */}
      {isLiveMode && (
        <div className="no-print p-3.5 bg-[#EEF4EF] border border-[#14532D]/30 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-black">
          <p className="leading-relaxed">
            <strong>Pratinjau Langsung Aktif:</strong> Setiap isian pada kolom formulir langsung tampil pada lembar rapor di bawah ini. Klik tombol di samping bila ingin menyempurnakan narasi dengan asisten penyusun draf.
          </p>
          {onGenerate && (
            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyusun...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Sempurnakan Narasi</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Completeness Banner (No-Print) */}
      <div className="no-print">
        {missingList.length > 0 ? (
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-black shrink-0 mt-0.5" />
            <div className="text-xs text-black space-y-1">
              <p className="font-semibold">
                Terdapat {missingList.length} bagian yang ditandai [PERLU DILENGKAPI GURU]
              </p>
              <p className="text-black leading-relaxed">
                Lengkapi data berikut sebelum dibagikan kepada orang tua:{' '}
                <span className="font-medium">{missingList.join(', ')}</span>.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 bg-[#EEF4EF] border border-[#14532D]/30 rounded-xl flex items-center gap-2.5 text-xs text-black">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Seluruh komponen identitas, capaian pembelajaran, pertumbuhan, dan kehadiran telah terisi lengkap dan siap diunduh sebagai PDF.
            </span>
          </div>
        )}
      </div>

      {/* Official A4 Report Sheet */}
      <article className="print-only-sheet relative overflow-hidden bg-white border border-[#D6CEBE] rounded-xl p-8 sm:p-10 lg:p-12 shadow-sm text-black">
        {backgroundMode === 'doodle' && (
          <img
            src="./assets/rapor-background.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
        )}
        <div className="relative z-10 space-y-7">
        {/* Kop Surat */}
        <header className="border-b-2 border-[#14532D] pb-4">
          <div className="flex flex-col sm:flex-row items-center gap-5 pb-3 border-b border-[#14532D]/40">
            <div className="w-20 h-20 shrink-0 bg-white flex items-center justify-center overflow-hidden">
              {!emblemError ? (
                <img
                  src={emblemUrl}
                  alt="Lambang Kabupaten Gianyar — UPTD SPNF SKB Kabupaten Gianyar"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="font-serif font-bold text-black text-xl">SKB</span>
              )}
            </div>
            <div className="text-center sm:text-left flex-1">
              <p className="text-xs font-semibold tracking-wider text-black">
                {INSTITUTION_INFO.pemerintah} · {INSTITUTION_INFO.dinas}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-black tracking-tight mt-0.5">
                {INSTITUTION_INFO.satuan}
              </h2>
              <p className="text-xs text-black mt-1">{INSTITUTION_INFO.alamat}</p>
            </div>
          </div>
          <div className="text-center pt-4">
            <h3 className="text-lg sm:text-xl font-bold text-black">
              LAPORAN CAPAIAN PEMBELAJARAN (RAPOR) SEMESTER
            </h3>
            <p className="text-xs text-black mt-1">
              {INSTITUTION_INFO.jenjang} · {INSTITUTION_INFO.kurikulum}
            </p>
          </div>
        </header>

        {/* Identitas Murid Grid */}
        <section className="bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg p-4 sm:p-5">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
            <div className="flex gap-2">
              <dt className="w-36 shrink-0 font-medium text-black">Nama Murid</dt>
              <dd className="font-semibold text-black">
                {renderHighlightedText(input.namaMurid)}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-36 shrink-0 font-medium text-black">Semester / TA</dt>
              <dd className="font-medium text-black">
                {renderHighlightedText(input.semesterTahunAjaran)}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-36 shrink-0 font-medium text-black">Usia Penilaian</dt>
              <dd className="text-black">{renderHighlightedText(input.usiaPenilaian)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-36 shrink-0 font-medium text-black">Nomor Induk</dt>
              <dd className="font-mono text-black">
                {input.nomorInduk.trim() || '-'}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-36 shrink-0 font-medium text-black">Kelompok</dt>
              <dd className="text-black">
                {input.kelompokUsia.trim() || 'KB (Usia 2–4 Tahun)'}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-36 shrink-0 font-medium text-black">Wali Kelas</dt>
              <dd className="text-black">{renderHighlightedText(input.waliKelas)}</dd>
            </div>
          </dl>
        </section>

        {/* Ringkasan Profil Pembelajaran Mendalam */}
        <section className="space-y-2.5 print-break-inside-avoid">
          <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
            <h4 className="font-serif text-base font-semibold text-black">
              Profil Pembelajaran Mendalam Murid
            </h4>
          </div>
          {isEditMode ? (
            <textarea
              rows={4}
              value={effectiveDraft.ringkasanProfil}
              onChange={(e) => onUpdateDraft({ ...effectiveDraft, ringkasanProfil: e.target.value })}
              className="w-full p-3 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black"
            />
          ) : (
            <p className={`text-sm leading-relaxed text-black whitespace-pre-line ${alignClass}`}>
              {renderHighlightedText(effectiveDraft.ringkasanProfil)}
            </p>
          )}
        </section>

        {/* 3 Elemen Capaian Pembelajaran */}
        {cpSections.map((section) => (
          <section key={section.key} className="space-y-4">
            <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
              <h4 className="font-serif text-base font-semibold text-black">
                {section.title}
              </h4>
            </div>

            <div className="space-y-4 pl-0 sm:pl-2">
              {subLabels.map((sub) => (
                <div key={sub.field} className="space-y-1.5 print-break-inside-avoid">
                  <h5 className="text-xs font-semibold uppercase tracking-wide text-black">
                    {sub.label}
                  </h5>
                  {isEditMode ? (
                    <textarea
                      rows={3}
                      value={section.data[sub.field]}
                      onChange={(e) =>
                        updateCpField(section.key, sub.field, e.target.value)
                      }
                      className="w-full p-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black"
                    />
                  ) : (
                    <p className={`text-sm leading-relaxed text-black whitespace-pre-line ${alignClass}`}>
                      {renderHighlightedText(section.data[sub.field])}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* Kokurikuler */}
        <section className="space-y-2.5 print-break-inside-avoid">
          <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
            <h4 className="font-serif text-base font-semibold text-black">
              D. Kokurikuler / Projek Penguatan Profil Lulusan &amp; Kegiatan Khas Satuan
            </h4>
          </div>
          {isEditMode ? (
            <textarea
              rows={3}
              value={effectiveDraft.kokurikuler}
              onChange={(e) => onUpdateDraft({ ...effectiveDraft, kokurikuler: e.target.value })}
              className="w-full p-3 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black"
            />
          ) : (
            <p className={`text-sm leading-relaxed text-black whitespace-pre-line ${alignClass}`}>
              {renderHighlightedText(effectiveDraft.kokurikuler)}
            </p>
          )}
        </section>

        {/* Pertumbuhan & Kehadiran */}
        <section className="space-y-3 print-break-inside-avoid">
          <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
            <h4 className="font-serif text-base font-semibold text-black">
              E. Pertumbuhan Fisik dan Rekapitulasi Kehadiran
            </h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse border border-[#D6CEBE]">
              <tbody>
                <tr>
                  <td className="bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 font-medium text-black w-1/4">
                    Berat Badan
                  </td>
                  <td className="border border-[#D6CEBE] px-3.5 py-2 tabular-nums w-1/4">
                    {input.pertumbuhan.beratBadan.trim() ? (
                      `${input.pertumbuhan.beratBadan.trim()} kg`
                    ) : (
                      renderHighlightedText('')
                    )}
                  </td>
                  <td className="bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 font-medium text-black w-1/4">
                    Sakit
                  </td>
                  <td className="border border-[#D6CEBE] px-3.5 py-2 tabular-nums w-1/4">
                    {input.kehadiran.sakit.trim() ? (
                      `${input.kehadiran.sakit.trim()} hari`
                    ) : (
                      renderHighlightedText('')
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 font-medium text-black">
                    Tinggi Badan
                  </td>
                  <td className="border border-[#D6CEBE] px-3.5 py-2 tabular-nums">
                    {input.pertumbuhan.tinggiBadan.trim() ? (
                      `${input.pertumbuhan.tinggiBadan.trim()} cm`
                    ) : (
                      renderHighlightedText('')
                    )}
                  </td>
                  <td className="bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 font-medium text-black">
                    Izin
                  </td>
                  <td className="border border-[#D6CEBE] px-3.5 py-2 tabular-nums">
                    {input.kehadiran.izin.trim() ? (
                      `${input.kehadiran.izin.trim()} hari`
                    ) : (
                      renderHighlightedText('')
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 font-medium text-black">
                    Lingkar Kepala
                  </td>
                  <td className="border border-[#D6CEBE] px-3.5 py-2 tabular-nums">
                    {input.pertumbuhan.lingkarKepala.trim()
                      ? `${input.pertumbuhan.lingkarKepala.trim()} cm`
                      : 'Opsional / -'}
                  </td>
                  <td className="bg-[#FBF9F5] border border-[#D6CEBE] px-3.5 py-2 font-medium text-black">
                    Tanpa Keterangan
                  </td>
                  <td className="border border-[#D6CEBE] px-3.5 py-2 tabular-nums">
                    {input.kehadiran.tanpaKeterangan.trim() ? (
                      `${input.kehadiran.tanpaKeterangan.trim()} hari`
                    ) : (
                      renderHighlightedText('')
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Dokumentasi Foto Karya */}
        {input.fotoDokumentasi.length > 0 && (
          <section className="space-y-3 print-break-inside-avoid">
            <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
              <h4 className="font-serif text-base font-semibold text-black">
                F. Dokumentasi Karya dan Aktivitas Murid
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {input.fotoDokumentasi.map((foto) => (
                <figure
                  key={foto.id}
                  className="border border-[#D6CEBE] rounded-lg p-3 bg-[#FBF9F5] space-y-2"
                >
                  <div className="aspect-4/3 overflow-hidden rounded bg-stone-100 flex items-center justify-center">
                    {foto.dataUrl ? (
                      <img
                        src={foto.dataUrl}
                        alt={foto.caption || 'Dokumentasi karya murid'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-black px-3 text-center">
                        Foto tersimpan di Google Drive
                      </span>
                    )}
                  </div>
                  <figcaption className="text-xs text-black space-y-0.5">
                    <p className="font-semibold text-black">{foto.elemen}</p>
                    <p className="italic text-black">
                      {foto.caption || 'Dokumentasi proses bermain sambil belajar.'}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Catatan Wali Kelas */}
        <section className="space-y-2.5 print-break-inside-avoid">
          <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
            <h4 className="font-serif text-base font-semibold text-black">
              {input.fotoDokumentasi.length > 0 ? 'G.' : 'F.'} Catatan Wali Kelas &amp; Refleksi Singkat untuk Orang Tua
            </h4>
          </div>
          {isEditMode ? (
            <textarea
              rows={4}
              value={effectiveDraft.catatanWaliKelas}
              onChange={(e) =>
                onUpdateDraft({ ...effectiveDraft, catatanWaliKelas: e.target.value })
              }
              className="w-full p-3 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black"
            />
          ) : (
            <p className={`text-sm leading-relaxed text-black whitespace-pre-line ${alignClass}`}>
              {renderHighlightedText(effectiveDraft.catatanWaliKelas)}
            </p>
          )}
        </section>

        {/* Tanggapan Orang Tua / Wali Murid */}
        <section className="space-y-2.5 print-break-inside-avoid">
          <div className="bg-[#EEF4EF] border border-[#14532D]/25 px-4 py-2 rounded-md">
            <h4 className="font-serif text-base font-semibold text-black">
              {input.fotoDokumentasi.length > 0 ? 'H.' : 'G.'} Tanggapan / Refleksi Orang Tua / Wali Murid
            </h4>
          </div>
          {isEditMode && onUpdateInput ? (
            <textarea
              rows={3}
              value={input.tanggapanOrangTua ?? ''}
              onChange={(e) =>
                onUpdateInput({
                  ...input,
                  updatedAt: new Date().toISOString(),
                  tanggapanOrangTua: e.target.value,
                })
              }
              placeholder="Opsional: catatan tanggapan atau harapan orang tua (jika kosong, akan tampil garis tulis tangan saat dicetak / PDF)."
              className="w-full p-3 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
            />
          ) : input.tanggapanOrangTua?.trim() ? (
            <div className="border border-[#D6CEBE] bg-[#FBF9F5] rounded-lg p-4">
              <p className={`text-sm leading-relaxed text-black whitespace-pre-line ${alignClass}`}>
                {input.tanggapanOrangTua}
              </p>
            </div>
          ) : (
            <div className="border border-[#D6CEBE] bg-[#FBF9F5]/60 rounded-lg px-4 py-3 space-y-2">
              <div className="border-b border-dotted border-[#9E9585] h-5" />
              <div className="border-b border-dotted border-[#9E9585] h-5" />
              <div className="border-b border-dotted border-[#9E9585] h-5" />
            </div>
          )}
        </section>

        {/* Tanda Tangan */}
        <footer className="pt-8 border-t border-[#E5DFD3] space-y-8 print-break-inside-avoid text-sm">
          <div className="grid grid-cols-2 gap-8 text-center sm:text-left">
            <div className="space-y-16">
              <div>
                <p className="text-black">Mengetahui,</p>
                <p className="font-medium text-black">Orang Tua / Wali Murid</p>
              </div>
              <p className="font-semibold text-black">
                ( ........................................ )
              </p>
            </div>
            <div className="space-y-16 sm:pl-12">
              <div className="space-y-1">
                {isEditMode && onUpdateInput ? (
                  <input
                    type="text"
                    value={input.tanggalRapor}
                    onChange={(e) =>
                      onUpdateInput({
                        ...input,
                        updatedAt: new Date().toISOString(),
                        tanggalRapor: e.target.value,
                      })
                    }
                    placeholder="Contoh: Gianyar, 19 Desember 2026"
                    className="w-full px-2.5 py-1 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
                  />
                ) : (
                  <p className="text-black">
                    {input.tanggalRapor.trim() || 'Gianyar, ...................... 2026'}
                  </p>
                )}
                <p className="font-medium text-black">Wali Kelas / Pendidik KB</p>
              </div>
              {isEditMode && onUpdateInput ? (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={input.waliKelas}
                    onChange={(e) =>
                      onUpdateInput({
                        ...input,
                        updatedAt: new Date().toISOString(),
                        waliKelas: e.target.value,
                      })
                    }
                    placeholder="Nama Wali Kelas / Pendidik KB"
                    className="w-full px-2.5 py-1 text-sm font-semibold bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
                  />
                  <input
                    type="text"
                    value={input.nipWaliKelas ?? ''}
                    onChange={(e) =>
                      onUpdateInput({
                        ...input,
                        updatedAt: new Date().toISOString(),
                        nipWaliKelas: e.target.value,
                      })
                    }
                    placeholder="NIP Wali Kelas (Opsional)"
                    className="w-full px-2.5 py-1 text-xs font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
                  />
                </div>
              ) : (
                <div>
                  <p className="font-semibold text-black">
                    {renderHighlightedText(input.waliKelas)}
                  </p>
                  {input.nipWaliKelas?.trim() && (
                    <p className="text-xs font-mono text-black mt-0.5">
                      NIP. {input.nipWaliKelas.trim()}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="text-center space-y-16 pt-2">
            <div className="space-y-1.5">
              <p className="text-black">Mengetahui,</p>
              {isEditMode && onUpdateInput ? (
                <input
                  type="text"
                  value={input.jabatanKepalaSatuan ?? ''}
                  onChange={(e) =>
                    onUpdateInput({
                      ...input,
                      updatedAt: new Date().toISOString(),
                      jabatanKepalaSatuan: e.target.value,
                    })
                  }
                  placeholder="Contoh: Plt. Kepala UPTD SPNF SKB Kabupaten Gianyar"
                  className="w-full max-w-md mx-auto px-3 py-1.5 text-center text-sm font-medium bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
                />
              ) : (
                <p className="font-medium text-black">
                  {input.jabatanKepalaSatuan?.trim() ||
                    'Kepala UPTD SPNF SKB Kabupaten Gianyar'}
                </p>
              )}
            </div>
            {isEditMode && onUpdateInput ? (
              <div className="space-y-1.5 flex flex-col items-center">
                <input
                  type="text"
                  value={input.kepalaSatuan}
                  onChange={(e) =>
                    onUpdateInput({
                      ...input,
                      updatedAt: new Date().toISOString(),
                      kepalaSatuan: e.target.value,
                    })
                  }
                  placeholder="Nama Kepala / Plt. Kepala Satuan"
                  className="w-full max-w-sm mx-auto px-3 py-1.5 text-center text-sm font-semibold bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
                />
                <input
                  type="text"
                  value={input.nipKepalaSatuan ?? ''}
                  onChange={(e) =>
                    onUpdateInput({
                      ...input,
                      updatedAt: new Date().toISOString(),
                      nipKepalaSatuan: e.target.value,
                    })
                  }
                  placeholder="NIP Kepala / Plt. Kepala Satuan (Opsional)"
                  className="w-full max-w-xs mx-auto px-3 py-1 text-center text-xs font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55"
                />
              </div>
            ) : (
              <div>
                <p className="font-semibold text-black">
                  {renderHighlightedText(input.kepalaSatuan)}
                </p>
                {input.nipKepalaSatuan?.trim() && (
                  <p className="text-xs font-mono text-black mt-0.5">
                    NIP. {input.nipKepalaSatuan.trim()}
                  </p>
                )}
              </div>
            )}
          </div>
        </footer>
        </div>
      </article>
    </div>
  );
};
