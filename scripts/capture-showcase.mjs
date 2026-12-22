#!/usr/bin/env node
/**
 * Reproducible Retina showcase screenshot & OpenGraph card compositor for cpamp-hq/home.
 *
 * Captures synthetic demo views from a local checkout of cpamp-hq/demo/site/ (zero real credentials/PII)
 * at 2x/3x HiDPI scale and composites:
 *   - Paired light & dark framed desktop window WebPs (2720x1760 from 1760x1100 @ 2x)
 *   - Diagonal 58%->42% light/dark split WebPs (hero-split, v2-preview-split)
 *   - 3-phone staggered mobile mockups (2308x1700)
 *   - Bilingual 1200x630 OpenGraph cards (og.jpg, og-zh.jpg)
 *
 * Usage:
 *   DEMO_SITE_DIR=../demo/site node scripts/capture-showcase.mjs
 *   (Requires `puppeteer` or `puppeteer-core` resolvable in NODE_PATH / workspace.)
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '..');
const DEMO_SITE_DIR = path.resolve(
  process.env.DEMO_SITE_DIR || path.join(ROOT_DIR, '..', 'demo', 'site')
);
const OUT_ASSETS_DIR = path.join(ROOT_DIR, 'site', 'assets');
const OUT_IMG_DIR = path.join(OUT_ASSETS_DIR, 'img');

const MIME_BY_EXT = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function startDemoServer(siteDir) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === '/v2') {
      res.writeHead(301, { Location: `/v2/${url.search}` });
      res.end();
      return;
    }
    const rel = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    const diskPath = path.resolve(siteDir, `.${rel}`);
    if (!diskPath.startsWith(siteDir)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
      const ext = path.extname(diskPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(diskPath).pipe(res);
      return;
    }
    const notFound = path.join(siteDir, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(notFound).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://localhost:${addr.port}` });
    });
  });
}

function buildWindowStageHtml(shot, theme) {
  const isDark = theme === 'dark';
  const border = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.11)';
  const dotColor = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.18)';
  const barBg = isDark ? '#0f172a' : '#f1f5f9';
  const barBorder = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.07)';
  const shadow = isDark
    ? '0 30px 64px -18px rgba(0, 0, 0, 0.62), 0 12px 26px -12px rgba(0, 0, 0, 0.44)'
    : '0 28px 60px -18px rgba(15, 23, 42, 0.24), 0 10px 24px -12px rgba(15, 23, 42, 0.14)';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1360px; height: 880px; background: transparent; overflow: hidden; }
    .stage { width: 1360px; height: 880px; padding: 8px 20px 36px; display: flex; align-items: flex-start; justify-content: center; }
    .win { width: 1320px; height: 836px; border-radius: 16px; overflow: hidden; background: ${shot.bg}; border: 1px solid ${border}; box-shadow: ${shadow}; display: flex; flex-direction: column; }
    .bar { height: 26px; padding: 0 14px; display: flex; align-items: center; gap: 7px; background: ${barBg}; border-bottom: 1px solid ${barBorder}; flex: none; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: ${dotColor}; }
    .viewport { flex: 1; overflow: hidden; }
    .viewport img { display: block; width: 100%; height: auto; }
  </style></head><body><div class="stage"><div class="win"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div><div class="viewport"><img src="${shot.dataUrl}" alt="" /></div></div></div></body></html>`;
}

function buildSplitStageHtml(lightShot, darkShot) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1360px; height: 880px; background: transparent; overflow: hidden; }
    .stage { width: 1360px; height: 880px; padding: 8px 20px 36px; display: flex; align-items: flex-start; justify-content: center; }
    .frame { position: relative; width: 1320px; height: 836px; border-radius: 16px; box-shadow: 0 30px 64px -18px rgba(15, 23, 42, 0.34), 0 12px 26px -12px rgba(15, 23, 42, 0.2); }
    .pane { position: absolute; inset: 0; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; }
    .pane.light { background: ${lightShot.bg}; border: 1px solid rgba(15, 23, 42, 0.12); }
    .pane.dark { background: ${darkShot.bg}; border: 1px solid rgba(148, 163, 184, 0.24); clip-path: polygon(58% 0, 100% 0, 100% 100%, 42% 100%); }
    .bar { height: 26px; padding: 0 14px; display: flex; align-items: center; gap: 7px; flex: none; }
    .pane.light .bar { background: #f1f5f9; border-bottom: 1px solid rgba(15, 23, 42, 0.07); }
    .pane.dark .bar { background: #0f172a; border-bottom: 1px solid rgba(148, 163, 184, 0.14); }
    .dot { width: 9px; height: 9px; border-radius: 50%; }
    .pane.light .dot { background: rgba(15, 23, 42, 0.18); }
    .pane.dark .dot { background: rgba(255, 255, 255, 0.22); }
    .viewport { flex: 1; overflow: hidden; }
    .viewport img { display: block; width: 100%; height: auto; }
    .seam { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; border-radius: 16px; }
  </style></head><body><div class="stage"><div class="frame">
    <div class="pane light"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div><div class="viewport"><img src="${lightShot.dataUrl}" alt="" /></div></div>
    <div class="pane dark"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div><div class="viewport"><img src="${darkShot.dataUrl}" alt="" /></div></div>
    <svg class="seam" viewBox="0 0 1320 836" preserveAspectRatio="none"><defs><filter id="sh" x="-20%" y="-10%" width="140%" height="120%"><feDropShadow dx="-3" dy="0" stdDeviation="4.5" flood-color="#020617" flood-opacity="0.34" /></filter></defs><line x1="765.6" y1="0" x2="554.4" y2="836" stroke="#ffffff" stroke-opacity="0.92" stroke-width="2.4" filter="url(#sh)" /></svg>
  </div></div></body></html>`;
}

function buildMobileStageHtml(shots) {
  const cards = shots
    .map((s, idx) => {
      const isDark = s.theme === 'dark';
      const statusColor = isDark ? 'rgba(248, 250, 252, 0.92)' : 'rgba(15, 23, 42, 0.88)';
      const offset = idx === 1 ? 'transform: translateY(44px);' : '';
      return `<div class="phone" style="${offset}"><div class="screen" style="background:${s.bg};"><div class="status" style="color:${statusColor};"><span>9:41</span><span class="island"></span><span class="bat" style="border-color:${statusColor};"><i style="background:${statusColor};"></i></span></div><img src="${s.dataUrl}" alt="" /></div></div>`;
    })
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 1154px; height: 850px; background: transparent; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    .stage { width: 1154px; height: 850px; padding: 36px 56px 76px; display: flex; align-items: flex-start; justify-content: center; gap: 44px; }
    .phone { width: 318px; padding: 11px; border-radius: 50px; background: linear-gradient(145deg, #2b303c 0%, #14171f 55%, #0b0d13 100%); box-shadow: 0 30px 62px -18px rgba(15, 23, 42, 0.42), 0 12px 26px -12px rgba(15, 23, 42, 0.24), inset 0 0 0 1.5px rgba(255, 255, 255, 0.14); }
    .screen { border-radius: 40px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18); }
    .status { height: 36px; padding: 8px 24px 0; display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 600; position: relative; }
    .island { position: absolute; left: 50%; top: 9px; transform: translateX(-50%); width: 84px; height: 22px; border-radius: 999px; background: #05070b; }
    .bat { width: 21px; height: 10.5px; border: 1.3px solid; border-radius: 3px; padding: 1.4px; display: inline-flex; align-items: stretch; opacity: 0.85; }
    .bat i { display: block; width: 78%; border-radius: 1.2px; }
    .screen img { display: block; width: 100%; height: auto; }
  </style></head><body><div class="stage">${cards}</div></body></html>`;
}

export async function runCaptureWithBrowser(browser) {
  if (!fs.existsSync(path.join(DEMO_SITE_DIR, 'v2', 'index.html'))) {
    throw new Error(`Demo v2 build not found at ${DEMO_SITE_DIR}/v2/index.html`);
  }
  fs.mkdirSync(OUT_IMG_DIR, { recursive: true });
  const logoWhiteSvg = fs.readFileSync(path.join(OUT_ASSETS_DIR, 'logo-white.svg'), 'utf8');
  const { server, baseUrl } = await startDemoServer(DEMO_SITE_DIR);

  const page = await browser.newPage();
  const stagePage = await browser.newPage();
  try {
    await page.evaluateOnNewDocument(() => {
      const RealDate = Date;
      const anchor = new RealDate();
      anchor.setHours(21, 42, 18, 0);
      const delta = anchor.getTime() - RealDate.now();
      class ShiftedDate extends RealDate {
        constructor(...args) {
          if (args.length === 0) {
            super(RealDate.now() + delta);
          } else {
            super(...args);
          }
        }
        static now() {
          return RealDate.now() + delta;
        }
      }
      window.Date = ShiftedDate;
    });
    await page.setViewport({ width: 1760, height: 1100, deviceScaleFactor: 2 });
    await page.emulateMediaFeatures([
      { name: 'prefers-reduced-motion', value: 'no-preference' },
      { name: 'prefers-color-scheme', value: 'light' },
    ]);
    await page.goto(`${baseUrl}/v2/dashboard`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('nav, aside, .sidebar', { timeout: 20000 });

    async function captureRawShot({
      route,
      locale,
      theme,
      width,
      height,
      scale,
      cardMode = false,
      refreshQuota = false,
      scrollSelector = '',
      scrollHeaderOffset = 68,
    }) {
      await page.setViewport({ width, height, deviceScaleFactor: scale });
      await page.emulateMediaFeatures([
        { name: 'prefers-reduced-motion', value: 'no-preference' },
        { name: 'prefers-color-scheme', value: theme },
      ]);
      await page.evaluate(
        ({ loc, th }) => {
          const persistedTheme = th === 'dark' ? 'dark' : 'white';
          const resolvedTheme = th === 'dark' ? 'dark' : 'light';
          localStorage.setItem(
            'cli-proxy-language',
            JSON.stringify({ state: { language: loc }, version: 0 })
          );
          localStorage.setItem(
            'cli-proxy-theme',
            JSON.stringify({ state: { theme: persistedTheme, resolvedTheme }, version: 0 })
          );
          localStorage.setItem(
            'cli-proxy-visual-effects',
            JSON.stringify({ state: { mode: 'full' }, version: 0 })
          );
          document.documentElement.classList.toggle('light', resolvedTheme === 'light');
          document.documentElement.setAttribute('data-theme', persistedTheme);
          document.documentElement.setAttribute('data-visual-effects', 'full');
        },
        { loc: locale, th: theme }
      );
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle2' });
      await page.waitForSelector('nav, aside, .sidebar, header', { timeout: 20000 });
      await page.addStyleTag({
        content: `
          *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
          #cpamp-v2-demo-badge, .notification-container, [class*="NotificationContainer"] { display: none !important; }
          ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
        `,
      });
      if (width >= 1024) {
        await page.evaluate(() => {
          const btns = Array.from(
            document.querySelectorAll('.sidebar button[aria-expanded="false"], aside button[aria-expanded="false"]')
          );
          for (const b of btns) b.click();
        });
      }
      if (cardMode) {
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const cardBtn = btns.find((b) => /^(卡片|Card|Cards)$/i.test((b.textContent || '').trim()));
          if (cardBtn) cardBtn.click();
        });
        await new Promise((r) => setTimeout(r, 350));
      }
      if (refreshQuota) {
        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const refreshBtn = btns.find((b) => /(刷新额度|Refresh quota)/i.test((b.textContent || '').trim()));
          if (refreshBtn) refreshBtn.click();
        });
        await new Promise((r) => setTimeout(r, 1400));
      } else {
        await new Promise((r) => setTimeout(r, 700));
      }
      if (scrollSelector) {
        await page.evaluate(
          ({ sel, offset }) => {
            const target = document.querySelector(sel);
            if (!target) return;
            const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
            window.scrollTo(0, top);
            const scroller = Array.from(document.querySelectorAll('main, [class*="content"], [class*="Content"]')).find(
              (el) => el.scrollHeight > el.clientHeight + 20
            );
            if (scroller) {
              const sRect = scroller.getBoundingClientRect();
              const tRect = target.getBoundingClientRect();
              scroller.scrollTop = Math.max(0, scroller.scrollTop + (tRect.top - sRect.top) - 14);
            }
          },
          { sel: scrollSelector, offset: scrollHeaderOffset }
        );
        await new Promise((r) => setTimeout(r, 250));
      }
      const bg = await page.evaluate((th) => {
        const b = getComputedStyle(document.body).backgroundColor;
        return b && b !== 'rgba(0, 0, 0, 0)' ? b : th === 'dark' ? '#0b1120' : '#f8fafc';
      }, theme);
      if (width >= 1024) {
        const glassCheck = await page.evaluate(() => {
          const sidebar = document.querySelector('.sidebar');
          if (!sidebar) {
            return { found: false };
          }
          const style = getComputedStyle(sidebar);
          const backdropFilter = style.backdropFilter || '';
          const webkitBackdropFilter =
            style.webkitBackdropFilter || style.getPropertyValue('-webkit-backdrop-filter') || '';
          const backgroundColor = style.backgroundColor || '';
          const parseAlpha = (color) => {
            if (!color || color === 'transparent') return 0;
            const rgbaMatch = color.match(
              /^rgba?\(\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
            );
            if (rgbaMatch) {
              if (rgbaMatch[1] == null) return 1;
              return rgbaMatch[1].endsWith('%')
                ? parseFloat(rgbaMatch[1]) / 100
                : parseFloat(rgbaMatch[1]);
            }
            const slashMatch = color.match(/\/\s*([\d.]+%?)\s*\)$/);
            if (slashMatch) {
              return slashMatch[1].endsWith('%')
                ? parseFloat(slashMatch[1]) / 100
                : parseFloat(slashMatch[1]);
            }
            return 1;
          };
          const alpha = parseAlpha(backgroundColor);
          const hasBlur = /blur\(/i.test(backdropFilter) || /blur\(/i.test(webkitBackdropFilter);
          const isTranslucent = Number.isFinite(alpha) && alpha > 0 && alpha < 0.85;
          return {
            found: true,
            backdropFilter,
            webkitBackdropFilter,
            backgroundColor,
            alpha,
            hasBlur,
            isTranslucent,
            dataTheme: document.documentElement.getAttribute('data-theme'),
            dataVisualEffects: document.documentElement.getAttribute('data-visual-effects'),
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            reducedTransparency: window.matchMedia('(prefers-reduced-transparency: reduce)').matches,
          };
        });
        if (!glassCheck.found || !glassCheck.hasBlur || !glassCheck.isTranslucent) {
          throw new Error(
            `Frosted-glass sidebar failed to engage on ${route} (${locale}, ${theme}, ${width}x${height}): ${JSON.stringify(glassCheck)}`
          );
        }
      }
      const buf = await page.screenshot({ type: 'png' });
      return { dataUrl: `data:image/png;base64,${Buffer.from(buf).toString('base64')}`, bg };
    }

    async function compositeToWebp(html, width, height, scale, outFile) {
      await stagePage.setViewport({ width, height, deviceScaleFactor: scale });
      await stagePage.setContent(html, { waitUntil: 'load' });
      fs.writeFileSync(
        outFile,
        await stagePage.screenshot({
          type: 'webp',
          quality: 88,
          omitBackground: true,
          clip: { x: 0, y: 0, width, height },
        })
      );
    }

    const desktopSpecs = [
      { key: 'dashboard', route: '/v2/dashboard', cardMode: false, refreshQuota: false },
      { key: 'monitoring', route: '/v2/monitoring', cardMode: false, refreshQuota: false },
      { key: 'usage-analytics', route: '/v2/usage-analytics', cardMode: false, refreshQuota: false },
      { key: 'credential-quota', route: '/v2/accounts', cardMode: true, refreshQuota: true },
      { key: 'plugins', route: '/v2/plugins', cardMode: false, refreshQuota: false },
    ];

    for (const loc of [
      { code: 'en', suffix: '' },
      { code: 'zh-CN', suffix: '-zh' },
    ]) {
      let dashLight;
      let dashDark;
      for (const spec of desktopSpecs) {
        const lightShot = await captureRawShot({
          route: spec.route,
          locale: loc.code,
          theme: 'light',
          width: 1760,
          height: 1100,
          scale: 2,
          cardMode: spec.cardMode,
          refreshQuota: spec.refreshQuota,
        });
        const darkShot = await captureRawShot({
          route: spec.route,
          locale: loc.code,
          theme: 'dark',
          width: 1760,
          height: 1100,
          scale: 2,
          cardMode: spec.cardMode,
          refreshQuota: spec.refreshQuota,
        });
        if (spec.key === 'dashboard') {
          dashLight = lightShot;
          dashDark = darkShot;
        }
        const lPath = path.join(OUT_IMG_DIR, `${spec.key}${loc.suffix}-light.webp`);
        const dPath = path.join(OUT_IMG_DIR, `${spec.key}${loc.suffix}-dark.webp`);
        await compositeToWebp(buildWindowStageHtml(lightShot, 'light'), 1360, 880, 2, lPath);
        await compositeToWebp(buildWindowStageHtml(darkShot, 'dark'), 1360, 880, 2, dPath);
        fs.copyFileSync(lPath, path.join(OUT_IMG_DIR, `${spec.key}${loc.suffix}.webp`));
      }

      await compositeToWebp(
        buildSplitStageHtml(dashLight, dashDark),
        1360,
        880,
        2,
        path.join(OUT_IMG_DIR, `hero-split${loc.suffix}.webp`)
      );

      const runtimeLight = await captureRawShot({
        route: '/v2/system/runtime',
        locale: loc.code,
        theme: 'light',
        width: 1760,
        height: 1100,
        scale: 2,
      });
      const runtimeDark = await captureRawShot({
        route: '/v2/system/runtime',
        locale: loc.code,
        theme: 'dark',
        width: 1760,
        height: 1100,
        scale: 2,
      });
      await compositeToWebp(
        buildSplitStageHtml(runtimeLight, runtimeDark),
        1360,
        880,
        2,
        path.join(OUT_IMG_DIR, `v2-preview-split${loc.suffix}.webp`)
      );

      const m1 = await captureRawShot({
        route: '/v2/dashboard',
        locale: loc.code,
        theme: 'dark',
        width: 390,
        height: 790,
        scale: 3,
        scrollSelector: '[class*="dashboardMetricsGrid"], [class*="metricsGrid"]',
        scrollHeaderOffset: 66,
      });
      const m2 = await captureRawShot({
        route: '/v2/monitoring',
        locale: loc.code,
        theme: 'light',
        width: 390,
        height: 790,
        scale: 3,
        scrollSelector: '[class*="summaryGrid"]',
        scrollHeaderOffset: 66,
      });
      const m3 = await captureRawShot({
        route: '/v2/accounts',
        locale: loc.code,
        theme: 'dark',
        width: 390,
        height: 790,
        scale: 3,
        cardMode: true,
        refreshQuota: true,
        scrollSelector: '[class*="metricsSection"]',
        scrollHeaderOffset: 66,
      });
      await compositeToWebp(
        buildMobileStageHtml([
          { ...m1, theme: 'dark' },
          { ...m2, theme: 'light' },
          { ...m3, theme: 'dark' },
        ]),
        1154,
        850,
        2,
        path.join(OUT_IMG_DIR, `mobile${loc.suffix}.webp`)
      );

      const isZh = loc.code === 'zh-CN';
      const ogTitleHtml = isZh ? '看清 AI 网关里的<br/>每一次请求' : 'See every AI gateway<br/>request clearly';
      const ogSubHtml = isZh
        ? '面向 CLIProxyAPI 的自托管可观测、<br/>成本核算与凭证配额控制平面'
        : 'Self-hosted observability, cost accounting<br/>&amp; quota control plane for CLIProxyAPI';
      const ogPills = isZh
        ? ['请求级追踪', 'Token 成本核算', '5h / 7d 配额巡检', '100% 本地自托管']
        : ['Request Tracing', 'Token Cost Ledger', '5h / 7d Quota Health', '100% Self-Hosted'];
      const ogHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { width: 1200px; height: 630px; overflow: hidden; background: radial-gradient(900px 500px at 85% 15%, rgba(37, 99, 235, 0.34), transparent 60%), radial-gradient(700px 420px at 15% 90%, rgba(16, 185, 129, 0.22), transparent 60%), #070c18; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
        .wrap { width: 1200px; height: 630px; padding: 52px 54px; display: grid; grid-template-columns: 484px 1fr; gap: 36px; align-items: center; }
        .brand { display: flex; align-items: center; margin-bottom: 26px; }
        .brand svg { height: 34px; width: auto; }
        h1 { font-size: ${isZh ? '42px' : '40px'}; line-height: 1.22; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 18px; }
        p { font-size: 17px; line-height: 1.62; color: #94a3b8; margin-bottom: 28px; }
        .pills { display: flex; flex-wrap: wrap; gap: 10px; }
        .pill { padding: 7px 13px; border-radius: 999px; font-size: 13px; font-weight: 600; background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(148, 163, 184, 0.28); color: #bae6fd; }
        .preview { width: 644px; height: 472px; border-radius: 16px; overflow: hidden; border: 1px solid rgba(148, 163, 184, 0.28); box-shadow: 0 28px 60px rgba(0, 0, 0, 0.55); transform: perspective(1200px) rotateY(-5deg) translateX(8px); background: #0f172a; }
        .preview img { width: 100%; height: auto; display: block; }
      </style></head><body><div class="wrap"><div><div class="brand">${logoWhiteSvg}</div><h1>${ogTitleHtml}</h1><p>${ogSubHtml}</p><div class="pills">${ogPills.map((t) => `<span class="pill">${t}</span>`).join('')}</div></div><div class="preview"><img src="${dashDark.dataUrl}" alt="" /></div></div></body></html>`;
      await stagePage.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
      await stagePage.setContent(ogHtml, { waitUntil: 'load' });
      fs.writeFileSync(
        path.join(OUT_ASSETS_DIR, isZh ? 'og-zh.jpg' : 'og.jpg'),
        await stagePage.screenshot({ type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1200, height: 630 } })
      );
    }
    console.log('Successfully generated all Retina showcase WebP & OpenGraph assets.');
  } finally {
    await page.close().catch(() => {});
    await stagePage.close().catch(() => {});
    server.close();
  }
}

const CHROME_EXECUTABLE_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);

function findChromeExecutable() {
  return CHROME_EXECUTABLE_CANDIDATES.find((candidate) => fs.existsSync(candidate));
}

async function loadPuppeteer() {
  for (const moduleName of ['puppeteer', 'puppeteer-core']) {
    try {
      const mod = await import(moduleName);
      return { puppeteer: mod.default ?? mod, moduleName };
    } catch (err) {
      if (err?.code !== 'ERR_MODULE_NOT_FOUND' && !/Cannot find (package|module)/i.test(String(err))) {
        throw err;
      }
    }
  }
  const searchDirs = (process.env.NODE_PATH || '')
    .split(path.delimiter)
    .map((dir) => dir.trim())
    .filter(Boolean);
  for (const dir of searchDirs) {
    const req = createRequire(path.join(dir, 'package.json'));
    for (const moduleName of ['puppeteer', 'puppeteer-core']) {
      try {
        const resolved = req.resolve(moduleName);
        const mod = await import(pathToFileURL(resolved).href);
        return { puppeteer: mod.default ?? mod, moduleName };
      } catch {
        // try next search directory / package
      }
    }
  }
  throw new Error(
    'Unable to load puppeteer or puppeteer-core. Install one into the workspace or set NODE_PATH before running capture-showcase.'
  );
}

async function main() {
  const { puppeteer } = await loadPuppeteer();
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true });
  } catch (err) {
    const executablePath = findChromeExecutable();
    if (!executablePath) throw err;
    console.warn(`Default browser launch failed (${err.message}); falling back to ${executablePath}`);
    browser = await puppeteer.launch({ headless: true, executablePath });
  }
  try {
    await runCaptureWithBrowser(browser);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
