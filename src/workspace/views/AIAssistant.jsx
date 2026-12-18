import { useState } from 'react'
import { Bot, Send, Sparkles } from 'lucide-react'
import { Card, Empty, PageHeader, btnPrimary, inputClass } from '../ui.jsx'
import AIResult from '../AIResult.jsx'

// AI 연구 비서: 연구실 전체 브리핑 + 자료 질의응답 + 지난 분석 기록
export default function AIAssistant({ ctx }) {
  const [question, setQuestion] = useState('')
  const [projectId, setProjectId] = useState('')
  const [busy, setBusy] = useState('')
  const [latest, setLatest] = useState(null)
  const history = ctx.aiReports.filter((r) => !latest || r.id !== latest.id)

  async function run(payload, label) {
    setBusy(label)
    const r = await ctx.runAI(payload)
    setBusy('')
    if (r) setLatest(r)
  }

  return (
    <div className="space-y-6">
      <PageHeader title="AI 연구 비서" description="축적된 연구 자료와 미팅 기록을 분석해 진행 상황을 정리하고 후속 업무를 제안합니다. 내가 볼 수 있는 자료만 분석에 사용됩니다." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="연구실 전체 현황 브리핑">
          <p className="mb-3 text-sm text-stone-600">연구 주제별 상태, 연구원별 업무량, 논문 파이프라인, 이번 주 우선순위와 후속 연구 아이디어를 정리합니다.</p>
          <button className={btnPrimary} disabled={!!busy} onClick={() => run({ mode: 'lab-brief' }, 'brief')}>
            <Sparkles className="h-4 w-4" /> {busy === 'brief' ? '분석 중… (최대 1~2분)' : '주간 브리핑 생성'}
          </button>
        </Card>

        <Card title="연구 자료에 질문하기">
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (question.trim()) run({ mode: 'ask', question, projectId: projectId || undefined }, 'ask')
            }}
          >
            <textarea rows={3} className={inputClass} placeholder="예: 지금까지 조사한 공공도서관 사례에서 공통으로 나타난 평면 구성 특징은?" value={question} onChange={(e) => setQuestion(e.target.value)} />
            <div className="flex gap-2">
              <select className={inputClass} value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="범위">
                <option value="">연구실 전체 자료</option>
                {ctx.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <button className={btnPrimary} disabled={!!busy || !question.trim()}><Send className="h-4 w-4" /> {busy === 'ask' ? '답변 중…' : '질문'}</button>
            </div>
          </form>
        </Card>
      </div>

      {latest && (
        <Card title="방금 받은 분석">
          <AIResult report={latest} ctx={ctx} onAddTasks={ctx.addTasks} />
        </Card>
      )}

      <Card title="지난 AI 분석 기록">
        {history.length ? <ReportHistory ctx={ctx} reports={history} /> : <Empty><Bot className="mx-auto mb-2 h-6 w-6" />아직 분석 기록이 없습니다.</Empty>}
      </Card>
    </div>
  )
}

export function ReportHistory({ ctx, reports }) {
  const [openId, setOpenId] = useState(null)
  return (
    <ul className="divide-y divide-stone-100">
      {reports.slice(0, 30).map((r) => (
        <li key={r.id} className="py-2">
          <button className="flex w-full justify-between gap-2 text-left text-sm" onClick={() => setOpenId(openId === r.id ? null : r.id)} aria-expanded={openId === r.id}>
            <span className="truncate">{r.modeLabel}{r.question ? ` — ${r.question}` : ''}{r.projectId ? ` · ${ctx.projects.find((p) => p.id === r.projectId)?.title ?? ''}` : ''}</span>
            <span className="shrink-0 text-xs text-stone-500">{new Date(r.createdAt).toLocaleDateString('ko-KR')}</span>
          </button>
          {openId === r.id && <div className="mt-3 rounded-md bg-stone-50 p-4"><AIResult report={r} ctx={ctx} onAddTasks={ctx.addTasks} /></div>}
        </li>
      ))}
    </ul>
  )
}
