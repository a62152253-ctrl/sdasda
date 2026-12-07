import type { SceneData } from '../core/types';
import {
  LocalSceneStorage,
  type RecoveryDraftSummary,
  type StorageSaveResult,
} from './LocalSceneStorage';

export interface AutosaveStatus {
  state: 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
  lastSavedAt: number | null;
  backend?: 'indexeddb' | 'localstorage' | 'memory';
  errorCode?: 'quota_exceeded' | 'unavailable' | 'unknown';
  errorMessage?: string;
  hasUnsavedChanges: boolean;
}

export class AutosaveManager {
  public readonly local: LocalSceneStorage;
  private timer: number | null = null;
  private pendingKey: string | null = null;
  private pendingScene: SceneData | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private walRevision = 0;

  private serialize<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation);
    this.queue = result.catch(() => undefined);
    return result;
  }
  private listeners = new Set<(status: AutosaveStatus) => void>();
  private status: AutosaveStatus = {
    state: 'idle',
    lastSavedAt: null,
    hasUnsavedChanges: false,
  };
  private unloadHandler: ((e: BeforeUnloadEvent) => void) | null = null;

  constructor(storage?: LocalSceneStorage) {
    this.local = storage ?? new LocalSceneStorage();
  }

  private setStatus(next: AutosaveStatus): void {
    this.status = next;
    for (const listener of this.listeners) {
      listener(this.status);
    }
  }

  subscribeStatus(listener: (status: AutosaveStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  getStatus(): AutosaveStatus {
    return this.status;
  }

  isDirty(): boolean {
    return this.status.hasUnsavedChanges || this.pendingScene !== null;
  }

  scheduleLocalSave(key: string, scene: SceneData, delayMs = 600): void {
    this.pendingKey = key;
    this.pendingScene = scene;

    // Immediately record operation into synchronous/IndexedDB WAL so closing before timer fires is recoverable
    const revision = ++this.walRevision;
    void this.serialize(async () => {
      // Coalesce superseded full replacements while a storage operation is in flight.
      if (revision !== this.walRevision && this.pendingKey === key) return null;
      return this.local.appendWalEntry(key, {
        kind: 'replace',
        elements: scene.elements,
        files: scene.files,
        appState: scene.appState,
        canvasTitle: scene.appState?.canvasTitle,
      });
    }).then((walRes) => {
        if (revision === this.walRevision && walRes && !walRes.ok && walRes.errorCode === 'quota_exceeded') {
          this.setStatus({
            state: 'error',
            lastSavedAt: this.status.lastSavedAt,
            backend: walRes.backend,
            errorCode: walRes.errorCode,
            errorMessage: walRes.errorMessage,
            hasUnsavedChanges: true,
          });
        }
      }).catch(() => { /* flushNow reports persistent storage failures */ });

    this.setStatus({
      ...this.status,
      state: this.status.state === 'error' ? 'error' : 'dirty',
      hasUnsavedChanges: true,
    });

    if (this.timer !== null) {
      clearTimeout(this.timer);
    }

    const scheduleFn = typeof window !== 'undefined' ? window.setTimeout : setTimeout;
    this.timer = scheduleFn(() => {
      this.timer = null;
      void this.flushNow();
    }, delayMs) as unknown as number;
  }

  async flushNow(): Promise<StorageSaveResult | null> {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const key = this.pendingKey;
    const scene = this.pendingScene;
    if (!key || !scene) return null;

    this.setStatus({
      ...this.status,
      state: 'saving',
    });

    const result = await this.serialize(async () => {
      try {
        const saved = await this.local.save(key, scene);
        if (saved.backend === 'memory' && typeof window !== 'undefined') {
          return { ...saved, ok: false, errorCode: saved.errorCode ?? 'unavailable' as const, errorMessage: saved.errorMessage ?? 'Szkic jest tylko w RAM. Wyeksportuj tablicę, aby zachować zmiany.' };
        }
        return saved;
      } catch (error) {
        return { ok: false, backend: 'memory' as const, savedAt: Date.now(), errorCode: 'unknown' as const, errorMessage: error instanceof Error ? error.message : 'Błąd zapisu szkicu.' };
      }
    });
    if (result.ok) {
      if (this.pendingScene === scene && this.pendingKey === key) {
        this.pendingScene = null;
      }
      this.setStatus({
        state: this.pendingScene ? 'dirty' : 'saved',
        lastSavedAt: result.savedAt,
        backend: result.backend,
        hasUnsavedChanges: this.pendingScene !== null,
      });
    } else {
      this.setStatus({
        state: 'error',
        lastSavedAt: this.status.lastSavedAt,
        backend: result.backend,
        errorCode: result.errorCode,
        errorMessage: result.errorMessage,
        hasUnsavedChanges: true,
      });
    }
    return result;
  }

  attachUnloadGuard(): void {
    if (typeof window === 'undefined' || this.unloadHandler) return;
    this.unloadHandler = (e: BeforeUnloadEvent) => {
      if (this.pendingKey && this.pendingScene) {
        // Synchronous emergency backup to WAL before browser unload tears down async IndexedDB
        if (typeof localStorage !== 'undefined') {
          try {
            localStorage.setItem(
              `excalicanvas_wal_${this.pendingKey}`,
              JSON.stringify([
                {
                  seq: Date.now(),
                  key: this.pendingKey,
                  timestamp: Date.now(),
                  kind: 'replace',
                  elements: this.pendingScene.elements,
                  files: this.pendingScene.files,
                  appState: this.pendingScene.appState,
                  canvasTitle: this.pendingScene.appState?.canvasTitle,
                },
              ]),
            );
          } catch {
            // If quota full, the confirmation prompt below alerts user not to leave blindly
          }
        }
        void this.flushNow();
      }
      if (this.isDirty()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', this.unloadHandler);
  }

  detachUnloadGuard(): void {
    if (typeof window !== 'undefined' && this.unloadHandler) {
      window.removeEventListener('beforeunload', this.unloadHandler);
      this.unloadHandler = null;
    }
  }

  async loadLocalDraft(key: string): Promise<SceneData | null> {
    const recovered = await this.local.recoverWithWal(key);
    return recovered.scene;
  }

  async recoverWithWal(key: string) {
    return this.local.recoverWithWal(key);
  }

  async listRecoveryDrafts(): Promise<RecoveryDraftSummary[]> {
    return this.local.listRecoveryDrafts();
  }

  async clearLocalDraft(key: string): Promise<void> {
    if (this.pendingKey === key) {
      this.pendingScene = null;
      if (this.timer !== null) { clearTimeout(this.timer); this.timer = null; }
    }
    await this.serialize(() => this.local.remove(key));
    if (!this.pendingScene) {
      this.setStatus({ state: 'idle', lastSavedAt: this.status.lastSavedAt, hasUnsavedChanges: false });
    }
  }

  dispose(): void {
    this.detachUnloadGuard();
    if (this.pendingKey && this.pendingScene) {
      void this.flushNow();
    }
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
