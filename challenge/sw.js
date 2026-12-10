/* 파워교육컨설팅 · 도전코너 서비스 워커
   설치형 앱(홈 화면 바로가기) 요건을 채우기 위한 최소 워커입니다.
   캐시를 남기지 않고 모든 요청을 그대로 네트워크로 보냅니다. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function () {
  /* respondWith를 쓰지 않으면 브라우저가 평소처럼 네트워크에서 받아옵니다. */
});
