// 서버 로직 테스트: AI 에 넘기는 자료가 권한대로 걸러지는지 확인합니다.
// 실행: npm run test:server  (외부 연결 없이 가짜 데이터베이스로 검사)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canRead, computeAccessIds } from '../shared/access.js'
import { loadAccessible, renderContext } from '../server/context.js'
import { reportAccess } from '../api/ai.js'
import { MODES } from '../server/aiModes.js'

// 아주 단순한 가짜 Firestore (collection/where/get, doc/get 만 흉내)
function fakeDb(data) {
  const strip = ({ id, ...rest }) => rest // eslint-disable-line no-unused-vars
  const snapOf = (docs) => ({ docs: docs.map((d) => ({ id: d.id, data: () => strip(d) })) })
  return {
    collection: (col) => ({
      get: async () => snapOf(data[col] || []),
      where: (field, op, value) => ({ get: async () => snapOf((data[col] || []).filter((d) => d[field] === value)) }),
      doc: (id) => ({
        get: async () => {
          const d = (data[col] || []).find((x) => x.id === id)
          return { exists: !!d, id, data: () => d }
        },
      }),
    }),
  }
}

const DATA = {
  projects: [
    { id: 'p1', title: '공개 연구', visibility: 'lab', accessIds: ['kim'], createdBy: 'kim' },
    { id: 'p2', title: '미공개 연구', visibility: 'restricted', accessIds: ['kim'], createdBy: 'kim' },
  ],
  materials: [
    { id: 'm1', projectId: 'p1', title: '공개 문헌', visibility: 'lab', accessIds: ['kim'], createdBy: 'kim', content: '공개 내용' },
    { id: 'm2', projectId: 'p1', title: '비밀 도면', visibility: 'restricted', accessIds: ['kim'], createdBy: 'kim', content: '비밀 내용' },
  ],
  tasks: [], meetings: [], papers: [],
}
const lee = { uid: 'lee', role: 'member' }
const kim = { uid: 'kim', role: 'member' }
const guest = { uid: 'g', role: 'guest' }

test('권한 판단: 역할·공개 범위별 열람', () => {
  assert.equal(canRead(lee, DATA.materials[0]), true)
  assert.equal(canRead(lee, DATA.materials[1]), false)
  assert.equal(canRead(kim, DATA.materials[1]), true)
  assert.equal(canRead(guest, DATA.materials[0]), false)
  assert.equal(canRead({ uid: 'x', role: 'pending' }, DATA.materials[0]), false)
  assert.equal(canRead({ uid: 'x', role: 'admin' }, DATA.materials[1]), true)
})

test('AI 에 넘기는 자료: 열람 권한이 없는 미공개 자료는 빠진다', async () => {
  const data = await loadAccessible(fakeDb(DATA), lee)
  assert.deepEqual(data.projects.map((d) => d.id), ['p1'])
  assert.deepEqual(data.materials.map((d) => d.id), ['m1'])
  const { text } = renderContext(data, {})
  assert.ok(text.includes('공개 내용'))
  assert.ok(!text.includes('비밀'))
})

test('참여자는 미공개 자료까지 분석에 포함된다', async () => {
  const data = await loadAccessible(fakeDb(DATA), kim, { projectId: 'p1' })
  assert.deepEqual(data.materials.map((d) => d.id).sort(), ['m1', 'm2'])
})

test('AI 보고서 공개 범위: 미공개 자료가 섞이면 그 열람자만 볼 수 있다', async () => {
  const pub = reportAccess(lee, await loadAccessible(fakeDb(DATA), lee))
  assert.equal(pub.visibility, 'lab')
  const priv = reportAccess(kim, await loadAccessible(fakeDb(DATA), kim))
  assert.equal(priv.visibility, 'restricted')
  assert.deepEqual(priv.accessIds, ['kim'])
})

test('열람자 목록 계산: 작성자·지정 인원·연구 주제 참여자 포함', () => {
  const ids = computeAccessIds({ createdBy: 'a', assigneeId: 'b', sharedWith: ['c'] }, { leadId: 'd', memberIds: ['e'], createdBy: 'f' })
  assert.deepEqual(ids, ['a', 'b', 'c', 'd', 'e', 'f'])
})

test('AI 출력 스키마는 모든 객체에 required/additionalProperties 를 갖춘다', () => {
  const walk = (s, path) => {
    if (s.type === 'object') {
      assert.equal(s.additionalProperties, false, path)
      assert.deepEqual(s.required.sort(), Object.keys(s.properties).sort(), path)
      Object.entries(s.properties).forEach(([k, v]) => walk(v, `${path}.${k}`))
    }
    if (s.type === 'array') walk(s.items, `${path}[]`)
  }
  for (const [name, mode] of Object.entries(MODES)) walk(mode.schema, name)
})
