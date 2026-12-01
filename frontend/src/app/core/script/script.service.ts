import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ApplicationRef, Injectable, PLATFORM_ID, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { User } from '../auth/user.model';
import { API_URL } from '../http/api';
import { busyContext } from '../http/busy';
import { Script, convertScript } from './serbian-script';

const SCRIPT_KEY = 'fk_script';

const PENDING_CLASS = 'script-pending';

const SKIP = 'script,style,code,pre,textarea,kbd,samp,svg,[translate="no"],.notranslate,[contenteditable]';

const ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];

export const SCRIPT_OPTIONS: { value: Script; label: string }[] = [
  { value: 'lat', label: 'Latinica' },
  { value: 'cir', label: 'Ћирилица' },
];

@Injectable({ providedIn: 'root' })
export class ScriptService {
  readonly #document = inject(DOCUMENT);
  readonly #browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #http = inject(HttpClient);
  readonly #auth = inject(AuthService);
  readonly #appRef = inject(ApplicationRef);
  #observer: MutationObserver | null = null;

  readonly #script = signal<Script>(this.#read());
  readonly script = this.#script.asReadonly();

  constructor() {
    effect(() => {
      const preferred = this.#auth.currentUser()?.script;
      if (preferred && preferred !== untracked(this.#script)) {
        this.#apply(preferred);
      }
    });
  }

  init(): void {
    if (!this.#browser) {
      return;
    }
    this.#appRef.whenStable().then(() => {
      this.#convertTree(this.#document.documentElement);
      this.#document.documentElement.classList.remove(PENDING_CLASS);
      this.#observe();
    });
  }

  set(script: Script): void {
    if (script === this.#script()) {
      return;
    }
    this.#apply(script);
    if (this.#auth.isAuthenticated()) {
      this.#http.patch<User>(`${API_URL}/auth/me/script`, { script }, { context: busyContext(false) }).subscribe({
        next: (user) => this.#auth.storeUser(user),
        error: () => undefined,
      });
    }
  }

  toggle(): void {
    this.set(this.#script() === 'cir' ? 'lat' : 'cir');
  }

  #apply(script: Script): void {
    this.#script.set(script);
    if (!this.#browser) {
      return;
    }
    try {
      if (script === 'cir') {
        localStorage.setItem(SCRIPT_KEY, script);
      } else {
        localStorage.removeItem(SCRIPT_KEY);
      }
    } catch {
      /* empty */
    }
    this.#document.documentElement.lang = script === 'cir' ? 'sr-Cyrl' : 'sr-Latn';
    if (this.#observer) {
      this.#convertTree(this.#document.documentElement);
    }
  }

  #read(): Script {
    if (!this.#browser) {
      return 'lat';
    }
    try {
      return localStorage.getItem(SCRIPT_KEY) === 'cir' ? 'cir' : 'lat';
    } catch {
      return 'lat';
    }
  }

  #observe(): void {
    this.#observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          this.#convertText(mutation.target as Text);
        } else if (mutation.type === 'attributes') {
          this.#convertAttribute(mutation.target as Element, mutation.attributeName ?? '');
        } else {
          mutation.addedNodes.forEach((node) => this.#convertNode(node));
        }
      }
    });
    this.#observer.observe(this.#document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTES,
    });
  }

  #convertNode(node: Node): void {
    if (node.nodeType === Node.TEXT_NODE) {
      this.#convertText(node as Text);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      this.#convertTree(node as Element);
    }
  }

  #convertTree(root: Element): void {
    if (root.closest(SKIP)) {
      return;
    }
    for (const element of [root, ...Array.from(root.querySelectorAll(ATTRIBUTES.map((name) => `[${name}]`).join(',')))]) {
      ATTRIBUTES.forEach((name) => this.#convertAttribute(element, name));
    }
    const walker = this.#document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      this.#convertText(node as Text);
    }
  }

  #convertText(node: Text): void {
    const value = node.nodeValue;
    if (!value || !node.parentElement || node.parentElement.closest(SKIP)) {
      return;
    }
    const next = convertScript(value, this.#script());
    if (next !== value) {
      node.nodeValue = next;
    }
  }

  #convertAttribute(element: Element, name: string): void {
    const value = element.getAttribute(name);
    if (!value || element.closest(SKIP)) {
      return;
    }
    const next = convertScript(value, this.#script());
    if (next !== value) {
      element.setAttribute(name, next);
    }
  }
}
