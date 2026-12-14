import { VaultDocumentItem, VaultDocumentStatus } from '../types';
import { getCurrentDateLabel } from '../data/opportunities';
import { supabase } from './supabaseClient';
import { SyncResult } from './userSyncService';

export const DOCUMENT_VAULT_BUCKET = 'document-vault';
export const MAX_VAULT_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_VAULT_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
] as const;

export const ALLOWED_VAULT_EXTENSIONS: Record<string, (typeof ALLOWED_VAULT_MIME_TYPES)[number]> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain',
};

export const VAULT_FILE_ACCEPT =
  '.pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt,application/pdf,image/png,image/jpeg,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

const VALID_STATUSES: VaultDocumentStatus[] = ['Ready', 'In progress', 'Not started'];

function formatDbDate(iso?: string | null): string {
  if (!iso) return getCurrentDateLabel();
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return getCurrentDateLabel();
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getFileExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() || '';
  const dotIdx = base.lastIndexOf('.');
  if (dotIdx <= 0) return '';
  return base.slice(dotIdx).toLowerCase();
}

export type FileValidationResult =
  | {
      ok: true;
      mimeType: string;
      extension: string;
    }
  | {
      ok: false;
      error: string;
    };

export function validateVaultFile(file: {
  name: string;
  size: number;
  type?: string;
}): FileValidationResult {
  if (!file || !file.name) {
    return { ok: false, error: 'Please choose a file to upload.' };
  }

  if (file.size <= 0) {
    return { ok: false, error: 'The selected file is empty (0 bytes).' };
  }

  if (file.size > MAX_VAULT_FILE_SIZE_BYTES) {
    return {
      ok: false,
      error: `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 10 MB.`,
    };
  }

  const ext = getFileExtension(file.name);
  const expectedMime = ALLOWED_VAULT_EXTENSIONS[ext];
  if (!expectedMime) {
    return {
      ok: false,
      error: 'Unsupported file format. Allowed formats: PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT.',
    };
  }

  const rawType = (file.type || '').trim().toLowerCase();
  const normalisedType = rawType === 'image/jpg' ? 'image/jpeg' : rawType;

  if (normalisedType) {
    const isAllowedMime = (ALLOWED_VAULT_MIME_TYPES as readonly string[]).includes(normalisedType);
    if (!isAllowedMime) {
      return {
        ok: false,
        error: 'Unsupported file type. Allowed formats: PDF, PNG, JPEG, WEBP, DOC, DOCX, TXT.',
      };
    }
  }

  return {
    ok: true,
    mimeType: normalisedType || expectedMime,
    extension: ext,
  };
}

export function buildSafeStoragePath(userId: string, originalFilename: string): string {
  const cleanUserId = userId.trim();
  if (!cleanUserId || cleanUserId.includes('/') || cleanUserId.includes('\\') || cleanUserId.includes('..')) {
    throw new Error('Invalid user identifier for private storage path.');
  }

  const rawBase = (originalFilename || '').split(/[/\\]/).pop() || 'document';
  const ext = getFileExtension(rawBase);
  const nameWithoutExt = ext ? rawBase.slice(0, -ext.length) : rawBase;

  const sanitisedStem = nameWithoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 80);

  const safeStem = sanitisedStem || 'document';
  const safeExt = ALLOWED_VAULT_EXTENSIONS[ext] ? ext : '';
  const safeFilename = `${Date.now()}-${safeStem}${safeExt}`;
  const path = `${cleanUserId}/${safeFilename}`;

  if (path.includes('..') || !path.startsWith(`${cleanUserId}/`)) {
    throw new Error('Generated storage path failed safety validation.');
  }

  return path;
}

