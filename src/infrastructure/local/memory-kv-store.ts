import type { KeyValueStore } from '@/domain/ports';

/** Almacenamiento puramente en memoria (nunca escribe en AsyncStorage ni en la nube) para el Modo Demo. */
export class MemoryKeyValueStore implements KeyValueStore {
  private readonly data = new Map<string, unknown>();

  async get<T>(key: string, fallback: T): Promise<T> {
    if (!this.data.has(key)) return fallback;
    return this.data.get(key) as T;
  }

  async set(key: string, value: unknown): Promise<void> {
    this.data.set(key, value);
  }

  async remove(key: string): Promise<void> {
    this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }
}
