// ─────────────────────────────────────────────────────────────
// 워크스페이스 "데이터 설계도"
// 입력 칸을 추가·변경하려면 이 파일의 fields 배열만 고치면 됩니다.
// (입력 팝업 RecordForm.jsx 가 이 설계를 보고 자동으로 화면을 그립니다.)
//
// type 종류: text | textarea | number | date | select | tags | member | members | project
// ─────────────────────────────────────────────────────────────

export const PROJECT_STATUS = ['기획', '문헌·사례 조사', '현장 조사', '설계·분석', '집필', '완료', '보류']
export const TASK_STATUS = ['할 일', '진행 중', '검토 대기', '완료']
export const PRIORITY = ['높음', '보통', '낮음']
export const PAPER_STAGE = ['구상', '초고 작성', '내부 검토', '투고', '심사 중', '수정 후 재투고', '게재 확정', '게재']
export const MATERIAL_TYPE = ['문헌', '사례 분석', '현장 조사', '도면·이미지', '모형·설계안', '데이터', '인터뷰', '연구 노트', '기타']

export const ENTITIES = {
  projects: {
    label: '연구 주제',
    fields: [
      { key: 'title', label: '연구 주제명', type: 'text', required: true },
      { key: 'description', label: '연구 개요·목표', type: 'textarea', rows: 4 },
      { key: 'status', label: '진행 단계', type: 'select', options: PROJECT_STATUS, default: '기획' },
      { key: 'progress', label: '진행률(%)', type: 'number', min: 0, max: 100, default: 0 },
      { key: 'leadId', label: '책임 연구원', type: 'member' },
      { key: 'memberIds', label: '참여 연구원', type: 'members' },
      { key: 'startDate', label: '시작일', type: 'date' },
      { key: 'dueDate', label: '종료 예정일', type: 'date' },
      { key: 'keywords', label: '키워드', type: 'tags', placeholder: '공공건축, 도시재생, 설계방법론' },
    ],
  },
  tasks: {
    label: '업무',
    fields: [
      { key: 'title', label: '업무 내용', type: 'text', required: true },
      { key: 'projectId', label: '연구 주제', type: 'project' },
      { key: 'assigneeId', label: '담당자', type: 'member' },
      { key: 'status', label: '상태', type: 'select', options: TASK_STATUS, default: '할 일' },
      { key: 'priority', label: '우선순위', type: 'select', options: PRIORITY, default: '보통' },
      { key: 'dueDate', label: '마감일', type: 'date' },
      { key: 'memo', label: '메모', type: 'textarea', rows: 3 },
    ],
  },
  meetings: {
    label: '미팅 기록',
    fields: [
      { key: 'title', label: '미팅 제목', type: 'text', required: true },
      { key: 'projectId', label: '연구 주제', type: 'project' },
      { key: 'date', label: '날짜', type: 'date', default: 'today' },
      { key: 'attendeeIds', label: '참석자', type: 'members' },
      { key: 'agenda', label: '안건', type: 'textarea', rows: 2 },
      { key: 'notes', label: '회의 내용', type: 'textarea', rows: 8, placeholder: '논의 내용, 피드백, 크리틱 내용을 자유롭게 기록하세요. AI가 이 내용을 분석합니다.' },
      { key: 'decisions', label: '결정 사항', type: 'textarea', rows: 3 },
      { key: 'nextMeeting', label: '다음 미팅', type: 'date' },
    ],
  },
  materials: {
    label: '연구 자료',
    fields: [
      { key: 'title', label: '자료명', type: 'text', required: true },
      { key: 'projectId', label: '연구 주제', type: 'project' },
      { key: 'type', label: '유형', type: 'select', options: MATERIAL_TYPE, default: '문헌' },
      { key: 'summary', label: '요약', type: 'textarea', rows: 3 },
      { key: 'content', label: '본문·메모 (AI 분석 대상)', type: 'textarea', rows: 8, placeholder: '발췌문, 분석 메모, 조사 결과 등. 파일은 아래 링크로 연결하세요.' },
      { key: 'link', label: '파일 링크 (Google Drive 등)', type: 'text', placeholder: 'https://' },
      { key: 'keywords', label: '키워드', type: 'tags' },
    ],
  },
  papers: {
    label: '논문',
    fields: [
      { key: 'title', label: '논문 제목(가제)', type: 'text', required: true },
      { key: 'projectId', label: '연구 주제', type: 'project' },
      { key: 'stage', label: '집필 단계', type: 'select', options: PAPER_STAGE, default: '구상' },
      { key: 'authorIds', label: '저자', type: 'members' },
      { key: 'venue', label: '투고 학술지·학회', type: 'text', placeholder: '대한건축학회논문집 등' },
      { key: 'targetDate', label: '목표일(투고·마감)', type: 'date' },
      { key: 'progress', label: '원고 진행률(%)', type: 'number', min: 0, max: 100, default: 0 },
      { key: 'link', label: '원고 링크', type: 'text', placeholder: 'https://' },
      { key: 'notes', label: '메모 (심사 의견, 수정 사항 등)', type: 'textarea', rows: 4 },
    ],
  },
}

// 날짜 도우미
export const today = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10)
export function daysFromToday(n) {
  return new Date(Date.now() + 9 * 3600 * 1000 + n * 86400000).toISOString().slice(0, 10)
}
export function daysLeft(dateStr) {
  if (!dateStr) return null
  return Math.round((new Date(dateStr) - new Date(today())) / 86400000)
}
