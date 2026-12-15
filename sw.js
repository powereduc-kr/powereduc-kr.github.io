/* 파워교육컨설팅 — 홈 화면 바로가기(설치) 지원용 최소 서비스 워커
   · 캐시를 만들지 않고 요청을 그대로 통과시키기만 한다.
     (사이트 내용은 늘 서버의 최신본을 그대로 보여 준다)
   · 브라우저가 '설치' 안내를 띄우려면 fetch 핸들러가 있는 서비스 워커가 필요하다. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
