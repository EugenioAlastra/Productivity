export type SyncStatus = "synced" | "pending" | "syncing" | "error";

export interface SyncRecord<T = unknown> {
  id: string;
  ownerId: string;
  entityType: string;
  payload: T;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  syncStatus: SyncStatus;
}

export interface LocalSyncRecord<T = unknown> extends SyncRecord<T> {
  key: string;
}

export function resolveLastWriteWins<T>(
  local: SyncRecord<T>,
  remote: SyncRecord<T>,
): SyncRecord<T> {
  if (local.id !== remote.id || local.entityType !== remote.entityType)
    throw new Error("Cannot merge different records");
  const localTime = Date.parse(local.deletedAt ?? local.updatedAt);
  const remoteTime = Date.parse(remote.deletedAt ?? remote.updatedAt);
  if (localTime === remoteTime) {
    return remote.deletedAt && !local.deletedAt ? remote : local;
  }
  return localTime > remoteTime ? local : remote;
}

export function pendingRecord<T>(
  entityType: string,
  ownerId: string,
  payload: T & { id: string; createdAt?: string },
  now = new Date(),
): SyncRecord<T> {
  const timestamp = now.toISOString();
  return {
    id: payload.id,
    ownerId,
    entityType,
    payload,
    createdAt: payload.createdAt ?? timestamp,
    updatedAt: timestamp,
    syncStatus: "pending",
  };
}

export function tombstone<T>(
  record: SyncRecord<T>,
  now = new Date(),
): SyncRecord<T> {
  const timestamp = now.toISOString();
  return {
    ...record,
    deletedAt: timestamp,
    updatedAt: timestamp,
    syncStatus: "pending",
  };
}

export function migrationKey(ownerId: string, databaseVersion: number) {
  return `${ownerId}:dexie-v${databaseVersion}`;
}

export function remoteRecordId(entityType: string, localId: string) {
  const input = `${entityType}:${localId}`;
  const words = [2166136261, 2246822507, 3266489909, 668265263];
  for (let word = 0; word < words.length; word++) {
    for (let index = 0; index < input.length; index++) {
      words[word] ^= input.charCodeAt(index) + word * 31;
      words[word] = Math.imul(words[word], 16777619 + word * 2) >>> 0;
    }
  }
  const hex = words.map((value) => value.toString(16).padStart(8, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
