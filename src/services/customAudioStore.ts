import { AudioCatalogEntry } from '../data/audioCatalog';

export type AudioAvailabilityStatus = 'custom' | 'bundled' | 'missing_tts';

export interface CustomAudioMeta {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  updatedAt: string;
  targetPath: string;
}

const DB_NAME = 'iyilikler_diyari_audio_v1';
const STORE_NAME = 'recordings';

const objectUrlCache = new Map<string, string>();
const customMetaCache = new Map<string, CustomAudioMeta>();
const bundledProbeCache = new Map<string, string | null>();
let initialized = false;
let initPromise: Promise<void> | null = null;

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB error'));
  });
}

class CustomAudioStore {
  public async init(): Promise<void> {
    if (initialized) return;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      try {
        const db = await openAudioDb();
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => {
            const rows = (req.result || []) as Array<CustomAudioMeta & { blob?: Blob }>;
            for (const row of rows) {
              if (row.blob) {
                const url = URL.createObjectURL(row.blob);
                objectUrlCache.set(row.id, url);
                customMetaCache.set(row.id, {
                  id: row.id,
                  fileName: row.fileName,
                  mimeType: row.mimeType,
                  size: row.size,
                  updatedAt: row.updatedAt,
                  targetPath: row.targetPath,
                });
              }
            }
            resolve();
          };
          req.onerror = () => resolve();
        });
        db.close();
      } catch {
        // Fallback silently if IndexedDB unavailable
      } finally {
        initialized = true;
      }
    })();

    return initPromise;
  }

  public getCustomObjectUrl(cueId: string): string | null {
    return objectUrlCache.get(cueId) || null;
  }

  public getCustomObjectUrlByPath(candidatePath: string): string | null {
    const clean = candidatePath.replace(/^\.?\//, '');
    for (const [id, meta] of customMetaCache.entries()) {
      if (meta.targetPath === clean) {
        return objectUrlCache.get(id) || null;
      }
    }
    return null;
  }

  public getCustomMeta(cueId: string): CustomAudioMeta | null {
    return customMetaCache.get(cueId) || null;
  }

  public async saveCustomAudio(
    cueId: string,
    targetPath: string,
    file: Blob,
    fileName: string
  ): Promise<{ meta: CustomAudioMeta; serverSaved: boolean }> {
    await this.init();
    const prev = objectUrlCache.get(cueId);
    if (prev) {
      try {
        URL.revokeObjectURL(prev);
      } catch {}
    }

    const mimeType = file.type || 'audio/mpeg';
    const meta: CustomAudioMeta = {
      id: cueId,
      fileName,
      mimeType,
      size: file.size,
      updatedAt: new Date().toLocaleString('tr-TR'),
      targetPath: targetPath.replace(/^\.?\//, ''),
    };

    const url = URL.createObjectURL(file);
    objectUrlCache.set(cueId, url);
    customMetaCache.set(cueId, meta);

    try {
      const db = await openAudioDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ ...meta, blob: file });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // ignore IDB write errors
    }

    // Attempt server-side audio file save (Express or PHP FTP host)
    let serverSaved = false;
    try {
      if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
        const { apiClient } = await import('./apiClient');
        const fd = new FormData();
        fd.append('action', 'upload');
        fd.append('target_path', meta.targetPath);
        fd.append('audio', file, fileName);
        const res = await fetch('api/audio.php', {
          method: 'POST',
          credentials: 'include',
          headers: apiClient.getAuthHeaders(),
          body: fd,
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const json = await res.json();
          if (json?.ok) serverSaved = true;
        }
      }
    } catch {
      // Expected on static offline HTML without server
    }

    return { meta, serverSaved };
  }

  public async deleteCustomAudio(cueId: string): Promise<void> {
    await this.init();
    const prev = objectUrlCache.get(cueId);
    if (prev) {
      try {
        URL.revokeObjectURL(prev);
      } catch {}
    }
    objectUrlCache.delete(cueId);
    customMetaCache.delete(cueId);

    try {
      const db = await openAudioDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(cueId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      db.close();
    } catch {}
  }

  public async probeBundledUrl(url: string): Promise<boolean> {
    const clean = url.replace(/^\.?\//, '');
    if (bundledProbeCache.has(clean)) {
      return bundledProbeCache.get(clean) !== null;
    }
    try {
      const res = await fetch(clean, { method: 'HEAD' });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      // Distinguish genuine binary/audio files from Vite SPA HTML index fallback
      const isRealAudio =
        res.ok &&
        !ct.includes('text/html') &&
        (ct.includes('audio') || ct.includes('octet-stream') || ct === '');
      bundledProbeCache.set(clean, isRealAudio ? clean : null);
      return isRealAudio;
    } catch {
      bundledProbeCache.set(clean, null);
      return false;
    }
  }

  public async getEntryAvailability(entry: AudioCatalogEntry): Promise<{
    status: AudioAvailabilityStatus;
    playableUrl: string | null;
    meta: CustomAudioMeta | null;
  }> {
    await this.init();
    const customUrl = this.getCustomObjectUrl(entry.id);
    if (customUrl) {
      return {
        status: 'custom',
        playableUrl: customUrl,
        meta: this.getCustomMeta(entry.id),
      };
    }

    for (const p of entry.defaultPaths) {
      const ok = await this.probeBundledUrl(p);
      if (ok) {
        return { status: 'bundled', playableUrl: p, meta: null };
      }
    }

    return { status: 'missing_tts', playableUrl: null, meta: null };
  }
}

export const customAudioStore = new CustomAudioStore();
