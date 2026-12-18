import { useState } from 'react'
import { ChevronDown, ChevronUp, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Card, Empty, PageHeader, VisibilityBadge, btnGhost, btnPrimary, inputClass, namesOf } from '../ui.jsx'
import AIResult from '../AIResult.jsx'
import { canDelete, canEdit } from '../../../shared/access.js'

// 미팅 기록 화면
export default function Meetings({ ctx }) {
  const [projectId, setProjectId] = useState('')
  const [q, setQ] = useState('')
  const list = ctx.meetings.filter(
    (m) => (!projectId || m.projectId === projectId) && `${m.title} ${m.notes} ${m.decisions}`.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <div>
      <PageHeader title="미팅 기록" description="지도 미팅·크리틱·연구 회의를 기록하고, AI로 후속 업무를 도출합니다.">
        <button className={btnPrimary} onClick={() => ctx.openForm('meetings', null, { projectId })}><Plus className="h-4 w-4" /> 미팅 기록</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className={`${inputClass} max-w-xs`} placeholder="내용 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${inputClass} w-auto`} value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="연구 주제 필터">
          <option value="">모든 연구 주제</option>
          {ctx.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>
      <MeetingList ctx={ctx} meetings={list} />
    </div>
  )
}

export function MeetingList({ ctx, meetings }) {
  if (!meetings.length) return <Empty>미팅 기록이 없습니다.</Empty>
  const sorted = [...meetings].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  return <div className="space-y-3">{sorted.map((m) => <MeetingItem key={m.id} ctx={ctx} m={m} />)}</div>
}

function MeetingItem({ ctx, m }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const reports = ctx.aiReports.filter((r) => r.meetingId === m.id)
  const [report, setReport] = useState(null)
  const shown = report || reports[0]

  async function analyze() {
    setBusy(true)
    const r = await ctx.runAI({ mode: 'meeting-actions', meetingId: m.id })
    setBusy(false)
    if (r) {
      setReport(r)
      setOpen(true)
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <button className="min-w-0 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          <p className="font-medium">{m.title} {open ? <ChevronUp className="inline h-4 w-4" /> : <ChevronDown className="inline h-4 w-4" />}</p>
          <p className="text-xs text-stone-500">
            {m.date} · {ctx.projects.find((p) => p.id === m.projectId)?.title || '일반'} · 참석 {namesOf(ctx.users, m.attendeeIds) || '-'}
          </p>
        </button>
        <div className="flex items-center gap-1.5">
          <VisibilityBadge visibility={m.visibility} />
          <button className={btnGhost} onClick={analyze} disabled={busy}><Sparkles className="h-4 w-4 text-violet-600" /> {busy ? '분석 중…' : '후속 업무 도출'}</button>
          {canEdit(ctx.profile, m) && <button className={`${btnGhost} px-2`} onClick={() => ctx.openForm('meetings', m)} aria-label="수정"><Pencil className="h-4 w-4" /></button>}
          {canDelete(ctx.profile, m) && <button className={`${btnGhost} px-2`} onClick={() => ctx.remove('meetings', m.id)} aria-label="삭제"><Trash2 className="h-4 w-4" /></button>}
        </div>
      </div>
      {open && (
        <div className="mt-3 space-y-3 border-t border-stone-100 pt-3 text-sm">
          {m.agenda && <Field label="안건" text={m.agenda} />}
          {m.notes && <Field label="회의 내용" text={m.notes} />}
          {m.decisions && <Field label="결정 사항" text={m.decisions} />}
          {m.nextMeeting && <p className="text-xs text-stone-500">다음 미팅: {m.nextMeeting}</p>}
          {shown && (
            <div className="rounded-md bg-violet-50/50 p-4">
              <AIResult report={shown} ctx={ctx} onAddTasks={ctx.addTasks} />
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

const Field = ({ label, text }) => (
  <div>
    <p className="text-xs font-semibold text-stone-600">{label}</p>
    <p className="whitespace-pre-wrap">{text}</p>
  </div>
)
