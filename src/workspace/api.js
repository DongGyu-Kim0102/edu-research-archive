// 워크스페이스 데이터 저장·삭제와 AI 호출을 담당합니다.
import { collection, doc, deleteDoc, setDoc, writeBatch } from 'firebase/firestore'
import { auth, db } from '../firebase.js'
import { canManageAccess, computeAccessIds } from '../../shared/access.js'

// 문서 저장(추가·수정): 공개 범위와 열람자 목록(accessIds)을 함께 계산해 저장합니다.
export async function saveRecord(col, record, { profile, projects }) {
  const isNew = !record.id
  const ref = isNew ? doc(collection(db, col)) : doc(db, col, record.id)
  const { id, ...data } = record
  const project = col === 'projects' ? null : projects.find((p) => p.id === data.projectId)
  const createdBy = data.createdBy || profile.uid
  const visibility = data.visibility || project?.visibility || 'lab'
  const payload = {
    ...data,
    createdBy,
    createdAt: data.createdAt || Date.now(),
    updatedAt: Date.now(),
    updatedBy: profile.uid,
    visibility,
    sharedWith: data.sharedWith || [],
  }
  payload.accessIds = computeAccessIds(payload, project)

  // 공개 범위를 바꿀 권한이 없는 사람이 고칠 때는 기존 공개 범위를 그대로 둡니다.
  const existing = isNew ? null : (cache[col] || []).find((d) => d.id === record.id)
  if (existing && !canManageAccess(profile, existing)) {
    payload.visibility = existing.visibility
    payload.accessIds = existing.accessIds
  }
  await setDoc(ref, payload)

  // 연구 주제의 참여자·공개 범위가 바뀌면, 딸린 업무·미팅·자료·논문의 열람자 목록도 맞춰 줍니다.
  if (col === 'projects' && !isNew) await syncProjectChildren({ id: ref.id, ...payload }, profile)
  return ref.id
}

// 화면에 불러온 최신 데이터 (Workspace.jsx 가 갱신)
let cache = {}
export function setDataCache(data) {
  cache = data
}

async function syncProjectChildren(project, profile) {
  const batch = writeBatch(db)
  let count = 0
  for (const col of ['tasks', 'meetings', 'materials', 'papers']) {
    for (const child of cache[col] || []) {
      if (child.projectId !== project.id || !canManageAccess(profile, child)) continue
      const accessIds = computeAccessIds(child, project)
      // 연구 주제를 '참여자 전용'으로 바꾸면 딸린 문서도 함께 비공개로 바꿉니다. (반대 방향은 자동으로 공개하지 않음)
      const visibility = project.visibility === 'restricted' ? 'restricted' : child.visibility
      if (accessIds.join() !== (child.accessIds || []).join() || visibility !== child.visibility) {
        batch.update(doc(db, col, child.id), { accessIds, visibility })
        count++
      }
    }
  }
  if (count) await batch.commit()
}

export const deleteRecord = (col, id) => deleteDoc(doc(db, col, id))

// AI 분석 요청: 로그인 토큰을 함께 보내 서버가 신원과 권한을 확인합니다.
export async function callAI(payload) {
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw new Error('로그인이 필요합니다.')
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  })
  let body = {}
  try {
    body = await res.json()
  } catch {
    /* 응답이 JSON 이 아닐 때 */
  }
  if (!res.ok) throw new Error(body.error || `AI 요청 실패 (${res.status})`)
  return body
}
