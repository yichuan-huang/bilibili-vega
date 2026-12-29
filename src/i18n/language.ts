const languages = ['zh', 'en', 'es'];

export function displayLanguage(preference: string | undefined, locale: string | undefined) {
  if (preference && languages.includes(preference)) return preference;
  const base = String(locale || '')
    .toLowerCase()
    .split(/[-_]/)[0];
  return languages.includes(base) ? base : 'en';
}
