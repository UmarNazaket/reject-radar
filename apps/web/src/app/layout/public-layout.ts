import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { I18n } from '../core/i18n';
import { LegalLinks } from '../legal/legal-links';
import { FORM_FIELD_DEFAULTS } from './form-field-defaults';
import { LanguageSelect } from './language-select';

/** Sign-in screens: the brand, the language switch and one card. */
@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, LanguageSelect, LegalLinks],
  providers: [FORM_FIELD_DEFAULTS],
  template: `
    <header class="flex items-center justify-between px-4 py-3 sm:px-6">
      <a routerLink="/" class="flex items-center gap-2 text-lg font-semibold text-slate-900"><img src="brand/rejectlens-mark.svg" alt="" width="28" height="28" />{{ i18n.t('web.app.name') }}</a>
      <div class="flex items-center gap-4">
        <a routerLink="/pricing" class="text-sm text-sky-700 underline">{{ i18n.t('web.pricing.title') }}</a>
        <app-language-select />
      </div>
    </header>
    <main class="mx-auto w-full max-w-md px-4 pb-16 pt-6">
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <router-outlet />
      </div>
      <app-legal-links class="mt-6 block" />
    </main>
  `,
})
export class PublicLayout {
  protected readonly i18n = inject(I18n);
}
