# Product checks

Windows, local ASP.NET Core and SQLite. Synthetic data only.

- 18/18 capture cases passed across Chrome, Edge and Playwright WebKit on three fixtures at two viewport widths. Times ranged from 222 to 476 ms (one observation per case).
- Widget 16,807 bytes or 7,102 gzipped. Deferred renderer 410,432 bytes or 73,578 gzipped.
- Chrome verified duplicate script handling, renderer deferral, stylesheet failure recovery, high-density capture and editor dismissal.
- Product tests passed for registration, session login, cross-account isolation, submission, redaction, diagnostics, duplicate handling, status, search, queued issue delivery with a local simulator, deletion and guest flow.
- 50 sequential report-list requests after five warmups, one report, local loopback including HTTP overhead. Median 1.27 ms and p95 1.98 ms. This does not measure concurrent load or SQL Server speed.
- SQL Server schema generation checked. Live SQL Server, Docker and real GitHub issue creation remain unverified.
## Earlier standalone prototype checks

Synthetic pages on three loopback ports. Playwright ran the installed Chrome and Edge plus Playwright Firefox and WebKit on Windows. Each pair below is desktop / phone-width in milliseconds. Each timing is one local run from the capture action to the editor becoming visible, including automation overhead. These are smoke checks, not production benchmarks.

| Browser | Storefront | Analytics | Account |
| --- | --- | --- | --- |
| Chrome | 406 / 271 | 246 / 256 | 302 / 255 |
| Edge | 452 / 278 | 243 / 250 | 272 / 238 |
| Firefox | 486 / 268 | 252 / 240 | 254 / 240 |
| WebKit | 366 / 274 | 239 / 227 | 222 / 227 |

All 24 scenarios passed. The Windows test session prevented Firefox from creating a tab with its standard sandbox. For the local Firefox run only, the test process used a temporary environment override to disable its content sandbox. This setting is absent from the project. Normal browser settings are unchanged. Chrome and Edge use the same Chromium engine. The mobile viewport and WebKit checks do not establish compatibility with physical phones or Safari.

Chrome also passed the duplicate-loader, delayed renderer, CSS failure, retry, double-density and Escape checks. Bundled script size was 11,862 bytes (5,147 bytes gzip) and the on-demand renderer was 410,432 bytes (73,578 bytes gzip). Compression sizes were measured locally. The lab serves uncompressed files.

See examples/annotating.png for the interactive view, examples/feedback-example.png for the downloaded image, and examples/chrome-4182-mobile-scrolled.png for the masks and embedded frame placeholder.

