import { EnvSchema, type AppEnv } from './schemas';

/** Variables d'environnement Vite validées ; une valeur invalide est ignorée (jamais de crash au chargement). */
export function readEnv(): AppEnv {
  const parsed = EnvSchema.safeParse({
    VITE_GOOGLE_CLIENT_ID: import.meta.env.VITE_GOOGLE_CLIENT_ID || undefined,
    VITE_DRIVE_FOLDER_ID: import.meta.env.VITE_DRIVE_FOLDER_ID || undefined,
    VITE_FIXTURE_MODE: import.meta.env.VITE_FIXTURE_MODE || undefined,
  });
  return parsed.success ? parsed.data : {};
}
