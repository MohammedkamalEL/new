/* عامل الخدمة — حقك تعرف
 * - أصول ثابتة: Cache-First
 * - التنقل: Network-First مع الرجوع لنسخة محفوظة (للصفحات العامة فقط) أو لصفحة /offline
 * - لا تُخزَّن صفحات رجل المرور/المواطن/الإدارة ولا الإيصالات إطلاقاً (بيانات خاصة)
 * - أي طلب غير GET (دخول/خروج/إجراءات) يمسح نسخ الصفحات المحفوظة
 */
const VERSION = "v1";
const STATIC = `haqak-static-${VERSION}`;
const SHELL = `haqak-shell-${VERSION}`;
const PAGES = `haqak-pages-${VERSION}`;
const OFFLINE_URL = "/offline";
const PUBLIC_PAGES = ["/", "/verify"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const res = await fetch(OFFLINE_URL, { cache: "reload" });
        if (res.ok) {
          const shell = await caches.open(SHELL);
          await shell.put(OFFLINE_URL, res.clone());
          // نحفظ ملفات الصفحة الثابتة كي تعمل أزرارها دون اتصال
          const html = await res.text();
          const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>)]+/g) ?? [])];
          const statics = await caches.open(STATIC);
          await Promise.all(assets.map((u) => statics.add(u).catch(() => {})));
        }
      } catch {
        /* التثبيت يستمر حتى لو تعذر التخزين المسبق */
      }
      const statics = await caches.open(STATIC);
      await statics.addAll(["/icons/icon-192.svg", "/icons/icon-512.svg"]).catch(() => {});
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [STATIC, SHELL, PAGES];
      const names = await caches.keys();
      await Promise.all(names.filter((n) => !keep.includes(n)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

function isStatic(req, url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    ["font", "image", "style", "script"].includes(req.destination)
  );
}

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") cache.put(req, res.clone());
  return res;
}

async function navigate(req, url) {
  const cacheable = PUBLIC_PAGES.includes(url.pathname) && !url.search;
  try {
    const res = await fetch(req);
    if (cacheable && res.ok && !res.redirected && (res.headers.get("content-type") || "").includes("text/html")) {
      const pages = await caches.open(PAGES);
      await pages.put(url.pathname, res.clone());
    }
    return res;
  } catch {
    if (cacheable) {
      const hit = await (await caches.open(PAGES)).match(url.pathname);
      if (hit) return hit;
    }
    const shell = await (await caches.open(SHELL)).match(OFFLINE_URL);
    return (
      shell ||
      new Response("لا يوجد اتصال بالإنترنت", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.method !== "GET") {
    event.waitUntil(caches.delete(PAGES));
    return;
  }
  // طلبات تنقل Next الداخلية (RSC) تُترك للشبكة
  if (req.headers.has("RSC") || req.headers.has("Next-Router-State-Tree") || url.pathname.startsWith("/_next/data")) return;

  if (req.mode === "navigate") {
    event.respondWith(navigate(req, url));
    return;
  }
  if (isStatic(req, url)) event.respondWith(cacheFirst(req).catch(() => fetch(req)));
});
