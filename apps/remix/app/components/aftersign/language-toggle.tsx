import { formatPath } from '@documenso/lib/constants/app';
import { dynamicActivate } from '@documenso/lib/utils/i18n';
import { cn } from '@documenso/ui/lib/utils';
import { useLingui } from '@lingui/react';

// Aftersign: one tap between Bulgarian and English. The choice is stored with an "explicit"
// flag so it also wins over a document's own language on signing pages.
const LANGS = [
  { code: 'bg', label: 'БГ', name: 'Български' },
  { code: 'en', label: 'EN', name: 'English' },
] as const;

export const setAftersignLanguage = async (lang: string) => {
  await dynamicActivate(lang);
  document.documentElement.lang = lang;

  const formData = new FormData();
  formData.append('lang', lang);
  formData.append('explicit', '1');

  await fetch(formatPath('/api/locale'), { method: 'post', body: formData });
};

export const AfterLanguageToggle = ({ className }: { className?: string }) => {
  const { i18n } = useLingui();
  const current = i18n.locale === 'bg' ? 'bg' : 'en';

  const choose = async (lang: string) => {
    if (lang === current) {
      return;
    }

    await setAftersignLanguage(lang);
  };

  return (
    <div
      role="group"
      aria-label="Език / Language"
      className={cn('inline-flex h-8 items-center rounded-t-arch border border-border p-0.5 text-xs', className)}
    >
      {LANGS.map((lang) => (
        <button
          key={lang.code}
          type="button"
          lang={lang.code}
          title={lang.name}
          aria-pressed={current === lang.code}
          onClick={() => void choose(lang.code)}
          className={cn(
            'h-full min-w-9 rounded-t-arch px-2 font-semibold tracking-wide transition-colors duration-150',
            current === lang.code ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {lang.label}
        </button>
      ))}
    </div>
  );
};
