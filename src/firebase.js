// Firebase 연결 설정 파일입니다.
// 아래 firebaseConfig 값은 "비밀번호"가 아니라 공개되어도 되는 식별 정보입니다.
// 실제 보호는 Firestore 보안 규칙(관리자 이메일 전용 쓰기)이 담당합니다.
import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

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

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app) // 로그인 담당
export const db = getFirestore(app) // 데이터베이스 담당
export const googleProvider = new GoogleAuthProvider() // 구글 로그인 방식
