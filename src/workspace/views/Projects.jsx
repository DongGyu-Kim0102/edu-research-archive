import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { Badge, Card, Empty, PageHeader, ProgressBar, VisibilityBadge, btnGhost, btnPrimary, nameOf, namesOf } from '../ui.jsx'
import { PROJECT_STATUS } from '../schema.js'
import { TaskList } from './Tasks.jsx'
import { MeetingList } from './Meetings.jsx'
import { MaterialList } from './Materials.jsx'
import { PaperList } from './Papers.jsx'
import { ReportHistory } from './AIAssistant.jsx'
import AIResult from '../AIResult.jsx'
import { canDelete, canEdit } from '../../../shared/access.js'

export default function Projects({ ctx, param }) {
  const project = param && ctx.projects.find((p) => p.id === param)
  if (param && project) return <ProjectDetail ctx={ctx} project={project} />
  return <ProjectList ctx={ctx} missing={param && !project} />
}

function ProjectList({ ctx, missing }) {
  const [status, setStatus] = useState('')
  const list = ctx.projects.filter((p) => !status || p.status === status)
  return (
    <div>
      <PageHeader title="연구 주제" description="연구 주제별 진행 단계와 참여자, 연결된 업무·미팅·자료·논문을 관리합니다.">
        <button className={btnPrimary} onClick={() => ctx.openForm('projects')}><Plus className="h-4 w-4" /> 연구 주제 추가</button>
      </PageHeader>
      {missing && <p className="mb-3 text-sm text-red-700">연구 주제를 찾을 수 없거나 열람 권한이 없습니다.</p>}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {['', ...PROJECT_STATUS].map((s) => (
          <button key={s || 'all'} onClick={() => setStatus(s)} className={`rounded-full border px-3 py-1 text-xs ${status === s ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white' : 'border-stone-300 bg-white text-stone-600'}`}>{s || '전체'}</button>
        ))}
      </div>
      {list.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((p) => {
            const open = ctx.tasks.filter((t) => t.projectId === p.id && t.status !== '완료').length
            return (
              <button key={p.id} className="text-left" onClick={() => ctx.navigate(`ws/projects/${p.id}`)}>
                <Card className="h-full transition hover:border-[#1e3a5f]">
                  <div className="mb-2 flex flex-wrap gap-1.5"><Badge tone="blue">{p.status}</Badge><VisibilityBadge visibility={p.visibility} /></div>
                  <p className="font-serif text-lg font-bold text-stone-900">{p.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-stone-600">{p.description}</p>
                  <div className="mt-3"><ProgressBar value={p.progress} /></div>
                  <p className="mt-2 text-xs text-stone-500">책임 {nameOf(ctx.users, p.leadId)} · 참여 {(p.memberIds || []).length}명 · 미완료 업무 {open}건{p.dueDate ? ` · ~${p.dueDate}` : ''}</p>
                </Card>
              </button>
            )
          })}
        </div>
      ) : <Empty>등록된 연구 주제가 없습니다. ‘연구 주제 추가’로 시작하세요.</Empty>}
    </div>
  )
}

const TABS = [
  ['overview', '개요'],
  ['tasks', '업무'],
  ['meetings', '미팅'],
  ['materials', '자료'],
  ['papers', '논문'],
  ['ai', 'AI 분석'],
]

