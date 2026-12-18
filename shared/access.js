// ─────────────────────────────────────────────────────────────
// 접근 권한 규칙 (브라우저와 서버가 "같은 규칙"을 쓰도록 한 파일에 모았습니다)
//
// ※ 실제 보안의 최종 관문은 firestore.rules(데이터베이스)와 api/ai.js(서버)입니다.
//   이 파일은 화면에서 버튼을 보여줄지 말지, 서버가 AI에 어떤 자료를 넘길지
//   판단할 때 쓰는 "같은 기준"입니다. 규칙을 바꾸면 firestore.rules 도 함께 바꾸세요.
// ─────────────────────────────────────────────────────────────

// 사용자 역할
export const ROLES = {
  admin: '관리자(교수)',
  member: '연구원',
  guest: '외부 협력자',
  pending: '승인 대기',
  disabled: '사용 중지',
}

// 자료 공개 범위
export const VISIBILITY = {
  lab: '연구실 공개', // 정식 연구원(member)과 관리자 모두 열람
  restricted: '참여자 전용', // accessIds 에 들어 있는 사람 + 관리자만 열람
}

// 워크스페이스(비공개 영역) 컬렉션 이름
export const WORKSPACE_COLLECTIONS = ['projects', 'tasks', 'meetings', 'materials', 'papers', 'aiReports']

export const isAdmin = (profile) => profile?.role === 'admin'
export const isMember = (profile) => profile?.role === 'admin' || profile?.role === 'member'
export const isActive = (profile) => ['admin', 'member', 'guest'].includes(profile?.role)

// 이 사람이 이 문서를 읽을 수 있는가?
export function canRead(profile, docData) {
  if (!docData || !isActive(profile)) return false
  if (isAdmin(profile)) return true
  if (isMember(profile) && docData.visibility === 'lab') return true
  return Array.isArray(docData.accessIds) && docData.accessIds.includes(profile.uid)
}

// 이 사람이 이 문서를 고칠 수 있는가? (firestore.rules 의 canEdit 과 같은 기준)
export function canEdit(profile, docData) {
  if (!canRead(profile, docData)) return false
  if (isAdmin(profile) || docData.createdBy === profile.uid) return true
  if (Array.isArray(docData.accessIds) && docData.accessIds.includes(profile.uid)) return true
  return isMember(profile) && docData.visibility === 'lab'
}

// 공개 범위·접근자 목록을 바꿀 수 있는가?
export function canManageAccess(profile, docData) {
  if (isAdmin(profile)) return true
  if (docData.createdBy === profile.uid) return true
  return isMember(profile) && Array.isArray(docData.accessIds) && docData.accessIds.includes(profile.uid)
}

export const canDelete = (profile, docData) =>
  isAdmin(profile) || (isActive(profile) && docData.createdBy === profile.uid)

// 기록에 등장하는 "사람" 필드들 → 이 사람들은 자동으로 열람 권한을 받습니다.
const PEOPLE_FIELDS = ['leadId', 'memberIds', 'assigneeId', 'attendeeIds', 'authorIds', 'sharedWith']

// 문서의 accessIds(열람 가능한 사람 목록)를 계산합니다.
//  = 작성자 + 문서에 지정된 사람들 + (연결된 연구 주제의 책임자·참여자)
export function computeAccessIds(record, project) {
  const ids = new Set()
  if (record.createdBy) ids.add(record.createdBy)
  const collect = (source) => {
    for (const field of PEOPLE_FIELDS) {
      const v = source?.[field]
      if (Array.isArray(v)) v.forEach((id) => id && ids.add(id))
      else if (typeof v === 'string' && v) ids.add(v)
    }
  }
  collect(record)
  if (project) {
    if (project.createdBy) ids.add(project.createdBy)
    collect({ leadId: project.leadId, memberIds: project.memberIds })
  }
  return [...ids].sort()
}
