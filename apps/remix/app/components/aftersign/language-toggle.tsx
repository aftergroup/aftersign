import { formatPath } from '@documenso/lib/constants/app';
import { getLanguageDirection, type SupportedLanguageCodes } from '@documenso/lib/constants/i18n';
import { dynamicActivate } from '@documenso/lib/utils/i18n';
import { cn } from '@documenso/ui/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@documenso/ui/primitives/dropdown-menu';
import { useLingui } from '@lingui/react';
import { GlobeIcon } from 'lucide-react';

type LanguageOption = {
  code: SupportedLanguageCodes;
  label: string;
  name: string;
};

// Aftersign: the fully translated languages, each under its own name. The rest stay available from
// the command menu. The choice is stored with an "explicit" flag so it also wins over a document's
// own language on signing pages.
const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'bg', label: 'БГ', name: 'Български' },
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'el', label: 'ΕΛ', name: 'Ελληνικά' },
  { code: 'es', label: 'ES', name: 'Español' },
  { code: 'ro', label: 'RO', name: 'Română' },
  { code: 'sr-Latn', label: 'SR', name: 'Srpski' },
  { code: 'ar', label: 'ع', name: 'العربية' },
  { code: 'zh', label: '中', name: '简体中文' },
];

export const AfterLanguageToggle = ({ className }: { className?: string }) => {
  const { i18n } = useLingui();
  const current = LANGUAGE_OPTIONS.find((language) => language.code === i18n.locale);

  const choose = async (lang: string) => {
    if (lang === i18n.locale) {
      return;
    }

    await dynamicActivate(lang);

    const formData = new FormData();
    formData.append('lang', lang);
    formData.append('explicit', '1');

    await fetch(formatPath('/api/locale'), { method: 'post', body: formData });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Език / Language: ${current?.name ?? i18n.locale}`}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-t-arch border border-border px-2.5 font-semibold text-xs tracking-wide outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent',
          className,
        )}
      >
        <GlobeIcon aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
        {current?.label ?? i18n.locale.toUpperCase()}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="z-[60]">
        <DropdownMenuRadioGroup value={i18n.locale} onValueChange={(lang) => void choose(lang)}>
          {LANGUAGE_OPTIONS.map((language) => (
            <DropdownMenuRadioItem
              key={language.code}
              value={language.code}
              lang={language.code}
              dir={getLanguageDirection(language.code)}
              className="cursor-pointer"
            >
              {language.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
