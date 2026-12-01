import { HttpInterceptorFn } from '@angular/common/http';
import { toLatin } from './serbian-script';

const SEARCH_KEYS = ['search', 'pretraga', 'q'];

export const latinSearchInterceptor: HttpInterceptorFn = (request, next) => {
  let changed = request;
  for (const key of SEARCH_KEYS) {
    const param = changed.params.get(key);
    if (param && toLatin(param) !== param) {
      changed = changed.clone({ params: changed.params.set(key, toLatin(param)) });
    }
  }
  const body = changed.body;
  if (body && typeof body === 'object' && !(body instanceof FormData) && !(body instanceof Blob)) {
    const record = body as Record<string, unknown>;
    const fixes = SEARCH_KEYS.filter((key) => typeof record[key] === 'string' && toLatin(record[key] as string) !== record[key]);
    if (fixes.length) {
      changed = changed.clone({ body: { ...record, ...Object.fromEntries(fixes.map((key) => [key, toLatin(record[key] as string)])) } });
    }
  }
  return next(changed);
};
