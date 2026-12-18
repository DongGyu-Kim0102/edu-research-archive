// 서버 전용: 요청한 사용자가 "읽을 수 있는" 자료만 모아 AI에 넘길 텍스트로 만듭니다.
// 관리자 SDK는 보안 규칙을 건너뛰므로, 여기서 shared/access.js 로 반드시 다시 거릅니다.
import { canRead } from '../shared/access.js'

const COLLECTIONS = ['projects', 'tasks', 'meetings', 'materials', 'papers']
const FIELD_LIMIT = 6000 // 문서 한 필드당 최대 글자 수
const TOTAL_LIMIT = 300000 // AI에 보내는 전체 자료 최대 글자 수 (약 10만 토큰 안팎)

// 사용자가 읽을 수 있는 워크스페이스 자료를 모두 불러옵니다.
export async function loadAccessible(db, profile, { projectId } = {}) {
  const result = {}
  await Promise.all(
    COLLECTIONS.map(async (col) => {
      let ref = db.collection(col)
      if (projectId) {
        ref = col === 'projects' ? null : ref.where('projectId', '==', projectId)
      }
      let docs
      if (ref) {
        const snap = await ref.get()
        docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      } else {
        const one = await db.collection('projects').doc(projectId).get()
        docs = one.exists ? [{ id: one.id, ...one.data() }] : []
      }
      result[col] = docs
        .filter((d) => canRead(profile, d))
        .sort((a, b) => (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0)) // 최신 자료 우선
    }),
  )
  return result
}

export async function loadUsers(db) {
  const snap = await db.collection('users').get()
  const map = {}
  snap.docs.forEach((d) => {
    const u = d.data()
    if (['admin', 'member', 'guest'].includes(u.role)) map[d.id] = u.displayName || u.email || '이름 없음'
  })
  return map
}

// ── 자료 → 텍스트 변환 ──
function clip(text, state) {
  if (text == null || text === '') return ''
  let s = Array.isArray(text) ? text.join(', ') : String(text)
  if (s.length > FIELD_LIMIT) {
    s = s.slice(0, FIELD_LIMIT) + ' …(이하 생략)'
    state.truncated = true
  }
  return s
}

const person = (users, id) => (id ? users[id] || '(알 수 없음)' : '')
const people = (users, ids) => (Array.isArray(ids) ? ids.map((id) => person(users, id)).join(', ') : '')

const RENDERERS = {
  projects: (d, u, s) => ({
    '연구 주제': d.title, 상태: d.status, 진행률: `${d.progress ?? 0}%`, 책임자: person(u, d.leadId),
    참여자: people(u, d.memberIds), 기간: `${d.startDate || '?'} ~ ${d.dueDate || '?'}`,
    키워드: clip(d.keywords, s), 설명: clip(d.description, s),
  }),
  tasks: (d, u, s) => ({
    업무: d.title, 상태: d.status, 우선순위: d.priority, 담당: person(u, d.assigneeId),
    마감: d.dueDate, 메모: clip(d.memo, s), 출처: d.source === 'ai' ? 'AI 제안' : '',
  }),
  meetings: (d, u, s) => ({
    미팅: d.title, 날짜: d.date, 참석: people(u, d.attendeeIds), 안건: clip(d.agenda, s),
    회의록: clip(d.notes, s), 결정사항: clip(d.decisions, s),
  }),
  materials: (d, u, s) => ({
    자료: d.title, 유형: d.type, 키워드: clip(d.keywords, s), 요약: clip(d.summary, s), 본문메모: clip(d.content, s),
  }),
  papers: (d, u, s) => ({
    논문: d.title, 단계: d.stage, 저자: people(u, d.authorIds), 투고처: d.venue, 목표일: d.targetDate,
    분량진행: d.progress != null ? `${d.progress}%` : '', 메모: clip(d.notes, s),
  }),
}

const LABELS = { projects: '연구 주제', tasks: '업무', meetings: '미팅 기록', materials: '연구 자료', papers: '논문' }

// AI 에 넘길 자료 묶음을 만듭니다. 각 문서는 [컬렉션:id] 로 표시해 출처를 추적할 수 있게 합니다.
export function renderContext(data, users, { projectsById = {} } = {}) {
  const state = { truncated: false }
  const parts = []
  let total = 0
  for (const col of COLLECTIONS) {
    const docs = data[col] || []
    if (!docs.length) continue
    parts.push(`## ${LABELS[col]} (${docs.length}건)`)
    for (const d of docs) {
      const fields = RENDERERS[col](d, users, state)
      if (col !== 'projects' && d.projectId) fields['연구 주제'] = projectsById[d.projectId]?.title || d.projectId
      const body = Object.entries(fields)
        .filter(([, v]) => v !== '' && v != null)
        .map(([k, v]) => `- ${k}: ${v}`)
        .join('\n')
      const block = `<doc ref="${col}:${d.id}">\n${body}\n</doc>`
      if (total + block.length > TOTAL_LIMIT) {
        state.truncated = true
        parts.push('(자료가 많아 일부는 포함하지 못했습니다.)')
        return { text: parts.join('\n'), truncated: true }
      }
      total += block.length
      parts.push(block)
    }
  }
  return { text: parts.join('\n') || '(등록된 자료가 없습니다.)', truncated: state.truncated }
}
