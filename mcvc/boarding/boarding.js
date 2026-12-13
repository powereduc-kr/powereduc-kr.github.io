/* =========================================================
   /mcvc/boarding/ — 가상 보딩패스 발급 페이지
   실제 동작은 공용 코어(bp-core.js)가 담당한다.
   ========================================================= */
(function () {
  'use strict';
  if (!window.PECBoardingPass) return;
  window.PECBoardingPass.init(document, { demo: true });
})();
