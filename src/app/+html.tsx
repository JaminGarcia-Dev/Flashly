import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import React from 'react';

/**
 * Documento HTML raíz para la versión Web / PWA instalable en iOS Safari y Android Chrome.
 * Android e iOS nativos (APK / IPA) ignoran este archivo completamente.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es-MX" data-origin="flashly-jamingarcia-dev">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="author" content="José Jamin Garcia Garcia (JaminGarcia-Dev)" />
        <meta name="copyright" content="© 2026 José Jamin Garcia Garcia" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover, interactive-widget=resizes-content"
        />
        <meta name="theme-color" content="#000000" />
        <meta
          name="description"
          content="Flashly UTSV — Comunidad universitaria en tiempo real: tu momento diario, historias, apoyo escolar y chat del campus."
        />

        {/* Soporte PWA instalable en iPhone y iPad (Safari) */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Flashly" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />

        {/* Manifiesto PWA para Android / Chrome / Desktop */}
        <link rel="manifest" href="/manifest.json" />

        <ScrollViewStyleReset />

        <style
          dangerouslySetInnerHTML={{
            __html: `
              *, *::before, *::after {
                box-sizing: border-box;
              }
              :root {
                --sat: env(safe-area-inset-top, 0px);
                --sab: env(safe-area-inset-bottom, 0px);
              }
              html, body, #root {
                height: 100%;
                height: 100dvh;
                max-height: 100dvh;
                width: 100%;
                max-width: 100vw;
                overflow: hidden;
                overflow-x: hidden;
                background-color: #000000;
                overscroll-behavior-y: contain;
                -webkit-tap-highlight-color: transparent;
                -webkit-overflow-scrolling: touch;
              }
              img, video {
                -webkit-user-drag: none;
                user-select: none;
                -webkit-touch-callout: none;
              }
              #root, #root *:not(input):not(textarea):not([contenteditable="true"]) {
                user-select: none;
                -webkit-user-select: none;
                -webkit-touch-callout: none;
              }
              input, textarea {
                user-select: text;
                -webkit-user-select: text;
              }
              @media print {
                html, body {
                  display: none !important;
                }
              }
              @media (prefers-color-scheme: light) {
                html, body, #root {
                  background-color: #F2F2F7;
                }
              }
              @media (min-width: 768px) {
                body {
                  background-color: #050507;
                  display: flex;
                  justify-content: center;
                }
                @media (prefers-color-scheme: light) {
                  body {
                    background-color: #E5E7EB;
                  }
                }
                #root {
                  width: 100%;
                  max-width: 1440px;
                  box-shadow: 0 0 48px rgba(0, 0, 0, 0.45);
                }
                html[data-wide="true"] #root {
                  max-width: 1520px;
                }
              }
              *:focus-visible,
              html[data-focus-rings="true"] *:focus {
                outline: 2.5px solid #0072B2 !important;
                outline-offset: 2px !important;
              }
              html[data-vision="high_contrast"] *:focus-visible,
              html[data-vision="high_contrast"] *:focus {
                outline: 3px solid #FFEA00 !important;
                outline-offset: 2px !important;
              }
              html[data-calm="true"] * {
                animation-duration: 0.01ms !important;
                transition-duration: 0.01ms !important;
              }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                (function () {
                  var hadController = Boolean(navigator.serviceWorker.controller);
                  var refreshing = false;
                  navigator.serviceWorker.addEventListener('controllerchange', function () {
                    if (!hadController || refreshing) return;
                    refreshing = true;
                    window.location.reload();
                  });
                  window.addEventListener('load', function () {
                    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function (reg) {
                      reg.update().catch(function () {});
                      window.addEventListener('pageshow', function () {
                        reg.update().catch(function () {});
                      });
                      document.addEventListener('visibilitychange', function () {
                        if (document.visibilityState === 'visible') {
                          reg.update().catch(function () {});
                        }
                      });
                    }).catch(function () {});
                  });
                })();
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
