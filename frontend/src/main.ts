import { registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Locale colombiano: salarios en pesos ($ 4.200.000) y fechas dd/mm/aaaa
registerLocaleData(localeEsCo);

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
