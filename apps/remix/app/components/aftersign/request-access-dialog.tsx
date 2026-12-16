import { formatPath } from '@documenso/lib/constants/app';
import { Button } from '@documenso/ui/primitives/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@documenso/ui/primitives/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@documenso/ui/primitives/form/form';
import { Input } from '@documenso/ui/primitives/input';
import { Textarea } from '@documenso/ui/primitives/textarea';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLingui } from '@lingui/react';
import { CheckCircle2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

export type RequestAccessSource = 'landing' | 'signin' | 'signin-denied' | 'signup' | 'signup-denied';

type RequestAccessDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: RequestAccessSource;
  initialEmail?: string;
};

// Aftersign is only for Aftergroup clients for now. Anyone else, or anyone whose sign-in or sign-up
// was refused, gets this short form; it emails the Aftersign team (see api+/request-access.ts).
export const RequestAccessDialog = ({ open, onOpenChange, source, initialEmail = '' }: RequestAccessDialogProps) => {
  const { i18n } = useLingui();
  const lang = i18n.locale === 'bg' ? 'bg' : 'en';
  const t = COPY[lang];
  const [status, setStatus] = useState<'idle' | 'sent' | 'error' | 'limited'>('idle');

  const form = useForm<TRequestAccessForm>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: {
      name: '',
      company: '',
      email: initialEmail,
      phone: '',
      message: '',
      website: '',
    },
  });

  useEffect(() => {
    if (open) {
      setStatus('idle');
      form.reset({ ...form.getValues(), email: initialEmail || form.getValues('email') });
    }
  }, [open, initialEmail]);

  const onSubmit = async (values: TRequestAccessForm) => {
    const body = new FormData();

    for (const [key, value] of Object.entries(values)) {
      body.append(key, value ?? '');
    }

    body.append('source', source);
    body.append('lang', lang);

    try {
      const response = await fetch(formatPath('/api/request-access'), { method: 'post', body });

      if (response.status === 429) {
        setStatus('limited');

        return;
      }

      setStatus(response.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  };

  const isDenied = source === 'signin-denied' || source === 'signup-denied';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="request-access-dialog">
        {status === 'sent' ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
            <CheckCircle2Icon className="h-10 w-10 text-documenso-500" aria-hidden="true" />
            <DialogTitle>{t.sentTitle}</DialogTitle>
            <DialogDescription>{t.sentBody}</DialogDescription>
            <Button type="button" variant="outline" className="mt-2" onClick={() => onOpenChange(false)}>
              {t.close}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t.title}</DialogTitle>
              <DialogDescription>{isDenied ? t.deniedBody : t.body}</DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-y-3">
                <fieldset className="flex flex-col gap-y-3" disabled={form.formState.isSubmitting}>
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.name}</FormLabel>
                        <FormControl>
                          <Input autoComplete="name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="company"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.company}</FormLabel>
                        <FormControl>
                          <Input autoComplete="organization" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.email}</FormLabel>
                        <FormControl>
                          <Input type="email" autoComplete="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.phone}</FormLabel>
                        <FormControl>
                          <Input type="tel" autoComplete="tel" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t.message}</FormLabel>
                        <FormControl>
                          <Textarea rows={3} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="absolute -left-[9999px] h-0 w-0 opacity-0"
                    {...form.register('website')}
                  />

                  {(status === 'error' || status === 'limited') && (
                    <p role="alert" className="text-destructive text-sm">
                      {status === 'limited' ? t.limited : t.error}
                    </p>
                  )}

                  <Button type="submit" size="lg" className="mt-2" loading={form.formState.isSubmitting}>
                    {t.submit}
                  </Button>
                </fieldset>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

const makeSchema = (t: (typeof COPY)['bg']) =>
  z.object({
    name: z.string().trim().min(2, { message: t.required }),
    company: z.string().trim().min(2, { message: t.required }),
    email: z.string().trim().email({ message: t.invalidEmail }),
    phone: z.string().trim().max(40),
    message: z.string().trim().max(2000),
    website: z.string(),
  });

type TRequestAccessForm = z.infer<ReturnType<typeof makeSchema>>;

const COPY = {
  bg: {
    title: 'Заявете достъп',
    body: 'Засега Aftersign е достъпен само за клиенти на Aftergroup. Оставете данните си и ще се свържем с вас.',
    deniedBody:
      'Този имейл още няма достъп до Aftersign. Засега той е само за клиенти на Aftergroup. Оставете данните си и ще се свържем с вас.',
    name: 'Име и фамилия',
    company: 'Фирма',
    email: 'Имейл',
    phone: 'Телефон (по желание)',
    message: 'Какво искате да подписвате? (по желание)',
    submit: 'Изпратете заявката',
    sentTitle: 'Получихме заявката ви',
    sentBody: 'Ще се свържем с вас скоро.',
    close: 'Затвори',
    error: 'Заявката не беше изпратена. Опитайте отново след малко.',
    limited: 'Изпратихте няколко заявки за кратко време. Опитайте отново след час.',
    required: 'Попълнете това поле.',
    invalidEmail: 'Имейлът не е във валиден формат.',
  },
  en: {
    title: 'Request access',
    body: 'For now Aftersign is only available to Aftergroup clients. Leave your details and we’ll get in touch.',
    deniedBody:
      'This email doesn’t have access to Aftersign yet. For now it’s only available to Aftergroup clients. Leave your details and we’ll get in touch.',
    name: 'Full name',
    company: 'Company',
    email: 'Email',
    phone: 'Phone (optional)',
    message: 'What would you like to sign? (optional)',
    submit: 'Send request',
    sentTitle: 'We got your request',
    sentBody: 'We’ll be in touch soon.',
    close: 'Close',
    error: 'The request wasn’t sent. Please try again in a moment.',
    limited: 'You sent several requests in a short time. Please try again in an hour.',
    required: 'Please fill in this field.',
    invalidEmail: 'This email doesn’t look valid.',
  },
};
