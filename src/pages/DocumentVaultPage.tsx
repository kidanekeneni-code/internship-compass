import { useState } from 'react';
import { FileText, Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import { PageRoute, VaultDocumentItem, VaultDocumentStatus } from '../types';
import { STANDARD_APPLICATION_DOCUMENTS } from '../utils/storage';
import { getCurrentDateLabel } from '../data/opportunities';

interface DocumentVaultPageProps {
  documents: VaultDocumentItem[];
  onSaveDocuments: (next: VaultDocumentItem[]) => void;
  onNavigate: (page: PageRoute) => void;
}

const STATUS_OPTIONS: VaultDocumentStatus[] = ['Ready', 'In progress', 'Not started'];

export function DocumentVaultPage({
  documents,
  onSaveDocuments,
  onNavigate,
}: DocumentVaultPageProps) {
  const [newName, setNewName] = useState('');
  const [newStatus, setNewStatus] = useState<VaultDocumentStatus>('Not started');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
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
  };

  const handleStatusChange = (id: string, status: VaultDocumentStatus) => {
    onSaveDocuments(
      documents.map((doc) =>
        doc.id === id ? { ...doc, status, updatedAt: getCurrentDateLabel() } : doc
      )
    );
  };

  const handleDelete = (id: string) => {
    onSaveDocuments(documents.filter((doc) => doc.id !== id));
  };

  const startRename = (doc: VaultDocumentItem) => {
    setEditingId(doc.id);
    setEditingName(doc.name);
  };

  const commitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    onSaveDocuments(
      documents.map((doc) =>
        doc.id === id ? { ...doc, name: trimmed, updatedAt: getCurrentDateLabel() } : doc
      )
    );
    setEditingId(null);
    setEditingName('');
  };

  const readyCount = documents.filter((d) => d.status === 'Ready').length;

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6 max-w-[920px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
            Document Vault (Local only)
          </p>
          <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            Track your application documents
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

      {/* Mandatory exact notice */}
      <div className="bg-[#E6EEE7] border border-[#214C3A]/25 rounded-[14px] p-4 sm:p-5">
        <p className="text-[14px] font-semibold text-[#214C3A]">
          Local vault: document names are stored only in this browser. No file is uploaded to any
          server in this build.
        </p>
      </div>

      {/* Add Document Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 space-y-4"
      >
        <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
          Add a document name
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
            className="min-h-[44px] px-5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add document</span>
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
              return (
                <li
                  key={doc.id}
                  className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          aria-label="Rename document"
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#214C3A] bg-white text-[14px]"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(doc.id)}
                          aria-label="Save name"
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] bg-[#214C3A] text-white"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#737B74]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-heading text-[15px] font-bold text-[#252B27] truncate">
                          {doc.name}
                        </p>
                        <p className="text-[12px] text-[#737B74]">Updated {doc.updatedAt}</p>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={doc.status}
                      aria-label={`Status for ${doc.name}`}
                      onChange={(e) =>
                        handleStatusChange(doc.id, e.target.value as VaultDocumentStatus)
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
                        aria-label={`Rename ${doc.name}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      aria-label={`Delete ${doc.name}`}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] hover:bg-[#F6E9E2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-8 text-center space-y-2">
            <FileText className="w-8 h-8 text-[#737B74] mx-auto" />
            <p className="font-heading text-[17px] font-bold text-[#252B27]">
              No documents listed yet
            </p>
            <p className="text-[14px] text-[#737B74]">
              Add document names above to track whether your CV, transcripts, or reference letters
              are ready.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
