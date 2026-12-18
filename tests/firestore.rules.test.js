// Firestore 보안 규칙 자동 테스트
// 실행: npm run test:rules   (Firestore 에뮬레이터를 띄워 실제 규칙으로 검사합니다. Java 필요)
// 권한 규칙을 바꿀 때마다 이 테스트를 돌려 "미공개 자료가 새지 않는지" 확인하세요.
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, describe, test } from 'node:test'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'

const ADMIN_EMAIL = 'eaststar8@gmail.com'
let env

const users = {
  prof: { role: 'admin', email: 'prof@lab.kr' },
  kim: { role: 'member', email: 'kim@lab.kr' },
  lee: { role: 'member', email: 'lee@lab.kr' },
  guest: { role: 'guest', email: 'guest@other.kr' },
  newbie: { role: 'pending', email: 'newbie@lab.kr' },
}
const as = (uid) => env.authenticatedContext(uid, { email: users[uid]?.email, email_verified: true }).firestore()

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-lab-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
after(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    for (const [uid, u] of Object.entries(users)) await setDoc(doc(db, 'users', uid), { ...u, displayName: uid })
    await setDoc(doc(db, 'projects', 'open'), { title: '공개 연구', visibility: 'lab', accessIds: ['kim'], createdBy: 'kim' })
    await setDoc(doc(db, 'projects', 'secret'), { title: '미공개 연구', visibility: 'restricted', accessIds: ['kim', 'guest'], createdBy: 'kim' })
    await setDoc(doc(db, 'materials', 'm1'), { title: '미공개 도면', projectId: 'secret', visibility: 'restricted', accessIds: ['kim', 'guest'], createdBy: 'kim' })
    await setDoc(doc(db, 'research_items', 'r1'), { title: '공개 자료' })
  })
})

describe('열람 권한', () => {
  test('승인 대기 사용자는 워크스페이스를 볼 수 없다', async () => {
    await assertFails(getDoc(doc(as('newbie'), 'projects', 'open')))
  })
  test('로그인하지 않은 사람은 워크스페이스를 볼 수 없다', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'projects', 'open')))
  })
  test('연구원은 연구실 공개 자료를 볼 수 있다', async () => {
    await assertSucceeds(getDoc(doc(as('lee'), 'projects', 'open')))
  })
  test('참여하지 않은 연구원은 참여자 전용 자료를 볼 수 없다', async () => {
    await assertFails(getDoc(doc(as('lee'), 'projects', 'secret')))
    await assertFails(getDoc(doc(as('lee'), 'materials', 'm1')))
  })
  test('참여자는 참여자 전용 자료를 볼 수 있다', async () => {
    await assertSucceeds(getDoc(doc(as('kim'), 'materials', 'm1')))
  })
  test('외부 협력자는 공유받은 자료만 보고, 연구실 공개 자료는 못 본다', async () => {
    await assertSucceeds(getDoc(doc(as('guest'), 'materials', 'm1')))
    await assertFails(getDoc(doc(as('guest'), 'projects', 'open')))
  })
  test('관리자는 모든 자료를 볼 수 있다', async () => {
    await assertSucceeds(getDoc(doc(as('prof'), 'materials', 'm1')))
  })
  test('부트스트랩 관리자 이메일은 users 문서가 없어도 관리자다', async () => {
    const db = env.authenticatedContext('boot', { email: ADMIN_EMAIL, email_verified: true }).firestore()
    await assertSucceeds(getDoc(doc(db, 'materials', 'm1')))
  })
  test('목록 조회: 연구원은 규칙에 맞는 조건으로만 질의할 수 있다', async () => {
    const db = as('lee')
    await assertSucceeds(getDocs(query(collection(db, 'projects'), where('visibility', '==', 'lab'))))
    await assertSucceeds(getDocs(query(collection(db, 'projects'), where('accessIds', 'array-contains', 'lee'))))
    await assertFails(getDocs(collection(db, 'projects'))) // 전체 조회는 거부
  })
})

