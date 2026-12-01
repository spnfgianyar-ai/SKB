import React, { useRef, useState } from 'react';
import {
  Camera,
  CopyCheck,
  ExternalLink,
  FilePlus2,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { OBSERVATION_TEMPLATES } from '../data/sampleObservations';
import type { FotoDokumentasi, StudentObservationInput } from '../types/rapor';
import { compressImageFile } from '../utils/storage';

interface ObservationFormProps {
  value: StudentObservationInput;
  onChange: (next: StudentObservationInput) => void;
  onGenerate: () => void;
  onSaveToArchive: () => void;
  onApplyClassDefaultsToAll?: () => void;
  onRequestRemovePhoto?: (foto: FotoDokumentasi) => void;
  isGoogleConnected?: boolean;
  onLoadCompleteSample: () => void;
  onLoadPartialSample: () => void;
  onResetEmpty: () => void;
  isGenerating: boolean;
  generationError: string | null;
  saveStatusMessage: string | null;
}

const ELEMEN_OPTIONS: FotoDokumentasi['elemen'][] = [
  'Nilai Agama & Budi Pekerti',
  'Jati Diri',
  'Literasi & STEAM',
  'Kokurikuler',
];

export const ObservationForm: React.FC<ObservationFormProps> = ({
  value,
  onChange,
  onGenerate,
  onSaveToArchive,
  onApplyClassDefaultsToAll,
  onRequestRemovePhoto,
  isGoogleConnected = false,
  onLoadCompleteSample,
  onLoadPartialSample,
  onResetEmpty,
  isGenerating,
  generationError,
  saveStatusMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const updateField = <K extends keyof StudentObservationInput>(
    key: K,
    fieldValue: StudentObservationInput[K]
  ) => {
    onChange({
      ...value,
      updatedAt: new Date().toISOString(),
      [key]: fieldValue,
    });
  };

  const appendTemplate = (
    key:
      | 'obsAgamaBudiPekerti'
      | 'obsJatiDiri'
      | 'obsLiterasiSteam'
      | 'obsKokurikuler',
    templateText: string
  ) => {
    const current = value[key] ?? '';
    if (current.includes(templateText)) return;
    const nextText = current.trim()
      ? `${current.trim()}\n${templateText}`
      : templateText;
    updateField(key, nextText);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remainingSlots = 4 - value.fotoDokumentasi.length;
    if (remainingSlots <= 0) {
      setUploadError('Maksimal 4 foto dokumentasi karya per rapor agar tata letak PDF tetap rapi.');
      return;
    }

    const selectedFiles = Array.from(files);
    const imageFiles = selectedFiles.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setUploadError('Mohon pilih berkas gambar (JPG atau PNG).');
      return;
    }

    const filesToProcess = imageFiles.slice(0, remainingSlots);
    if (imageFiles.length > remainingSlots) {
      setUploadError(
        `Hanya ${remainingSlots} foto pertama yang ditambahkan karena batas maksimal 4 foto per rapor.`
      );
    }

    try {
      const addedPhotos: FotoDokumentasi[] = [];
      for (let i = 0; i < filesToProcess.length; i += 1) {
        const dataUrl = await compressImageFile(filesToProcess[i]);
        addedPhotos.push({
          id: `foto-${Date.now()}-${i}`,
          dataUrl,
          caption: '',
          elemen: 'Literasi & STEAM',
        });
      }
      updateField('fotoDokumentasi', [...value.fotoDokumentasi, ...addedPhotos]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memuat foto.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const updateFoto = (id: string, patch: Partial<FotoDokumentasi>) => {
    updateField(
      'fotoDokumentasi',
      value.fotoDokumentasi.map((f) => (f.id === id ? { ...f, ...patch } : f))
    );
  };

  const removeFoto = (foto: FotoDokumentasi) => {
    if (foto.driveFileId && isGoogleConnected && onRequestRemovePhoto) {
      onRequestRemovePhoto(foto);
      return;
    }
    updateField(
      'fotoDokumentasi',
      value.fotoDokumentasi.filter((f) => f.id !== foto.id)
    );
  };

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl p-6 lg:p-8 space-y-8">
      {/* Toolbar Muat Contoh / Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#E5DFD3]">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-black">
            Lembar Kerja Pendidik KB
          </p>
          <h2 className="text-xl font-semibold text-black mt-1">
            Data Murid &amp; Catatan Observasi
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadCompleteSample}
            className="px-3 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contoh Lengkap
          </button>
          <button
            type="button"
            onClick={onLoadPartialSample}
            className="px-3 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contoh Sebagian Kosong
          </button>
          <button
            type="button"
            onClick={onResetEmpty}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-black bg-white border border-[#E5DFD3] rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Murid Baru</span>
          </button>
        </div>
      </div>

      {/* 01. Identitas Murid & Satuan */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
          <h3 className="text-lg font-semibold text-black">
            01. Identitas Murid &amp; Satuan Pendidikan
          </h3>
          <span className="text-xs text-black">UPTD SPNF SKB Kab. Gianyar</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-black mb-1.5">
              Nama Lengkap / Nama Panggilan Murid
            </label>
            <input
              type="text"
              value={value.namaMurid}
              onChange={(e) => updateField('namaMurid', e.target.value)}
              placeholder="Contoh: Ni Putu Ayu Pradnya Putri (Gek Ayu)"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Usia Saat Penilaian
            </label>
            <input
              type="text"
              value={value.usiaPenilaian}
              onChange={(e) => updateField('usiaPenilaian', e.target.value)}
              placeholder="Contoh: 3 tahun 4 bulan"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Semester / Tahun Ajaran
            </label>
            <input
              type="text"
              value={value.semesterTahunAjaran}
              onChange={(e) => updateField('semesterTahunAjaran', e.target.value)}
              placeholder="Contoh: Ganjil / 2026–2027"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Nomor Induk Murid (Opsional)
            </label>
            <input
              type="text"
              value={value.nomorInduk}
              onChange={(e) => updateField('nomorInduk', e.target.value)}
              placeholder="Contoh: KB-2026-014"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Jenjang / Kelompok Usia
            </label>
            <input
              type="text"
              value={value.kelompokUsia}
              onChange={(e) => updateField('kelompokUsia', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Nama Wali Kelas / Pendidik KB
            </label>
            <input
              type="text"
              value={value.waliKelas}
              onChange={(e) => updateField('waliKelas', e.target.value)}
              placeholder="Contoh: Ni Luh Putu Sari Dewi, S.Pd."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              NIP Wali Kelas (Opsional)
            </label>
            <input
              type="text"
              value={value.nipWaliKelas ?? ''}
              onChange={(e) => updateField('nipWaliKelas', e.target.value)}
              placeholder="Contoh: 19890412 201503 2 004"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Tempat &amp; Tanggal Rapor
            </label>
            <input
              type="text"
              value={value.tanggalRapor}
              onChange={(e) => updateField('tanggalRapor', e.target.value)}
              placeholder="Contoh: Gianyar, 19 Desember 2026"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Jabatan Penandatangan (Kepala / Plt.)
            </label>
            <input
              type="text"
              value={value.jabatanKepalaSatuan ?? ''}
              onChange={(e) => updateField('jabatanKepalaSatuan', e.target.value)}
              placeholder="Contoh: Plt. Kepala UPTD SPNF SKB Kabupaten Gianyar"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              Nama Kepala / Plt. Kepala Satuan
            </label>
            <input
              type="text"
              value={value.kepalaSatuan}
              onChange={(e) => updateField('kepalaSatuan', e.target.value)}
              placeholder="Contoh: I Wayan Sudarma, S.Pd., M.Pd."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black mb-1.5">
              NIP Kepala / Plt. Kepala Satuan (Opsional)
            </label>
            <input
              type="text"
              value={value.nipKepalaSatuan ?? ''}
              onChange={(e) => updateField('nipKepalaSatuan', e.target.value)}
              placeholder="Contoh: 19740817 200012 1 003"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
            />
          </div>
        </div>

        {onApplyClassDefaultsToAll && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 p-3 bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg">
            <p className="text-xs text-black leading-relaxed">
              Identitas kelas (Semester, Kelompok, Wali Kelas &amp; NIP, Jabatan, Nama &amp; NIP Kepala/Plt., Tanggal Rapor) otomatis dipakai untuk draf murid baru.
            </p>
            <button
              type="button"
              onClick={onApplyClassDefaultsToAll}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              <span>Terapkan ke Semua Murid</span>
            </button>
          </div>
        )}
      </section>

      {/* 02. Catatan Observasi Capaian Pembelajaran */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
          <h3 className="text-lg font-semibold text-black">
            02. Catatan Anekdot, Hasil Karya &amp; Ceklis Guru
          </h3>
          <span className="text-xs text-black">Fase Fondasi</span>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-black">
            A. Nilai Agama dan Budi Pekerti
          </label>
          <p className="text-xs text-black leading-relaxed">
            Tuliskan perilaku santun, sikap berdoa, kebiasaan ibadah sesuai keyakinan, kepedulian terhadap tanaman/hewan, serta interaksi berbagi dengan teman. Kosongkan jika belum tersedia (otomatis ditandai [PERLU DILENGKAPI GURU]).
          </p>
          <textarea
            rows={4}
            value={value.obsAgamaBudiPekerti}
            onChange={(e) => updateField('obsAgamaBudiPekerti', e.target.value)}
            placeholder="Catat anekdot/ceklis: misal saat berdoa sebelum makan, menyiram tanaman di kebun SKB, mengucap salam..."
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-black mr-1">Templat Cepat:</span>
            {OBSERVATION_TEMPLATES.agama.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => appendTemplate('obsAgamaBudiPekerti', tpl.text)}
                className="px-2.5 py-1 text-[11px] font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-black">
            B. Jati Diri
          </label>
          <p className="text-xs text-black leading-relaxed">
            Tuliskan kemandirian (sepatu, makan, toilet training), pengenalan &amp; regulasi emosi, kebanggaan identitas diri/budaya lokal Bali, serta keterampilan motorik kasar dan halus.
          </p>
          <textarea
            rows={4}
            value={value.obsJatiDiri}
            onChange={(e) => updateField('obsJatiDiri', e.target.value)}
            placeholder="Catat observasi kemandirian, cara anak menenangkan diri saat kecewa, gerak tari/melompat, meronce..."
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-black mr-1">Templat Cepat:</span>
            {OBSERVATION_TEMPLATES.jatiDiri.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => appendTemplate('obsJatiDiri', tpl.text)}
                className="px-2.5 py-1 text-[11px] font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-black">
            C. Dasar-Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni (STEAM)
          </label>
          <p className="text-xs text-black leading-relaxed">
            Tuliskan kemampuan bertutur &amp; menyimak cerita, konsep bilangan/pola/ukuran/bentuk, eksperimen sains bahan alam, konstruksi/rekayasa sederhana, dan ekspresi seni.
          </p>
          <textarea
            rows={4}
            value={value.obsLiterasiSteam}
            onChange={(e) => updateField('obsLiterasiSteam', e.target.value)}
            placeholder="Catat respon saat mendengarkan buku cerita, mengelompokkan batu/kerang, membilang benda, melukis bahan alam..."
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-black mr-1">Templat Cepat:</span>
            {OBSERVATION_TEMPLATES.literasiSteam.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => appendTemplate('obsLiterasiSteam', tpl.text)}
                className="px-2.5 py-1 text-[11px] font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 03. Kokurikuler & Catatan Tambahan */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
          <h3 className="text-lg font-semibold text-black">
            03. Kokurikuler &amp; Refleksi Tambahan Guru
          </h3>
          <span className="text-xs text-black">Kegiatan Khas Satuan</span>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-black">
            Kokurikuler / Projek Penguatan Profil Lulusan / Kegiatan Khas SKB
          </label>
          <textarea
            rows={3}
            value={value.obsKokurikuler}
            onChange={(e) => updateField('obsKokurikuler', e.target.value)}
            placeholder="Contoh: Projek Kebun Pucuk & Daur Ulang Gianyar, kunjungan pasar tradisional, atau perayaan hari besar..."
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-black mr-1">Templat Cepat:</span>
            {OBSERVATION_TEMPLATES.kokurikuler.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => appendTemplate('obsKokurikuler', tpl.text)}
                className="px-2.5 py-1 text-[11px] font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-black">
            Catatan Khusus Wali Kelas (Opsional)
          </label>
          <textarea
            rows={2}
            value={value.catatanTambahanGuru}
            onChange={(e) => updateField('catatanTambahanGuru', e.target.value)}
            placeholder="Catatan singkat tentang minat menonjol, adaptasi anak, atau apresiasi untuk orang tua..."
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-black">
            Tanggapan / Refleksi Orang Tua / Wali Murid (Opsional)
          </label>
          <p className="text-xs text-black leading-relaxed">
            Jika dikosongkan, bagian ini tampil sebagai kotak bergaris titik-titik pada rapor cetak &amp; PDF untuk diisi tulis tangan orang tua saat penerimaan rapor.
          </p>
          <textarea
            rows={2}
            value={value.tanggapanOrangTua ?? ''}
            onChange={(e) => updateField('tanggapanOrangTua', e.target.value)}
            placeholder="Opsional: catatan tanggapan atau harapan orang tua di rumah..."
            className="w-full px-3.5 py-2.5 text-sm leading-relaxed bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
        </div>
      </section>

      {/* 04. Pertumbuhan, Kehadiran & Dokumentasi Foto */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-stone-200 pb-2">
          <h3 className="text-lg font-semibold text-black">
            04. Pertumbuhan, Kehadiran &amp; Foto Dokumentasi
          </h3>
          <span className="text-xs text-black">Opsional</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-black mb-1">
              Berat Badan (kg)
            </label>
            <input
              type="text"
              value={value.pertumbuhan.beratBadan}
              onChange={(e) =>
                updateField('pertumbuhan', { ...value.pertumbuhan, beratBadan: e.target.value })
              }
              placeholder="14,2"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:border-[#14532D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-black mb-1">
              Tinggi Badan (cm)
            </label>
            <input
              type="text"
              value={value.pertumbuhan.tinggiBadan}
              onChange={(e) =>
                updateField('pertumbuhan', { ...value.pertumbuhan, tinggiBadan: e.target.value })
              }
              placeholder="96,5"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:border-[#14532D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-black mb-1">
              Lingkar Kepala (cm)
            </label>
            <input
              type="text"
              value={value.pertumbuhan.lingkarKepala}
              onChange={(e) =>
                updateField('pertumbuhan', { ...value.pertumbuhan, lingkarKepala: e.target.value })
              }
              placeholder="49,0"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:border-[#14532D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-black mb-1">
              Sakit (hari)
            </label>
            <input
              type="text"
              value={value.kehadiran.sakit}
              onChange={(e) =>
                updateField('kehadiran', { ...value.kehadiran, sakit: e.target.value })
              }
              placeholder="0"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:border-[#14532D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-black mb-1">
              Izin (hari)
            </label>
            <input
              type="text"
              value={value.kehadiran.izin}
              onChange={(e) =>
                updateField('kehadiran', { ...value.kehadiran, izin: e.target.value })
              }
              placeholder="0"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:border-[#14532D]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-black mb-1">
              Tanpa Keterangan (hari)
            </label>
            <input
              type="text"
              value={value.kehadiran.tanpaKeterangan}
              onChange={(e) =>
                updateField('kehadiran', { ...value.kehadiran, tanpaKeterangan: e.target.value })
              }
              placeholder="0"
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-black focus:outline-none focus:border-[#14532D]"
            />
          </div>
        </div>

        {/* Foto Uploader */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-black">
                Foto Karya / Dokumentasi Aktivitas (Maks. 4)
              </p>
              <p className="text-xs text-black">
                Foto dan keterangannya akan dilampirkan dalam dokumen rapor dan file PDF.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={value.fotoDokumentasi.length >= 4}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Tambah Foto</span>
            </button>
          </div>

          {uploadError && (
            <p className="text-xs text-black bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
              {uploadError}
            </p>
          )}

          {value.fotoDokumentasi.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {value.fotoDokumentasi.map((foto) => (
                <div
                  key={foto.id}
                  className="border border-[#E5DFD3] rounded-lg p-3 bg-[#FBF9F5] space-y-2.5"
                >
                  <div className="relative aspect-4/3 overflow-hidden rounded-md bg-stone-200 flex items-center justify-center">
                    {foto.dataUrl ? (
                      <img
                        src={foto.dataUrl}
                        alt={foto.caption || 'Foto karya murid'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-black px-3 text-center">
                        Foto tersimpan di Google Drive
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeFoto(foto)}
                      aria-label="Hapus foto"
                      className="absolute top-2 right-2 p-1.5 bg-white/90 text-black hover:bg-red-50 rounded-md border border-stone-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-black">
                    <span className="font-medium">
                      {foto.driveFileId
                        ? 'Tersimpan di Google Drive'
                        : 'Siap diunggah ke Google Drive'}
                    </span>
                    {foto.driveWebViewLink && (
                      <a
                        href={foto.driveWebViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline underline-offset-2 text-black whitespace-nowrap shrink-0"
                      >
                        <span>Lihat</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <select
                    value={foto.elemen}
                    onChange={(e) =>
                      updateFoto(foto.id, {
                        elemen: e.target.value as FotoDokumentasi['elemen'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D6CEBE] rounded-md text-black"
                  >
                    {ELEMEN_OPTIONS.map((el) => (
                      <option key={el} value={el}>
                        {el}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={foto.caption}
                    onChange={(e) => updateFoto(foto.id, { caption: e.target.value })}
                    placeholder="Keterangan singkat karya/aktivitas..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#D6CEBE] rounded-md text-black placeholder:text-black/55"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Error or Status Notice */}
      {generationError && (
        <div
          role="alert"
          className="p-3.5 text-sm text-black bg-red-50 border border-red-300 rounded-lg"
        >
          {generationError}
        </div>
      )}

      {saveStatusMessage && (
        <div className="p-3 text-xs font-medium text-black bg-[#EEF4EF] border border-[#14532D]/30 rounded-lg">
          {saveStatusMessage}
        </div>
      )}

      {/* Primary Action Bar */}
      <div className="pt-4 border-t border-[#E5DFD3] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onSaveToArchive}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Draf Lokal</span>
        </button>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menyusun Draf Narasi...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Susun Draf Narasi Rapor</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
