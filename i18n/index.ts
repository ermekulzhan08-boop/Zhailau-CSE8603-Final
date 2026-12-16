import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import en from './locales/en.json';
import ru from './locales/ru.json';

export type AppLanguage = 'ru' | 'en';
const storageKey = 'zhailau.language';
let current: AppLanguage = 'ru';
let initializationPromise: Promise<void> | null = null;
let initialized = false;
let writes: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

export const getAppLanguage = () => current;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(language: AppLanguage) {
  if (current === language) return;
  current = language;
  listeners.forEach(listener => listener());
}

export function initI18n(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = AsyncStorage.getItem(storageKey)
      .then(saved => { if (saved === 'ru' || saved === 'en') publish(saved); })
      .catch(error => { console.warn('Could not restore language:', error); })
      .finally(() => { initialized = true; });
  }
  return initializationPromise;
}

export async function changeAppLanguage(language: AppLanguage): Promise<void> {
  if (language !== 'ru' && language !== 'en') return;
  if (!initialized) await initI18n();
  publish(language);
  // Serialize writes so rapid RU / EN taps cannot persist an older selection.
  writes = writes.catch(() => {}).then(() => AsyncStorage.setItem(storageKey, language));
  await writes.catch(error => { console.warn('Could not save language:', error); });
}

export function useAppLanguage(): AppLanguage {
  return useSyncExternalStore(subscribe, getAppLanguage, () => 'ru');
}

export function translateKey(key: string, language: AppLanguage = current): string {
  function lookup(dictionary: unknown): unknown {
    return key.split('.').reduce<unknown>((value, part) =>
      value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined,
      dictionary);
  }
  const value = lookup(language === 'en' ? en : ru) ?? lookup(ru);
  return typeof value === 'string' ? value : key;
}

export function useAppTranslation() {
  const language = useAppLanguage();
  return { language, t: (key: string) => translateKey(key, language) };
}
