import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideClientHydration, withEventReplay, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';
import { authInterceptor } from './core/auth/auth.interceptor';
import { apiOriginInterceptor } from './core/http/api-origin.interceptor';
import { busyInterceptor } from './core/http/busy';
import { latinSearchInterceptor } from './core/script/latin-search.interceptor';
import { ScriptService } from './core/script/script.service';
import { SeoTitleStrategy } from './core/seo/seo-title.strategy';
import { routes } from './app.routes';
import { reloadOnStaleChunk } from './core/stale-chunk';
import { CARD_CONFIG } from '../theme/ui/card';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    CARD_CONFIG,
    provideHttpClient(withFetch(), withInterceptors([busyInterceptor, latinSearchInterceptor, authInterceptor, apiOriginInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withNavigationErrorHandler(reloadOnStaleChunk),
    ),
    { provide: TitleStrategy, useClass: SeoTitleStrategy },
    provideAppInitializer(() => inject(ScriptService).init()),
    provideClientHydration(withEventReplay(), withHttpTransferCacheOptions({ includePostRequests: true })),
  ],
};
