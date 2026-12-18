// 서버 전용: Firebase 관리자 SDK 초기화
// FIREBASE_SERVICE_ACCOUNT 환경 변수에 "서비스 계정 JSON"을 base64 로 인코딩해 넣습니다.
// (절대 VITE_ 로 시작하는 이름을 쓰지 마세요. VITE_ 변수는 브라우저로 그대로 공개됩니다.)
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT 환경 변수가 설정되지 않았습니다.')
  const text = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8')
  return JSON.parse(text)
}

export function adminApp() {
  if (getApps().length) return getApps()[0]
  // 연습(에뮬레이터) 모드에서는 서비스 계정 없이, 항상 가짜 Firebase 에만 연결합니다.
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-lab' })
  }
  return initializeApp({ credential: cert(loadServiceAccount()) })
}

export const adminAuth = () => getAuth(adminApp())
export const adminDb = () => getFirestore(adminApp())
