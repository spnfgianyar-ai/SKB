import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  ExternalLink,
  FolderOpen,
  HardDriveDownload,
  Link2,
  Loader2,
  Sheet,
  Unlink,
} from 'lucide-react';
import {
  APPS_SCRIPT_CODE,
  type WorkspaceResources,
} from '../utils/appsScriptSync';

interface GoogleWorkspacePanelProps {
  webAppUrl: string;
  isConnected: boolean;
  isTestingConnection: boolean;
  isSyncing: boolean;
  isLoadingFromCloud: boolean;
  resources: WorkspaceResources | null;
  lastSyncedAt: string | null;
  pendingLocalPhotoCount: number;
  statusMessage: { type: 'success' | 'error'; text: string } | null;
  onSaveUrlAndTest: (url: string) => void;
  onDisconnect: () => void;
  onRequestSaveToCloud: () => void;
  onRequestLoadFromCloud: () => void;
}

export const GoogleWorkspacePanel: React.FC<GoogleWorkspacePanelProps> = ({
  webAppUrl,
  isConnected,
  isTestingConnection,
  isSyncing,
  isLoadingFromCloud,
  resources,
  lastSyncedAt,
  pendingLocalPhotoCount,
  statusMessage,
  onSaveUrlAndTest,
  onDisconnect,
  onRequestSaveToCloud,
  onRequestLoadFromCloud,
}) => {
  const [urlDraft, setUrlDraft] = useState(webAppUrl);
  const [showGuide, setShowGuide] = useState(!webAppUrl);
  const [copiedCode, setCopiedCode] = useState(false);

  const busy = isTestingConnection || isSyncing || isLoadingFromCloud;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 3000);
    } catch {
      // ignore clipboard errors gracefully
    }
  };

  return (
    <div className="bg-[#FBF9F5] border border-[#D6CEBE] rounded-xl p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Sheet className="w-4 h-4 text-black shrink-0" />
            <h3 className="font-serif text-base font-semibold text-black">
              Database Google Sheets &amp; Foto Google Drive (Tanpa API)
            </h3>
          </div>
          <p className="text-xs text-black leading-relaxed max-w-3xl">
            Simpan database murid &amp; draf narasi langsung ke file <strong>Google Sheets</strong> dan foto karya anak ke folder <strong>Google Drive</strong> Anda melalui <strong>Google Apps Script</strong> (gratis, langsung di akun Google Anda tanpa perlu mengaktifkan Google Cloud API).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
        >
          <span>{showGuide ? 'Sembunyikan Panduan Script' : 'Lihat Panduan & Kode Apps Script'}</span>
          {showGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Input URL Web App + Primary Action Buttons */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <div className="relative flex-1">
          <Link2 className="w-4 h-4 text-black absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="Tempel URL Web App Google Apps Script: https://script.google.com/macros/s/.../exec"
            aria-label="URL Web App Google Apps Script"
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#D6CEBE] rounded-lg text-black placeholder:text-black/55 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 focus:border-[#14532D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSaveUrlAndTest(urlDraft)}
            disabled={busy}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-black bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#EEF4EF] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isTestingConnection ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
            <span>
              {isTestingConnection
                ? 'Menghubungkan...'
                : isConnected
                ? 'Perbarui & Uji Koneksi'
                : 'Hubungkan URL'}
            </span>
          </button>

          {isConnected && (
            <>
              <button
                type="button"
                onClick={onRequestSaveToCloud}
                disabled={busy}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-lg hover:bg-[#CBE0D0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSyncing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudUpload className="w-4 h-4" />
                )}
                <span>
                  {isSyncing
                    ? 'Menyimpan ke Sheets & Drive...'
                    : 'Simpan ke Google Sheets & Drive'}
                </span>
              </button>

              <button
                type="button"
                onClick={onRequestLoadFromCloud}
                disabled={busy}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLoadingFromCloud ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <HardDriveDownload className="w-4 h-4" />
                )}
                <span>
                  {isLoadingFromCloud
                    ? 'Memuat...'
                    : 'Muat dari Google Sheets'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUrlDraft('');
                  onDisconnect();
                }}
                disabled={busy}
                title="Putuskan tautan Web App"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Putuskan</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Connected Status & Quick Links */}
      {isConnected && (
        <div className="pt-3 border-t border-[#E5DFD3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-black">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Terhubung ke Spreadsheet:{' '}
              <strong>{resources?.spreadsheetName || 'Google Sheets Rapor KB'}</strong>
            </span>
            {pendingLocalPhotoCount > 0 && (
              <span className="px-2 py-0.5 bg-amber-100 border border-amber-400 rounded font-medium">
                {pendingLocalPhotoCount} foto lokal menunggu diunggah ke Drive
              </span>
            )}
            {lastSyncedAt && (
              <span>
                Sinkronisasi terakhir:{' '}
                <strong>
                  {new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </strong>
              </span>
            )}
          </div>

          {resources && (resources.spreadsheetUrl || resources.photoFolderUrl) && (
            <div className="flex flex-wrap items-center gap-2">
              {resources.spreadsheetUrl && (
                <a
                  href={resources.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0"
                >
                  <Sheet className="w-3.5 h-3.5" />
                  <span>Buka Google Sheets</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {resources.photoFolderUrl && (
                <a
                  href={resources.photoFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-black bg-white border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Buka Folder Foto Drive</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible 3-Step Setup Guide & Copyable Apps Script Code */}
      {showGuide && (
        <div className="bg-white border border-[#E5DFD3] rounded-lg p-4 space-y-3 text-xs text-black">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="font-semibold text-sm text-black">
              Cara Pasang Database Google Sheets &amp; Drive (Sekali Saja, Tanpa API)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://sheets.new"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-md hover:bg-[#EEF4EF] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Buat Google Sheets Baru</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-black bg-[#DCE9DF] border border-[#14532D] rounded-md hover:bg-[#CBE0D0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedCode ? 'Kode Tersalin!' : 'Salin Kode Apps Script'}</span>
              </button>
            </div>
          </div>

          <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
            <li>
              Buka file <strong>Google Sheets</strong> baru di Google Drive Anda (misal beri nama <em>Database Rapor KB SKB Gianyar</em>), lalu klik menu <strong>Ekstensi &rarr; Apps Script</strong>.
            </li>
            <li>
              Hapus contoh kode di editor, klik tombol <strong>Salin Kode Apps Script</strong> di atas, tempelkan, lalu tekan ikon <strong>Simpan (Ctrl+S)</strong>.
            </li>
            <li>
              Klik <strong>Terapkan (Deploy) &rarr; Deployment baru</strong>, pilih jenis <strong>Aplikasi Web</strong>, atur <em>Jalankan sebagai: Saya</em> dan <em>Yang memiliki akses: Siapa saja (Anyone)</em>, setujui izin Drive/Sheets milik Anda sendiri, lalu salin URL berakhiran <code>/exec</code> ke kolom di atas dan klik <strong>Hubungkan URL</strong>.
            </li>
          </ol>

          <details className="pt-1">
            <summary className="cursor-pointer font-medium text-black underline underline-offset-2">
              Lihat pratinjau kode Apps Script
            </summary>
            <pre className="mt-2 p-3 max-h-56 overflow-auto bg-[#FBF9F5] border border-[#E5DFD3] rounded-md font-mono text-[11px] leading-relaxed text-black">
              {APPS_SCRIPT_CODE}
            </pre>
          </details>
        </div>
      )}

      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`p-3 text-xs font-medium text-black rounded-lg border ${
            statusMessage.type === 'error'
              ? 'bg-red-50 border-red-300'
              : 'bg-[#EEF4EF] border-[#14532D]/30'
          }`}
        >
          {statusMessage.text}
        </div>
      )}
    </div>
  );
};
