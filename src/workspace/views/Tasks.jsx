import { useState } from 'react'
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Badge, Card, DueBadge, Empty, PageHeader, STATUS_TONE, btnGhost, btnPrimary, inputClass, nameOf } from '../ui.jsx'
import { TASK_STATUS } from '../schema.js'
import { canDelete, canEdit } from '../../../shared/access.js'

// 업무 화면: 상태별 보드 / 연구원별 보기
export default function Tasks({ ctx }) {
  const [view, setView] = useState('status')
  const [projectId, setProjectId] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const people = ctx.users.filter((u) => ['admin', 'member', 'guest'].includes(u.role))
  const tasks = ctx.tasks.filter((t) => (!projectId || t.projectId === projectId) && (!assigneeId || t.assigneeId === assigneeId))

  return (
    <div>
      <PageHeader title="업무" description="연구 주제별 업무와 연구원별 담당 업무를 관리합니다.">
        <button className={btnPrimary} onClick={() => ctx.openForm('tasks', null, { projectId })}><Plus className="h-4 w-4" /> 업무 추가</button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-md border border-stone-300 bg-white p-0.5 text-sm">
          {[['status', '상태별'], ['member', '연구원별']].map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={`rounded px-3 py-1 ${view === k ? 'bg-[#1e3a5f] text-white' : 'text-stone-600'}`}>{l}</button>
          ))}
        </div>
        <select className={`${inputClass} w-auto`} value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="연구 주제 필터">
          <option value="">모든 연구 주제</option>
          {ctx.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <select className={`${inputClass} w-auto`} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} aria-label="담당자 필터">
          <option value="">모든 담당자</option>
          {people.map((u) => <option key={u.uid} value={u.uid}>{u.displayName || u.email}</option>)}
        </select>
      </div>

      {view === 'status' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUS.map((s) => {
            const list = tasks.filter((t) => t.status === s)
            return (
              <Card key={s} title={`${s} (${list.length})`}>
                <TaskList ctx={ctx} tasks={list} compact />
              </Card>
            )
          })}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {[...people.map((u) => ({ key: u.uid, label: u.displayName || u.email })), { key: '', label: '미지정' }].map(({ key, label }) => {
            const list = tasks.filter((t) => (t.assigneeId || '') === key && t.status !== '완료')
            if (!list.length && !key) return null
            return (
              <Card key={key || 'none'} title={`${label} · 진행 중 ${list.length}건`}>
                <TaskList ctx={ctx} tasks={list} showProject />
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// 업무 목록 (연구 주제 상세 화면에서도 재사용)
export function TaskList({ ctx, tasks, compact, showProject }) {
  if (!tasks.length) return <Empty>업무가 없습니다.</Empty>
  const sorted = [...tasks].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
  return (
    <ul className="space-y-2">
      {sorted.map((t) => {
        const editable = canEdit(ctx.profile, t)
        return (
          <li key={t.id} className="rounded-md border border-stone-200 bg-white p-3 text-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">
                {t.source === 'ai' && <Sparkles className="mr-1 inline h-3.5 w-3.5 text-violet-600" aria-label="AI 제안" />}
                {t.title}
              </p>
              <DueBadge date={t.dueDate} done={t.status === '완료'} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
              <Badge tone={STATUS_TONE[t.priority]}>{t.priority}</Badge>
              <span>{nameOf(ctx.users, t.assigneeId)}</span>
              {showProject && t.projectId && <span>· {ctx.projects.find((p) => p.id === t.projectId)?.title}</span>}
            </div>
            {!compact && t.memo && <p className="mt-1 whitespace-pre-wrap text-xs text-stone-600">{t.memo}</p>}
            {editable && (
              <div className="mt-2 flex items-center gap-1.5">
                <select
                  className="rounded border border-stone-300 px-1.5 py-1 text-xs"
                  value={t.status}
                  onChange={(e) => ctx.save('tasks', { ...t, status: e.target.value })}
                  aria-label="상태 변경"
                >
                  {TASK_STATUS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button className={`${btnGhost} px-2 py-1`} onClick={() => ctx.openForm('tasks', t)} aria-label="수정"><Pencil className="h-3.5 w-3.5" /></button>
                {canDelete(ctx.profile, t) && <button className={`${btnGhost} px-2 py-1`} onClick={() => ctx.remove('tasks', t.id)} aria-label="삭제"><Trash2 className="h-3.5 w-3.5" /></button>}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
