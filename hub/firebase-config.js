/* Firebase 웹 앱 설정 — 회원(로그인·가입)·소통·공동구매에 사용합니다.
   이 값들은 브라우저에 공개되어도 되는 설정값입니다(보안은 Firestore 보안 규칙으로 처리).
   Firebase 콘솔 > 프로젝트 설정 > 내 앱 > SDK 설정 및 구성 에서 확인할 수 있습니다. */
export const firebaseConfig = {
  apiKey: 'REPLACE_WITH_API_KEY',
  authDomain: 'REPLACE_WITH_AUTH_DOMAIN',
  projectId: 'REPLACE_WITH_PROJECT_ID',
  storageBucket: 'REPLACE_WITH_STORAGE_BUCKET',
  messagingSenderId: 'REPLACE_WITH_SENDER_ID',
  appId: 'REPLACE_WITH_APP_ID',
};

export default firebaseConfig;
