import { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PageRoute, VaultDocumentItem, VaultDocumentStatus } from '../types';
import { STANDARD_APPLICATION_DOCUMENTS } from '../utils/storage';
import { getCurrentDateLabel } from '../data/opportunities';
import {
  createCloudDocumentEntry,
  createVaultSignedUrl,
  deleteVaultDocument,
  formatFileSize,
  formatMimeLabel,
  updateCloudDocument,
  uploadVaultDocument,
  validateVaultFile,
  VAULT_FILE_ACCEPT,
} from '../lib/documentVaultService';

interface DocumentVaultPageProps {
  documents: VaultDocumentItem[];
  onSaveDocuments: (next: VaultDocumentItem[]) => void;
  onSetDocuments: (next: VaultDocumentItem[]) => void;
  onNavigate: (page: PageRoute) => void;
  isCloudMode?: boolean;
  isBackendConfigured?: boolean;
  userId?: string | null;
}

const STATUS_OPTIONS: VaultDocumentStatus[] = ['Ready', 'In progress', 'Not started'];

interface ActiveSignedLink {
  docId: string;
  url: string;
  mode: 'open' | 'download';
  filename: string;
}

export function DocumentVaultPage({
  documents,
  onSaveDocuments,
  onSetDocuments,
  onNavigate,
  isCloudMode = false,
  isBackendConfigured = false,
  userId = null,
}: DocumentVaultPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Shared rename & local/checklist form state
  const [newName, setNewName] = useState('');
  const [newStatus, setNewStatus] = useState<VaultDocumentStatus>(
    isCloudMode ? 'Ready' : 'Not started'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Cloud upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadStatus, setUploadStatus] = useState<VaultDocumentStatus>('Ready');
  const [isUploading, setIsUploading] = useState(false);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudSuccess, setCloudSuccess] = useState<string | null>(null);
  const [activeSignedLink, setActiveSignedLink] = useState<ActiveSignedLink | null>(null);

  const canUploadCloud = Boolean(isCloudMode && userId);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCloudError(null);
    setCloudSuccess(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validation = validateVaultFile(file);
    if (!validation.ok) {
      setSelectedFile(null);
      setCloudError(validation.error);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    setSelectedFile(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canUploadCloud || !userId) return;
    setCloudError(null);
    setCloudSuccess(null);

    if (!selectedFile) {
      setCloudError('Please select a file to upload (PDF, PNG, JPEG, WEBP, DOC, DOCX, or TXT).');
      return;
    }

    setIsUploading(true);
    const result = await uploadVaultDocument(userId, selectedFile, uploadStatus, uploadTitle);
    setIsUploading(false);

    if (!result.ok || !result.data) {
      setCloudError(result.error || 'Could not upload your file.');
      return;
    }

    onSetDocuments([result.data, ...documents]);
    setSelectedFile(null);
    setUploadTitle('');
    setUploadStatus('Ready');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setCloudSuccess(`Uploaded "${result.data.name}" privately.`);
  };

  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    if (!canUploadCloud || !userId) {
      const next: VaultDocumentItem[] = [
        {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          status: newStatus,
          updatedAt: getCurrentDateLabel(),
        },
        ...documents,
      ];
      onSaveDocuments(next);
      setNewName('');
      setNewStatus('Not started');
      return;
    }

    setCloudError(null);
    setCloudSuccess(null);
    setBusyDocId('create-checklist');
    const result = await createCloudDocumentEntry(userId, trimmed, newStatus);
    setBusyDocId(null);

    if (!result.ok || !result.data) {
      setCloudError(result.error || 'Could not save document entry.');
      return;
    }

    onSetDocuments([result.data, ...documents]);
    setNewName('');
    setNewStatus('Not started');
    setCloudSuccess(`Added "${result.data.name}" to your vault.`);
  };

  const handleStatusChange = async (doc: VaultDocumentItem, status: VaultDocumentStatus) => {
    if (!canUploadCloud || !userId) {
      onSaveDocuments(
        documents.map((item) =>
          item.id === doc.id ? { ...item, status, updatedAt: getCurrentDateLabel() } : item
        )
      );
      return;
    }

    setCloudError(null);
    setBusyDocId(doc.id);
    const result = await updateCloudDocument(userId, doc, { status });
    setBusyDocId(null);

    if (!result.ok || !result.data) {
      setCloudError(result.error || 'Could not update document status.');
      return;
    }

    onSetDocuments(documents.map((item) => (item.id === doc.id ? result.data! : item)));
  };

  const handleDelete = async (doc: VaultDocumentItem) => {
    if (!canUploadCloud || !userId) {
      onSaveDocuments(documents.filter((item) => item.id !== doc.id));
      return;
    }

    setCloudError(null);
    setCloudSuccess(null);
    setBusyDocId(doc.id);
    const result = await deleteVaultDocument(userId, doc);
    setBusyDocId(null);

    if (!result.ok) {
      setCloudError(result.error || 'Could not delete document.');
      return;
    }

    if (activeSignedLink?.docId === doc.id) {
      setActiveSignedLink(null);
    }
    onSetDocuments(documents.filter((item) => item.id !== doc.id));
    setCloudSuccess(`Deleted "${doc.name}".`);
  };

  const startRename = (doc: VaultDocumentItem) => {
    setEditingId(doc.id);
    setEditingName(doc.name);
  };

  const commitRename = async (doc: VaultDocumentItem) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;

    if (!canUploadCloud || !userId) {
      onSaveDocuments(
        documents.map((item) =>
          item.id === doc.id ? { ...item, name: trimmed, updatedAt: getCurrentDateLabel() } : item
        )
      );
      setEditingId(null);
      setEditingName('');
      return;
    }

    setCloudError(null);
    setBusyDocId(doc.id);
    const result = await updateCloudDocument(userId, doc, { name: trimmed });
    setBusyDocId(null);

    if (!result.ok || !result.data) {
      setCloudError(result.error || 'Could not rename document.');
      return;
    }

    onSetDocuments(documents.map((item) => (item.id === doc.id ? result.data! : item)));
    setEditingId(null);
    setEditingName('');
  };

  const handleOpenOrDownload = async (doc: VaultDocumentItem, mode: 'open' | 'download') => {
    if (!canUploadCloud || !userId || !doc.storagePath) return;

    setCloudError(null);
    setBusyDocId(doc.id);
    const result = await createVaultSignedUrl(
      userId,
      doc.storagePath,
      mode === 'download' ? { download: doc.name } : undefined
    );
    setBusyDocId(null);

    if (!result.ok || !result.data) {
      setCloudError(result.error || 'Could not create a temporary private link.');
      return;
    }

    setActiveSignedLink({
      docId: doc.id,
      url: result.data,
      mode,
      filename: doc.name,
    });

    // Safe anchor click (works cleanly inside embedded iframes)
    const linkEl = document.createElement('a');
    linkEl.href = result.data;
    linkEl.rel = 'noopener noreferrer';
    if (mode === 'download') {
      linkEl.download = doc.name;
    } else {
      linkEl.target = '_blank';
    }
    document.body.appendChild(linkEl);
    linkEl.click();
    document.body.removeChild(linkEl);
  };

  const readyCount = documents.filter((d) => d.status === 'Ready').length;
  const uploadedFileCount = documents.filter((d) => Boolean(d.storagePath)).length;

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6 max-w-[920px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] font-heading font-semibold text-[#214C3A] inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {canUploadCloud
                ? 'Document Vault (Private cloud storage)'
                : 'Document Vault (Local only)'}
            </span>
          </p>
          <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            {canUploadCloud
              ? 'Store and track your application documents'
              : 'Track your application documents'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('tracker')}
          className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#214C3A] font-heading text-[13px] font-semibold self-start sm:self-auto"
        >
          Open Application Tracker
        </button>
      </div>

      {/* Mode Notice */}
      {canUploadCloud ? (
        <div className="bg-[#E6EEE7] border border-[#214C3A]/25 rounded-[14px] p-4 sm:p-5 space-y-1">
          <p className="text-[14px] font-semibold text-[#214C3A]">
            Private cloud vault: uploaded files are stored in a private bucket accessible only to
            your signed-in account.
          </p>
          <p className="text-[13px] text-[#252B27]">
            Accepted files: PDF, PNG, JPEG, WEBP, DOC, DOCX, or TXT up to 10 MB each. Opening or
            downloading generates a short-lived 60-second private link.
          </p>
        </div>
      ) : (
        <div className="bg-[#E6EEE7] border border-[#214C3A]/25 rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[14px] font-semibold text-[#214C3A]">
            Local-only vault (signed out): document names are stored only in this browser. No files
            are uploaded to any server while signed out.
          </p>
          {isBackendConfigured && (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold whitespace-nowrap self-start sm:self-auto"
            >
              Sign in to upload private files
            </button>
          )}
        </div>
      )}

      {cloudError && (
        <div
          role="alert"
          className="bg-[#F6E9E2] border border-[#D47A58]/40 rounded-[14px] p-4 flex items-start gap-2.5 text-[#7A2E1B]"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#D47A58]" />
          <p className="text-[14px] font-medium min-w-0 break-words flex-1">{cloudError}</p>
        </div>
      )}

      {cloudSuccess && (
        <div
          role="status"
          className="bg-[#E6EEE7] border border-[#287A52]/30 rounded-[14px] p-4 flex items-start gap-2.5 text-[#214C3A]"
        >
          <Check className="w-5 h-5 shrink-0 mt-0.5 text-[#287A52]" />
          <p className="text-[14px] font-medium min-w-0 break-words flex-1">{cloudSuccess}</p>
        </div>
      )}

      {/* Signed-in Private File Upload Card */}
      {canUploadCloud && (
        <form
          onSubmit={handleUploadSubmit}
          className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
                Upload a private document
              </h2>
              <p className="text-[13px] text-[#737B74]">
                Max 10 MB · PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT
              </p>
            </div>
            {uploadedFileCount > 0 && (
              <span className="text-[12px] font-heading font-semibold text-[#214C3A]">
                {uploadedFileCount} private {uploadedFileCount === 1 ? 'file' : 'files'} stored
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="vault-file-input"
                className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5"
              >
                Choose file
              </label>
              <input
                ref={fileInputRef}
                id="vault-file-input"
                type="file"
                accept={VAULT_FILE_ACCEPT}
                onChange={handleFileChange}
                disabled={isUploading}
                className="block w-full min-h-[44px] text-[13px] text-[#252B27] file:mr-3 file:py-2 file:px-3.5 file:rounded-[8px] file:border file:border-[#E6E5DD] file:text-[13px] file:font-heading file:font-semibold file:bg-[#F7F5EF] file:text-[#214C3A] hover:file:bg-[#E6EEE7] cursor-pointer"
              />
              {selectedFile && (
                <p className="mt-1.5 text-[12px] text-[#214C3A] font-medium truncate">
                  Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="vault-upload-title"
                className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5"
              >
                Document label (optional)
              </label>
              <input
                id="vault-upload-title"
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                disabled={isUploading}
                placeholder="e.g. Official BSc Transcript"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px] text-[#252B27]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="vault-upload-status"
                className="text-[13px] font-heading font-semibold text-[#252B27]"
              >
                Status:
              </label>
              <select
                id="vault-upload-status"
                value={uploadStatus}
                onChange={(e) => setUploadStatus(e.target.value as VaultDocumentStatus)}
                disabled={isUploading}
                className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[14px] font-medium text-[#252B27]"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="min-h-[44px] px-5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-50 disabled:cursor-not-allowed text-white font-heading text-[14px] font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>{isUploading ? 'Uploading...' : 'Upload private file'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Checklist Item Form (local mode primary, or metadata-only checklist item when signed in) */}
      <form
        onSubmit={handleAddChecklistItem}
        className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 space-y-4"
      >
        <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
          {canUploadCloud ? 'Or add a document reminder without a file yet' : 'Add a document name'}
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="vault-doc-name" className="sr-only">
            Document name
          </label>
          <input
            id="vault-doc-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Official BSc Transcript, Motivation Letter..."
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px] text-[#252B27]"
          />

          <label htmlFor="vault-doc-status" className="sr-only">
            Document status
          </label>
          <select
            id="vault-doc-status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as VaultDocumentStatus)}
            className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[14px] font-medium text-[#252B27]"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={busyDocId === 'create-checklist'}
            className={`min-h-[44px] px-5 py-2 rounded-[10px] font-heading text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
              canUploadCloud
                ? 'border border-[#214C3A] text-[#214C3A] bg-white hover:bg-[#F7F5EF]'
                : 'bg-[#214C3A] hover:bg-[#193C2E] text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{busyDocId === 'create-checklist' ? 'Adding...' : 'Add document'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[12px] text-[#737B74]">Quick fill name:</span>
          {STANDARD_APPLICATION_DOCUMENTS.map((docLabel) => (
            <button
              key={docLabel}
              type="button"
              onClick={() => setNewName(docLabel)}
              className="min-h-[32px] px-2.5 py-1 rounded-[8px] border border-[#E6E5DD] bg-[#F7F5EF] hover:bg-[#E6EEE7] text-[12px] font-medium text-[#252B27]"
            >
              {docLabel}
            </button>
          ))}
        </div>
      </form>

      {/* Stored Document List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
            Your documents ({documents.length})
          </h2>
          <span className="text-[13px] font-heading font-semibold text-[#214C3A] tabular-nums">
            {readyCount} ready
          </span>
        </div>

        {documents.length > 0 ? (
          <ul className="space-y-3">
            {documents.map((doc) => {
              const isEditing = editingId === doc.id;
              const isBusy = busyDocId === doc.id;
              const hasPrivateFile = Boolean(doc.storagePath && canUploadCloud);
              const signedLinkForDoc =
                activeSignedLink && activeSignedLink.docId === doc.id ? activeSignedLink : null;

              return (
                <li
                  key={doc.id}
                  className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            aria-label="Rename document"
                            className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#214C3A] bg-white text-[14px]"
                          />
                          <button
                            type="button"
                            onClick={() => commitRename(doc)}
                            disabled={isBusy}
                            aria-label="Save name"
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] bg-[#214C3A] text-white shrink-0"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel rename"
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#737B74] shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <p className="font-heading text-[15px] font-bold text-[#252B27] truncate max-w-full">
                              {doc.name}
                            </p>
                            {doc.storagePath && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#E6EEE7] text-[#214C3A] text-[11px] font-heading font-semibold shrink-0">
                                <Lock className="w-3 h-3" />
                                {formatMimeLabel(doc.mimeType, doc.storagePath)}
                                {typeof doc.fileSize === 'number'
                                  ? ` · ${formatFileSize(doc.fileSize)}`
                                  : ''}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-[#737B74] mt-0.5">
                            Updated {doc.updatedAt}
                            {!doc.storagePath && canUploadCloud ? ' · Checklist entry (no file)' : ''}
                          </p>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {hasPrivateFile && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenOrDownload(doc, 'open')}
                            disabled={isBusy}
                            aria-label={`Open ${doc.name}`}
                            className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#214C3A]/30 bg-[#F7F5EF] hover:bg-[#E6EEE7] text-[#214C3A] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenOrDownload(doc, 'download')}
                            disabled={isBusy}
                            aria-label={`Download ${doc.name}`}
                            className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        </>
                      )}

                      <select
                        value={doc.status}
                        disabled={isBusy}
                        aria-label={`Status for ${doc.name}`}
                        onChange={(e) =>
                          handleStatusChange(doc, e.target.value as VaultDocumentStatus)
                        }
                        className={`min-h-[40px] px-3 py-1.5 rounded-[10px] border text-[13px] font-heading font-semibold ${
                          doc.status === 'Ready'
                            ? 'bg-[#E6EEE7] border-[#287A52]/30 text-[#287A52]'
                            : doc.status === 'In progress'
                              ? 'bg-[#F6E9E2] border-[#B7791F]/30 text-[#B7791F]'
                              : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#737B74]'
                        }`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startRename(doc)}
                          disabled={isBusy}
                          aria-label={`Rename ${doc.name}`}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(doc)}
                        disabled={isBusy}
                        aria-label={`Delete ${doc.name}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] hover:bg-[#F6E9E2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {signedLinkForDoc && (
                    <div className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <span className="text-[#737B74]">
                        Temporary private link ready (expires in 60 seconds):
                      </span>
                      <a
                        href={signedLinkForDoc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={
                          signedLinkForDoc.mode === 'download'
                            ? signedLinkForDoc.filename
                            : undefined
                        }
                        className="font-heading font-semibold text-[#214C3A] underline inline-flex items-center gap-1"
                      >
                        <span>
                          {signedLinkForDoc.mode === 'download' ? 'Download file' : 'Open file'}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-8 text-center space-y-2">
            <FileText className="w-8 h-8 text-[#737B74] mx-auto" />
            <p className="font-heading text-[17px] font-bold text-[#252B27]">
              {canUploadCloud ? 'No documents uploaded yet' : 'No documents listed yet'}
            </p>
            <p className="text-[14px] text-[#737B74]">
              {canUploadCloud
                ? 'Upload a private PDF, image, Word document, or text file above to store it safely in your vault.'
                : 'Add document names above to track whether your CV, transcripts, or reference letters are ready.'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
