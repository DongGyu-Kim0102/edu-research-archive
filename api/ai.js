// ─────────────────────────────────────────────────────────────
// POST /api/ai  — 연구실 AI 분석 서버 함수 (Vercel Serverless Function)
//
// 보안 흐름
//  1) 브라우저가 Firebase 로그인 토큰(ID 토큰)을 Authorization 헤더로 보냅니다.
//  2) 서버가 토큰을 검증하고 users/{uid} 의 역할을 확인합니다. (승인된 사용자만)
//  3) 하루 사용 한도를 확인합니다.
//  4) 그 사용자가 "읽을 수 있는" 자료만 모아 Claude 에 보냅니다.
//  5) 결과를 aiReports 에 저장하고(같은 공개 범위), 사용량을 aiUsage 에 기록합니다.
// API 키(ANTHROPIC_API_KEY)와 서비스 계정은 서버 환경 변수에만 존재합니다.
// ─────────────────────────────────────────────────────────────
import { FieldValue } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from '../server/firebaseAdmin.js'
import { loadAccessible, loadUsers, renderContext } from '../server/context.js'
import { MODES, SYSTEM_PROMPT } from '../server/aiModes.js'
import { AIError, MODEL, runStructured } from '../server/claude.js'
import { canRead, computeAccessIds, isActive } from '../shared/access.js'

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 30) // 1인당 하루 AI 요청 횟수
const BOOTSTRAP_ADMIN = (process.env.ADMIN_EMAIL || 'eaststar8@gmail.com').toLowerCase()

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString('utf8')
  if (raw.length > 20000) throw new AIError('요청이 너무 깁니다.', 413)
  return raw ? JSON.parse(raw) : {}
}

// 1~2) 로그인 토큰 검증 + 역할 확인
async function authenticate(req, db) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) throw new AIError('로그인이 필요합니다.', 401)
  let decoded
  try {
    decoded = await adminAuth().verifyIdToken(token, true) // true: 강제 로그아웃된 토큰도 거부
  } catch {
    throw new AIError('로그인이 만료되었습니다. 다시 로그인해 주세요.', 401)
  }
  const snap = await db.collection('users').doc(decoded.uid).get()
  const profile = { uid: decoded.uid, ...(snap.exists ? snap.data() : {}) }
  if (decoded.email?.toLowerCase() === BOOTSTRAP_ADMIN && decoded.email_verified) profile.role = 'admin'
  if (!isActive(profile)) throw new AIError('관리자 승인 후 AI 기능을 사용할 수 있습니다.', 403)
  return profile
}

// 3) 하루 사용 한도 (트랜잭션으로 동시 요청도 안전하게 계산)
async function checkQuota(db, profile) {
  const day = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10) // 한국 시간 기준 날짜
  const ref = db.collection('aiUsage').doc(`${day}_${profile.uid}`)
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const count = snap.exists ? snap.data().count || 0 : 0
    if (profile.role !== 'admin' && count >= DAILY_LIMIT) {
      throw new AIError(`오늘 AI 사용 한도(${DAILY_LIMIT}회)를 모두 썼습니다. 내일 다시 이용해 주세요.`, 429)
    }
    tx.set(ref, { day, uid: profile.uid, name: profile.displayName || profile.email || '', count: count + 1, updatedAt: Date.now() }, { merge: true })
  })
  return ref
}

