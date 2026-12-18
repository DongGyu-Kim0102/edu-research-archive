// 연습용 가짜 데이터를 에뮬레이터에 넣습니다. (실제 Firebase 에는 절대 연결하지 않습니다)
// `npm run dev:emu` 가 자동으로 실행합니다.
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error('에뮬레이터가 아닌 곳에는 연습 데이터를 넣지 않습니다.')
  process.exit(1)
}
initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-lab' })
const auth = getAuth()
const db = getFirestore()
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'eaststar8@gmail.com'

const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 86400e3).toISOString().slice(0, 10)
export const PRACTICE_PASSWORD = 'practice123'
const people = [
  { uid: 'prof', email: ADMIN_EMAIL, displayName: '김교수', role: 'admin' },
  { uid: 'park', email: 'park@lab.example', displayName: '박연구원', role: 'member' },
  { uid: 'choi', email: 'choi@lab.example', displayName: '최연구원', role: 'member' },
  { uid: 'jung', email: 'jung@partner.example', displayName: '정협력', role: 'guest' },
  { uid: 'new', email: 'new@lab.example', displayName: '신입생', role: 'pending' },
]
for (const p of people) {
  await auth.createUser({ uid: p.uid, email: p.email, displayName: p.displayName, emailVerified: true, password: 'practice123' }).catch(() => {})
  await db.doc(`users/${p.uid}`).set({ email: p.email, displayName: p.displayName, role: p.role, createdAt: Date.now() })
}

const base = (createdBy, visibility, accessIds, i = 0) => ({ createdBy, visibility, accessIds, createdAt: Date.now() - i * 1000, updatedAt: Date.now() - i * 1000 })
const P1 = ['choi', 'park', 'prof']
const P2 = ['jung', 'park', 'prof']
await db.doc('projects/p1').set({ ...base('prof', 'lab', P1), title: '지방 소도시 공공도서관의 공간 구성 변화 연구', description: '2000년 이후 건립된 지방 소도시 공공도서관 40곳의 평면을 분석해 열람·커뮤니티 공간 비율의 변화를 추적한다.', status: '설계·분석', progress: 45, leadId: 'park', memberIds: ['choi', 'park'], startDate: day(-120), dueDate: day(90), keywords: ['공공도서관', '평면 유형', '지방 소도시'] })
await db.doc('projects/p2').set({ ...base('prof', 'restricted', P2, 1), title: '[미공개] 폐교 리모델링 설계 공모 전략', description: '협력 사무소와 함께하는 폐교 활용 설계 공모. 발표 전까지 외부 비공개.', status: '기획', progress: 15, leadId: 'prof', memberIds: ['park', 'jung'], startDate: day(-20), dueDate: day(40), keywords: ['폐교', '리모델링', '공모'] })

const tasks = [
  ['사례 도서관 12곳 평면 CAD 정리', 'p1', 'choi', '진행 중', '높음', day(3)],
  ['열람/커뮤니티 면적비 산출표 작성', 'p1', 'park', '할 일', '보통', day(10)],
  ['현장 조사 일정 확정 (영주·홍성)', 'p1', 'park', '완료', '보통', day(-5)],
  ['대지 현황 측량 자료 확보', 'p2', 'jung', '진행 중', '높음', day(-2)],
]
for (const [i, [title, projectId, assigneeId, status, priority, dueDate]] of tasks.entries()) {
  const access = projectId === 'p1' ? P1 : P2
  await db.collection('tasks').add({ ...base('prof', projectId === 'p1' ? 'lab' : 'restricted', access, i), title, projectId, assigneeId, status, priority, dueDate, memo: '' })
}
await db.collection('meetings').add({ ...base('park', 'lab', P1), title: '3차 지도 미팅', projectId: 'p1', date: day(-3), attendeeIds: ['prof', 'park', 'choi'], agenda: '평면 분석 틀 점검', notes: '교수님: 면적비만으로는 공간 경험을 설명하기 어렵다. 동선 깊이(depth) 분석을 추가하자. 최연구원은 공간구문론 문헌 3편 정리. 박연구원은 6월 학회 초록 초안.', decisions: '공간구문론(Space Syntax) 분석 추가', nextMeeting: day(11) })
await db.collection('materials').add({ ...base('choi', 'lab', P1), title: '공간구문론 기초 문헌 정리', projectId: 'p1', type: '문헌', summary: 'Hillier & Hanson(1984) 핵심 개념 요약', content: '볼록공간, 축선, 통합도 개념 정리...', link: '', keywords: ['공간구문론'] })
await db.collection('materials').add({ ...base('prof', 'restricted', P2, 1), title: '[미공개] 공모 대지 배치 스터디', projectId: 'p2', type: '모형·설계안', summary: '배치 대안 3안 비교', content: 'A안: 기존 교사동 보존...', link: '', keywords: ['배치'] })
await db.collection('papers').add({ ...base('park', 'lab', P1), title: '지방 소도시 공공도서관의 커뮤니티 공간 비율 변화', projectId: 'p1', stage: '초고 작성', authorIds: ['park', 'prof'], venue: '대한건축학회 학술발표대회', targetDate: day(25), progress: 30, link: '', notes: '' })
console.log('연습 데이터 준비 완료: 관리자 로그인 이메일 =', ADMIN_EMAIL)
