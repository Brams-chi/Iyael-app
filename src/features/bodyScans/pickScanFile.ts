import * as DocumentPicker from 'expo-document-picker';

import { ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_TYPES, isValidAttachment } from '@/core/domain/limits';
import type { ScanAttachment } from '@/core/domain/types';

export type PickResult = { ok: true; file: ScanAttachment } | { ok: false; error: string } | { ok: false; error: null };

/**
 * Abre el selector de archivos limitado a imágenes y PDF. El archivo queda en el
 * caché de la app (no se publica ni se sube). Se valida tipo y tamaño antes de aceptarlo.
 */
export async function pickScanFile(): Promise<PickResult> {
  const result = await DocumentPicker.getDocumentAsync({ type: [...ATTACHMENT_MIME_TYPES], copyToCacheDirectory: true, multiple: false });
  if (result.canceled) return { ok: false, error: null };
  const asset = result.assets[0];
  if (!asset) return { ok: false, error: null };
  const file: ScanAttachment = { name: asset.name.slice(0, 120), mimeType: asset.mimeType ?? '', sizeBytes: asset.size ?? 0, uri: asset.uri };
  if (!isValidAttachment(file)) {
    return { ok: false, error: `Usa una imagen (JPG, PNG, HEIC, WEBP) o un PDF de hasta ${ATTACHMENT_MAX_BYTES / 1024 / 1024} MB.` };
  }
  return { ok: true, file };
}
