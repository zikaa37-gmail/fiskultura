import { DestroyRef, effect, inject, Injectable, PLATFORM_ID, signal, untracked } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { API_URL } from '../http/api';

const REFRESH_MS = 300_000;

export interface RemoteSuggestions {
  open: number;
  url: string;
}

@Injectable({ providedIn: 'root' })
export class SuggestionsStatusService {
  readonly #http = inject(HttpClient);
  readonly #auth = inject(AuthService);
  readonly #document = inject(DOCUMENT);

  readonly open = signal(0);
  readonly suggestions = signal(0);
  readonly drafts = signal(0);
  readonly remote = signal<RemoteSuggestions | null>(null);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }
    effect(() => {
      if (this.#auth.isEditor()) {
        untracked(() => this.refresh());
      } else {
        this.open.set(0);
        this.suggestions.set(0);
        this.drafts.set(0);
        this.remote.set(null);
      }
    });
    const tick = () => this.#document.visibilityState === 'visible' && this.refresh();
    const timer = setInterval(tick, REFRESH_MS);
    this.#document.addEventListener('visibilitychange', tick);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.#document.removeEventListener('visibilitychange', tick);
    });
  }

  refresh(): void {
    if (!this.#auth.isEditor()) {
      return;
    }
    this.#http.get<{ open: number; suggestions: number; drafts: number; remote: RemoteSuggestions | null }>(`${API_URL}/admin/news-suggestions/pending`).subscribe({
      next: ({ open, suggestions, drafts, remote }) => {
        this.open.set(open);
        this.suggestions.set(suggestions);
        this.drafts.set(drafts);
        this.remote.set(remote);
      },
      error: () => undefined,
    });
  }
}
