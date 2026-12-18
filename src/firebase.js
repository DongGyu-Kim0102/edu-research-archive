// Firebase 연결 설정 파일입니다.
// 아래 firebaseConfig 값은 "비밀번호"가 아니라 공개되어도 되는 식별 정보입니다.
// 실제 보호는 Firestore 보안 규칙(firestore.rules)이 담당합니다.
// (Google Cloud 콘솔에서 이 apiKey 에 'HTTP 리퍼러 제한'을 걸어 두면 더 안전합니다 — docs/02 참고)
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyBc9IaCkILmfUaHQzd3qeeSxEqgVTw-BIw',
  authDomain: 'research-fe596.firebaseapp.com',
  projectId: 'research-fe596',
  storageBucket: 'research-fe596.firebasestorage.app',
  messagingSenderId: '768458926556',
  appId: '1:768458926556:web:db48ebd09bcce8ec7bc719',
  measurementId: 'G-KF0DV9V4C1',
}

// 관리자로 지정할 구글 이메일 (이 계정으로 로그인해야 글 작성/수정/삭제 가능)
export const ADMIN_EMAIL = 'eaststar8@gmail.com'

// 연습(에뮬레이터) 모드: `npm run dev:emu` 로 실행하면 실제 데이터 대신
// 내 컴퓨터 안의 가짜 Firebase 에 연결됩니다. 교육·기능 개발용으로 안전하게 쓰세요.
export const USE_EMULATORS = import.meta.env.VITE_USE_EMULATORS === 'true'

const app = initializeApp(USE_EMULATORS ? { ...firebaseConfig, projectId: 'demo-lab' } : firebaseConfig)

export const auth = getAuth(app) // 로그인 담당
export const db = getFirestore(app) // 데이터베이스 담당
if (USE_EMULATORS) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
export const googleProvider = new GoogleAuthProvider() // 구글 로그인 방식
