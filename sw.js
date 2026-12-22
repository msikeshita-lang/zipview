const CACHE_NAME = 'zipview-pwa-v0.1';

// 初回起動時に事前キャッシュするファイル群（オフライン動作用）
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  'https://cdn.jsdelivr.net/npm/@zip.js/zip.js@2.7.52/dist/zip-full.min.js',
  'https://cdn.jsdelivr.net/npm/encoding-japanese@2.2.0/encoding.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/docx-preview@0.3.2/dist/docx-preview.min.js',
  // AutoCAD由来PDFでよく使われる主要日本語CMap
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/Adobe-Japan1-UCS2.bcmap',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/UniJIS-UTF16-H.bcmap',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/UniJIS-UTF16-V.bcmap',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/UniJIS-UCS2-H.bcmap',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/90ms-RKSJ-H.bcmap',
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/90msp-RKSJ-H.bcmap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // 個別に取得して1つ失敗してもインストール全体が止まらないようにする
      await Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { mode: url.startsWith('http') ? 'cors' : 'same-origin' })
            .then((res) => {
              if (res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// キャッシュ優先＋バックグラウンド更新（CMapや標準フォントも自動キャッシュ）
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          if (response && (response.status === 200 || response.type === 'opaque')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          // オフラインかつ未キャッシュの場合
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
    })
  );
});