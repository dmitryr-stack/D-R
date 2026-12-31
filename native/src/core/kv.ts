import Storage from 'expo-sqlite/kv-store';
export const kv = { get: (k: string) => Storage.getItemSync(k), set: (k: string, v: string) => Storage.setItemSync(k, v) };