export function formatFileSize(bytes?: number): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1).replace(/\.0$/, '')} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1).replace(/\.0$/, '')} MB`;
}

export function formatMimeLabel(mimeType?: string, filename?: string): string {
  const lower = (mimeType || '').toLowerCase();
  if (lower === 'application/pdf') return 'PDF';
  if (lower === 'image/png') return 'PNG';
  if (lower === 'image/jpeg' || lower === 'image/jpg') return 'JPEG';
  if (lower === 'image/webp') return 'WEBP';
  if (lower === 'application/msword') return 'DOC';
  if (lower === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return 'DOCX';
  }
  if (lower === 'text/plain') return 'TXT';

  const ext = filename ? getFileExtension(filename) : '';
  if (ext) return ext.slice(1).toUpperCase();
  return 'File';
}

interface DocumentRow {
  id: string;
  name: string;
  status: string;
  storage_path: string | null;
  file_size: number | null;
  mime_type: string | null;
  updated_at: string | null;
  created_at: string | null;
}

function mapRowToVaultItem(row: DocumentRow): VaultDocumentItem {
  const status = VALID_STATUSES.includes(row.status as VaultDocumentStatus)
    ? (row.status as VaultDocumentStatus)
    : 'Ready';

  return {
    id: row.id,
    dbId: row.id,
    name: row.name || 'Untitled document',
    status,
    updatedAt: formatDbDate(row.updated_at || row.created_at),
    storagePath: row.storage_path || undefined,
    fileSize: typeof row.file_size === 'number' ? row.file_size : undefined,
    mimeType: row.mime_type || undefined,
  };
}

export async function loadCloudDocuments(userId: string): Promise<SyncResult<VaultDocumentItem[]>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  if (!userId) return { ok: false, error: 'Sign in required.' };

  try {
    const { data, error } = await supabase
      .from('documents')
      .select('id, name, status, storage_path, file_size, mime_type, created_at, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, error: error.message || 'Could not load your documents.' };
    }

    const items = ((data as DocumentRow[] | null) || []).map(mapRowToVaultItem);
    return { ok: true, data: items };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not load your documents.',
    };
  }
}

export async function uploadVaultDocument(
  userId: string,
  file: File,
  status: VaultDocumentStatus = 'Ready',
  customTitle?: string
): Promise<SyncResult<VaultDocumentItem>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  if (!userId) return { ok: false, error: 'Please sign in to upload files.' };

  const validation = validateVaultFile(file);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  let storagePath: string;
  try {
    storagePath = buildSafeStoragePath(userId, file.name);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid filename.',
    };
  }

  try {
    const { error: uploadError } = await supabase.storage
      .from(DOCUMENT_VAULT_BUCKET)
      .upload(storagePath, file, {
        contentType: validation.mimeType,
        upsert: false,
      });

    if (uploadError) {
      return {
        ok: false,
        error: uploadError.message || 'Could not upload file to private storage.',
      };
    }

    const displayName = (customTitle || '').trim() || file.name;
    const { data: insertedRow, error: insertError } = await supabase
      .from('documents')
      .insert({
        user_id: userId,
        name: displayName,
        status,
        storage_path: storagePath,
        file_size: file.size,
        mime_type: validation.mimeType,
      })
      .select('id, name, status, storage_path, file_size, mime_type, created_at, updated_at')
      .single();

    if (insertError || !insertedRow) {
      // Clean up orphaned storage object if metadata save fails
      await supabase.storage.from(DOCUMENT_VAULT_BUCKET).remove([storagePath]);
      return {
        ok: false,
        error: insertError?.message || 'File uploaded, but saving document record failed.',
      };
    }

    return { ok: true, data: mapRowToVaultItem(insertedRow as DocumentRow) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Upload failed. Please try again.',
    };
  }
}

export async function createCloudDocumentEntry(
  userId: string,
  name: string,
  status: VaultDocumentStatus
): Promise<SyncResult<VaultDocumentItem>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  if (!userId) return { ok: false, error: 'Please sign in first.' };

  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: 'Please enter a document name.' };

  try {
    const { data, error } = await supabase
      .from('documents')
      .insert({
        user_id: userId,
        name: trimmed,
        status,
        storage_path: null,
        file_size: null,
        mime_type: null,
      })
      .select('id, name, status, storage_path, file_size, mime_type, created_at, updated_at')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not save document entry.' };
    }

    return { ok: true, data: mapRowToVaultItem(data as DocumentRow) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not save document entry.',
    };
  }
}

export async function updateCloudDocument(
  userId: string,
  doc: VaultDocumentItem,
  patch: { name?: string; status?: VaultDocumentStatus }
): Promise<SyncResult<VaultDocumentItem>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  if (!userId) return { ok: false, error: 'Please sign in first.' };

  const targetId = doc.dbId || doc.id;
  if (!targetId) return { ok: false, error: 'Missing document record ID.' };

  const payload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (typeof patch.name === 'string') {
    const trimmed = patch.name.trim();
    if (!trimmed) return { ok: false, error: 'Document name cannot be empty.' };
    payload.name = trimmed;
  }
  if (patch.status) {
    payload.status = patch.status;
  }

  try {
    const { data, error } = await supabase
      .from('documents')
      .update(payload)
      .eq('id', targetId)
      .eq('user_id', userId)
      .select('id, name, status, storage_path, file_size, mime_type, created_at, updated_at')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not update document.' };
    }

    return { ok: true, data: mapRowToVaultItem(data as DocumentRow) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not update document.',
    };
  }
}

export async function createVaultSignedUrl(
  userId: string,
  storagePath: string,
  options?: { download?: string | boolean }
): Promise<SyncResult<string>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  if (!userId) return { ok: false, error: 'Please sign in to access private files.' };
  if (!storagePath || storagePath.includes('..') || !storagePath.startsWith(`${userId}/`)) {
    return { ok: false, error: 'Invalid private storage path.' };
  }

  try {
    const { data, error } = await supabase.storage
      .from(DOCUMENT_VAULT_BUCKET)
      .createSignedUrl(
        storagePath,
        60,
        options?.download ? { download: options.download } : undefined
      );

    if (error || !data?.signedUrl) {
      return {
        ok: false,
        error: error?.message || 'Could not generate a short-lived private link.',
      };
    }

    if (!/^https?:\/\//i.test(data.signedUrl)) {
      return { ok: false, error: 'Received an unexpected file URL format.' };
    }

    return { ok: true, data: data.signedUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not open private file.',
    };
  }
}

export async function deleteVaultDocument(
  userId: string,
  doc: VaultDocumentItem
): Promise<SyncResult<void>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  if (!userId) return { ok: false, error: 'Please sign in first.' };

  const targetId = doc.dbId || doc.id;
  if (!targetId) return { ok: false, error: 'Missing document record ID.' };

  try {
    if (doc.storagePath) {
      if (!doc.storagePath.startsWith(`${userId}/`) || doc.storagePath.includes('..')) {
        return { ok: false, error: 'Cannot delete file outside your private folder.' };
      }

      const { error: removeError } = await supabase.storage
        .from(DOCUMENT_VAULT_BUCKET)
        .remove([doc.storagePath]);

      if (removeError && !/not found/i.test(removeError.message || '')) {
        return {
          ok: false,
          error: removeError.message || 'Could not delete the stored file.',
        };
      }
    }

    const { error: deleteError } = await supabase
      .from('documents')
      .delete()
      .eq('id', targetId)
      .eq('user_id', userId);

    if (deleteError) {
      return {
        ok: false,
        error: deleteError.message || 'Could not delete the document record.',
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not delete document.',
    };
  }
}
