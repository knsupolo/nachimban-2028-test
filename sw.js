/**
 * 2028 내 입시 나침반 — 서비스 워커 (sw.js)
 *
 * 핵심 규칙:
 * - 공용 데이터 캐시(dpa-data-v22-menu1-class-guide4 / 검수판 dpa-test-data-v22-menu1-class-guide4)만 관리하며 학생 기록과 완전히 분리
 * - script.google.com / script.googleusercontent.com 요청은 반드시 network-only (절대 캐시 금지!)
 * - 권역별 입결(cutoffs/*.json)은 사용자가 탭을 열 때 지연 로딩·캐시
 */
const SCOPE_PATH = (self.registration && self.registration.scope) || self.location.pathname || '';
const IS_TEST_SW = /-test(\/|$)/.test(SCOPE_PATH);
const CACHE_PREFIX = IS_TEST_SW ? 'dpa-test-data-' : 'dpa-data-';
const CACHE_NAME = `${CACHE_PREFIX}v22-menu1-class-guide4`;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.json?v=0.5.0-icon1',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './favicon-48.png',
  './app/config.js?v=0.6.0-menu1',
  './app/core.js?v=0.6.0-guide4',
  './app/theme.css?v=0.6.0-menu1-zoomfix',
  './app/guidebook.css?v=0.6.0-guide3',
  './app/guidebook.js?v=0.6.0-guide3',
  './app/theme.js?v=0.6.0-menu1',
  './app/character-menu.js?v=0.6.0-menu1',
  './app/pe-standards.js?v=0.6.0-menu1',
  './app/storage.js?v=0.6.0-menu1',
  './app/auth.js?v=0.6.0-guide4',
  './app/convert.js?v=0.6.0-menu1',
  './app/features/grades.js?v=0.6.0-guide4',
  './app/features/dict.js?v=0.6.0-menu1',
  './app/features/schedule.js?v=0.6.0-menu1',
  './app/features/guide.js?v=0.6.0-menu1',
  './app/features/quiz.js?v=0.6.0-menu1',
  './app/features/cards.js?v=0.6.0-guide4',
  './app/features/majors.js?v=0.6.0-menu1',
  './app/features/cutoffs.js?v=0.6.0-guide4',
  './app/features/interview.js?v=0.6.0-menu1',
  './app/features/pe.js?v=0.6.0-guide4',
  './app/features/pe_exam.js?v=0.6.0-menu1',
  './data/meta.json',
  './data/themes.json',
  './data/conversion.json',
  './data/settings.json',
  './data/terms.json',
  './data/schedule.json',
  './data/quiz.json',
  './data/subjects.json',
  './data/interview.json',
  './data/pe.json',
  './data/pe_exam.json',
  './data/admissions/index.json',
  './assets/characters/stopi.svg',
  './assets/characters/nachimi.svg',
  './assets/characters/byeori.svg',
  './assets/characters/eongi.svg',
  './assets/characters/nachimi-sticker.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Apps Script(비밀번호 확인) 요청은 절대 캐시하지 않음 (network-only)
  if (
    url.hostname === 'script.google.com' ||
    url.hostname.endsWith('.googleusercontent.com') ||
    url.hostname === 'script.googleusercontent.com'
  ) {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  // 외부 도메인 요청은 캐시하지 않음
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(req));
    return;
  }

  // PDFs open in the native browser viewer, including byte-range requests.
  // Do not pre-download every theme into app shell or cache partial PDF responses.
  if (url.pathname.endsWith('.pdf')) return;

  // 동일 출처 정적/공용 데이터: stale-while-revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      const networkPromise = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            cache.put(req, res.clone());
          }
          return res;
        })
        .catch(() => null);

      if (cached) return cached;
      const fresh = await networkPromise;
      return fresh || new Response('오프라인 상태예요.', { status: 503, statusText: 'Offline' });
    })
  );
});
