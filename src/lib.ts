import { langs, type Lang } from './site';

/** For pages built ahead of time. */
export const langPaths = () =>
  langs.map((lang) => ({ params: { lang: lang === 'en' ? undefined : lang }, props: { lang } }));

/** For pages made on request. Returns undefined for addresses that are not a language. */
export const langOf = (param: string | undefined): Lang | undefined =>
  !param ? 'en' : param === 'ko' ? 'ko' : undefined;

export const notFound = () => new Response(null, { status: 404 });

/** English lives at /, Korean at /ko/. */
export const href = (lang: Lang, path = '') => `${lang === 'en' ? '/' : `/${lang}/`}${path}`;

export const formatDate = (date: string, lang: Lang) =>
  new Date(date).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-GB', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