// AI 보고서의 공개 범위: 보고서에 쓰인 "모든" 자료를 읽을 수 있는 사람만 볼 수 있게 합니다.
//  - 쓰인 자료가 전부 '연구실 공개'면 → 연구실 공개
//  - '참여자 전용' 자료가 하나라도 섞였으면 → 그 자료들의 열람자 교집합(+요청자)만
export function reportAccess(profile, data) {
  const used = Object.values(data).flat()
  const restricted = used.filter((d) => d.visibility !== 'lab')
  if (!restricted.length) return { visibility: 'lab', accessIds: computeAccessIds({ createdBy: profile.uid }) }
  let allowed = null
  for (const d of restricted) {
    const ids = new Set(d.accessIds || [])
    allowed = allowed ? new Set([...allowed].filter((id) => ids.has(id))) : ids
  }
  allowed.add(profile.uid)
  return { visibility: 'restricted', accessIds: [...allowed].sort() }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST 요청만 받습니다.' })
  let usageRef = null
  try {
    const db = adminDb()
    const profile = await authenticate(req, db)
    const body = await readBody(req)
    const mode = MODES[body.mode]
    if (!mode) throw new AIError('알 수 없는 분석 종류입니다.', 400)

    const projectId = typeof body.projectId === 'string' && body.projectId ? body.projectId : null
    const meetingId = typeof body.meetingId === 'string' && body.meetingId ? body.meetingId : null
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 2000) : ''
    if (body.mode === 'ask' && !question) throw new AIError('질문을 입력해 주세요.', 400)

    // 분석 대상 확인 (읽을 권한이 없는 대상은 존재 여부도 알려주지 않습니다)
    let project = null
    let meeting = null
    if (mode.scope === 'meeting') {
      if (!meetingId) throw new AIError('미팅을 선택해 주세요.', 400)
      const m = await db.collection('meetings').doc(meetingId).get()
      meeting = m.exists ? { id: m.id, ...m.data() } : null
      if (!canRead(profile, meeting)) throw new AIError('미팅 기록을 찾을 수 없습니다.', 404)
    }
    const scopeProjectId = mode.scope === 'meeting' ? meeting.projectId || null : projectId
    if (mode.scope === 'project' && !scopeProjectId) throw new AIError('연구 주제를 선택해 주세요.', 400)
    if (scopeProjectId) {
      const p = await db.collection('projects').doc(scopeProjectId).get()
      project = p.exists ? { id: p.id, ...p.data() } : null
      if (!canRead(profile, project)) throw new AIError('연구 주제를 찾을 수 없습니다.', 404)
    }

    usageRef = await checkQuota(db, profile)

    // 4) 권한이 있는 자료만 모으기
    // (연구 주제가 없는 미팅은 그 미팅 하나만 분석합니다)
    const meetingOnly = mode.scope === 'meeting' && !scopeProjectId
    const [data, users] = await Promise.all([
      meetingOnly ? { meetings: [meeting] } : loadAccessible(db, profile, { projectId: scopeProjectId || undefined }),
      loadUsers(db),
    ])
    if (meeting && !data.meetings.some((m) => m.id === meeting.id)) data.meetings.unshift(meeting)
    const projectsById = Object.fromEntries((scopeProjectId ? [project] : data.projects || []).map((p) => [p.id, p]))
    const context = renderContext(data, users, { projectsById })

    const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10)
    const prompt = [
      `오늘 날짜: ${today}`,
      `요청자: ${profile.displayName || profile.email} (${profile.role})`,
      project ? `분석 대상 연구 주제: ${project.title} [projects:${project.id}]` : '분석 범위: 요청자가 열람 가능한 연구실 전체 자료',
      meeting ? `분석 대상 미팅(target): ${meeting.title} [meetings:${meeting.id}]` : '',
      question ? `<question>\n${question}\n</question>` : '',
      `<data>\n${context.text}\n</data>`,
      mode.instruction,
    ].filter(Boolean).join('\n\n')

    const { result, usage } = await runStructured({ system: SYSTEM_PROMPT, prompt, schema: mode.schema })

    // 5) 사용량 기록 + 보고서 저장 (보고서는 대상 자료와 같은 공개 범위로)
    await usageRef.set(
      { inputTokens: FieldValue.increment(usage.inputTokens), outputTokens: FieldValue.increment(usage.outputTokens), model: usage.model || MODEL },
      { merge: true },
    )
    const reportBase = {
      mode: body.mode,
      modeLabel: mode.label,
      projectId: scopeProjectId,
      meetingId,
      question: question || null,
      result,
      truncated: context.truncated,
      model: usage.model || MODEL,
      createdBy: profile.uid,
      createdAt: Date.now(),
    }
    const { visibility, accessIds } = reportAccess(profile, data)
    const reportRef = await db.collection('aiReports').add({ ...reportBase, visibility, accessIds })

    return send(res, 200, { id: reportRef.id, ...reportBase })
  } catch (error) {
    // 실패한 요청은 하루 사용 횟수에서 되돌려 줍니다.
    if (usageRef) await usageRef.set({ count: FieldValue.increment(-1), failures: FieldValue.increment(1) }, { merge: true }).catch(() => {})
    const status = error instanceof AIError ? error.status : 500
    if (status >= 500) console.error('[api/ai]', error)
    return send(res, status, { error: error instanceof AIError ? error.message : '서버 오류가 발생했습니다.' })
  }
}