function ProjectDetail({ ctx, project: p }) {
  const [tab, setTab] = useState('overview')
  const [busy, setBusy] = useState(false)
  const [latest, setLatest] = useState(null)
  const of = (col) => ctx[col].filter((x) => x.projectId === p.id)
  const tasks = of('tasks')
  const reports = of('aiReports')
  const preset = { projectId: p.id }

  async function analyze() {
    setBusy(true)
    const r = await ctx.runAI({ mode: 'project-report', projectId: p.id })
    setBusy(false)
    if (r) {
      setLatest(r)
      setTab('ai')
    }
  }

  return (
    <div>
      <button className="mb-3 inline-flex items-center gap-1 text-sm text-stone-600 hover:text-[#1e3a5f]" onClick={() => ctx.navigate('ws/projects')}><ArrowLeft className="h-4 w-4" /> 연구 주제 목록</button>
      <PageHeader title={p.title} description={`${p.status} · 책임 ${nameOf(ctx.users, p.leadId)} · ${p.startDate || '?'} ~ ${p.dueDate || '?'}`}>
        <button className={btnPrimary} onClick={analyze} disabled={busy}><Sparkles className="h-4 w-4" /> {busy ? 'AI 분석 중…' : 'AI 진행 분석'}</button>
        {canEdit(ctx.profile, p) && <button className={btnGhost} onClick={() => ctx.openForm('projects', p)}><Pencil className="h-4 w-4" /> 수정</button>}
        {canDelete(ctx.profile, p) && <button className={btnGhost} onClick={async () => { await ctx.remove('projects', p.id); ctx.navigate('ws/projects') }}><Trash2 className="h-4 w-4" /></button>}
      </PageHeader>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-stone-200" role="tablist">
        {TABS.map(([k, l]) => {
          const count = k === 'overview' ? null : k === 'ai' ? reports.length : of(k).length
          return (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 border-b-2 px-3 py-2 text-sm ${tab === k ? 'border-[#1e3a5f] font-semibold text-[#1e3a5f]' : 'border-transparent text-stone-600'}`}>
              {l}{count != null && <span className="ml-1 text-xs text-stone-400">{count}</span>}
            </button>
          )
        })}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card title="연구 개요" className="md:col-span-2">
            <p className="whitespace-pre-wrap text-sm">{p.description || '개요가 없습니다.'}</p>
            {(p.keywords || []).length > 0 && <p className="mt-3 text-xs text-stone-500">{p.keywords.map((k) => `#${k}`).join(' ')}</p>}
          </Card>
          <Card title="현황">
            <ProgressBar value={p.progress} />
            <dl className="mt-3 space-y-1 text-sm">
              <Row k="참여자" v={namesOf(ctx.users, p.memberIds) || '-'} />
              <Row k="공개 범위" v={<VisibilityBadge visibility={p.visibility} />} />
              <Row k="업무" v={`${tasks.filter((t) => t.status === '완료').length} / ${tasks.length} 완료`} />
              <Row k="미팅" v={`${of('meetings').length}회`} />
              <Row k="자료" v={`${of('materials').length}건`} />
              <Row k="논문" v={of('papers').map((x) => x.stage).join(', ') || '-'} />
            </dl>
          </Card>
        </div>
      )}
      {tab === 'tasks' && <Section ctx={ctx} col="tasks" preset={preset} label="업무 추가"><TaskList ctx={ctx} tasks={tasks} /></Section>}
      {tab === 'meetings' && <Section ctx={ctx} col="meetings" preset={preset} label="미팅 기록"><MeetingList ctx={ctx} meetings={of('meetings')} /></Section>}
      {tab === 'materials' && <Section ctx={ctx} col="materials" preset={preset} label="자료 추가"><MaterialList ctx={ctx} materials={of('materials')} /></Section>}
      {tab === 'papers' && <Section ctx={ctx} col="papers" preset={preset} label="논문 추가"><div className="grid gap-3 md:grid-cols-2"><PaperList ctx={ctx} papers={of('papers')} /></div></Section>}
      {tab === 'ai' && (
        <div className="space-y-4">
          {latest && <Card title="방금 받은 분석"><AIResult report={latest} ctx={ctx} onAddTasks={ctx.addTasks} /></Card>}
          <Card title="이 연구 주제의 AI 분석 기록">
            {reports.length ? <ReportHistory ctx={ctx} reports={reports.filter((r) => r.id !== latest?.id)} /> : <Empty>‘AI 진행 분석’ 버튼으로 첫 분석을 실행하세요.</Empty>}
          </Card>
        </div>
      )}
    </div>
  )
}

function Section({ ctx, col, preset, label, children }) {
  return (
    <div>
      <div className="mb-3 flex justify-end"><button className={btnPrimary} onClick={() => ctx.openForm(col, null, preset)}><Plus className="h-4 w-4" /> {label}</button></div>
      {children}
    </div>
  )
}

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-2"><dt className="text-stone-500">{k}</dt><dd className="text-right">{v}</dd></div>
)
