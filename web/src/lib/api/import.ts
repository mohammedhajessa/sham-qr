import { apiFetch } from './client.js';

export interface PreviewRow {
  row: number;
  universityNumber: string;
  fullName: string;
  email: string;
  password: string;
  valid: boolean;
  warnings: string[];
}

export interface PreviewResponse {
  rows: PreviewRow[];
  total: number;
  validCount: number;
}

export interface CommitResponse {
  created: number;
  skipped: number;
  errors: { universityNumber: string; reason: string }[];
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const previewImport = (fileBase64: string) =>
  apiFetch<PreviewResponse>('/admin/import/students/preview', {
    method: 'POST',
    body: { fileBase64 },
  });

export const commitImport = (
  rows: Pick<PreviewRow, 'universityNumber' | 'fullName' | 'email' | 'password'>[],
  groupId?: string,
) =>
  apiFetch<CommitResponse>('/admin/import/students/commit', {
    method: 'POST',
    body: { rows, ...(groupId ? { groupId } : {}) },
  });