describe('쓰기 권한', () => {
  test('연구원은 본인이 작성자인 문서를 만들 수 있다', async () => {
    await assertSucceeds(setDoc(doc(as('lee'), 'tasks', 't1'), { title: '도면 정리', visibility: 'lab', accessIds: ['lee'], createdBy: 'lee' }))
  })
  test('다른 사람 이름으로 작성자를 위조할 수 없다', async () => {
    await assertFails(setDoc(doc(as('lee'), 'tasks', 't2'), { title: 'x', visibility: 'lab', accessIds: ['lee'], createdBy: 'kim' }))
  })
  test('외부 협력자는 연구실 공개 문서를 만들 수 없다', async () => {
    await assertFails(setDoc(doc(as('guest'), 'tasks', 't3'), { title: 'x', visibility: 'lab', accessIds: ['guest'], createdBy: 'guest' }))
    await assertSucceeds(setDoc(doc(as('guest'), 'tasks', 't4'), { title: 'x', visibility: 'restricted', accessIds: ['guest', 'kim'], createdBy: 'guest' }))
  })
  test('참여자가 아닌 연구원은 공개 범위를 바꿀 수 없지만 내용은 고칠 수 있다', async () => {
    const db = as('lee')
    await assertSucceeds(updateDoc(doc(db, 'projects', 'open'), { progress: 40 }))
    await assertFails(updateDoc(doc(db, 'projects', 'open'), { visibility: 'restricted' }))
    await assertFails(updateDoc(doc(db, 'projects', 'open'), { accessIds: ['lee'] }))
  })
  test('참여자 전용 문서는 참여자가 아니면 수정할 수 없다', async () => {
    await assertFails(updateDoc(doc(as('lee'), 'materials', 'm1'), { title: '탈취' }))
  })
  test('작성자가 아니면 삭제할 수 없다 (관리자 제외)', async () => {
    await assertFails(deleteDoc(doc(as('guest'), 'materials', 'm1')))
    await assertSucceeds(deleteDoc(doc(as('prof'), 'materials', 'm1')))
  })
  test('AI 보고서와 사용량은 브라우저에서 쓸 수 없다 (서버 전용)', async () => {
    await assertFails(setDoc(doc(as('prof'), 'aiReports', 'x'), { visibility: 'lab', accessIds: ['prof'], createdBy: 'prof' }))
    await assertFails(setDoc(doc(as('prof'), 'aiUsage', 'x'), { count: 0 }))
  })
})

describe('사용자·역할', () => {
  test('처음 로그인하면 승인 대기 상태로만 가입할 수 있다', async () => {
    const db = env.authenticatedContext('nu', { email: 'nu@lab.kr', email_verified: true }).firestore()
    await assertFails(setDoc(doc(db, 'users', 'nu'), { email: 'nu@lab.kr', role: 'member' }))
    await assertSucceeds(setDoc(doc(db, 'users', 'nu'), { email: 'nu@lab.kr', role: 'pending' }))
  })
  test('본인 역할을 스스로 올릴 수 없다', async () => {
    await assertFails(updateDoc(doc(as('newbie'), 'users', 'newbie'), { role: 'admin' }))
    await assertSucceeds(updateDoc(doc(as('newbie'), 'users', 'newbie'), { displayName: '새 연구원' }))
  })
  test('관리자는 역할을 지정할 수 있다', async () => {
    await assertSucceeds(updateDoc(doc(as('prof'), 'users', 'newbie'), { role: 'member' }))
    await assertFails(updateDoc(doc(as('kim'), 'users', 'newbie'), { role: 'member' }))
  })
  test('승인 대기 사용자는 다른 사람 프로필을 볼 수 없다', async () => {
    await assertFails(getDoc(doc(as('newbie'), 'users', 'kim')))
  })
})

describe('공개 홈페이지 (기존 기능)', () => {
  test('누구나 공개 자료를 읽고, 관리자만 쓸 수 있다', async () => {
    await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'research_items', 'r1')))
    await assertFails(setDoc(doc(as('kim'), 'research_items', 'r2'), { title: 'x' }))
    await assertSucceeds(setDoc(doc(as('prof'), 'research_items', 'r2'), { title: 'x' }))
  })
})
