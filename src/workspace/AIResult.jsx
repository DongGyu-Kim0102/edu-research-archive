import { useState } from 'react'
import { AlertTriangle, ListPlus, Sparkles } from 'lucide-react'
import { Badge, btnPrimary, STATUS_TONE } from './ui.jsx'
import { daysFromToday } from './schema.js'

// AI 분석 결과를 보기 좋게 그립니다. (필드 이름은 server/aiModes.js 의 schema 와 같습니다)
const SECTION_LABELS = {
  summary: '요약',
  headline: '핵심 요약',
  answer: '답변',
  achievements: '주요 성과',
  decisions: '결정 사항',
  openQuestions: '미해결 질문',
  recurringIssues: '반복되는 이슈',
  priorities: '이번 주 우선순위',
  followUpResearch: '후속 연구 아이디어',
  followUpQuestions: '더 물어볼 만한 질문',
  paperAdvice: '논문 집필 조언',
  paperPipeline: '논문 파이프라인',
}

export default function AIResult({ report, ctx, onAddTasks }) {
  const r = report.result || {}
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
        <Badge tone="purple"><Sparkles className="h-3 w-3" /> {report.modeLabel}</Badge>
        <span>{new Date(report.createdAt).toLocaleString('ko-KR')}</span>
        {report.question && <span className="text-stone-700">Q. {report.question}</span>}
      </div>
      {report.truncated && (
        <p className="flex items-center gap-1.5 rounded-md bg-amber-50 p-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4" /> 자료가 많아 일부(오래된 자료 또는 긴 본문의 뒷부분)는 분석에서 제외되었습니다.
        </p>
      )}

      {['headline', 'summary', 'answer'].map((k) => r[k] && <Section key={k} title={SECTION_LABELS[k]}><p className="whitespace-pre-wrap">{r[k]}</p></Section>)}

      {r.progressAssessment && (
        <Section title="진행률 평가">
          <p><b>AI 추정 진행률 {r.progressAssessment.estimatedPercent}%</b> — {r.progressAssessment.rationale}</p>
        </Section>
      )}

      {r.projectStatuses?.length > 0 && (
        <Section title="연구 주제별 상태">
          <ul className="space-y-1">
            {r.projectStatuses.map((p, i) => (
              <li key={i}><Badge tone={p.status === '순조' ? 'green' : p.status === '주의' ? 'amber' : 'red'}>{p.status}</Badge> <b>{p.project}</b> — {p.comment}</li>
            ))}
          </ul>
        </Section>
      )}
      {r.memberWorkload?.length > 0 && (
        <Section title="연구원별 업무">
          <ul className="space-y-1">{r.memberWorkload.map((m, i) => <li key={i}><b>{m.member}</b> — {m.comment}</li>)}</ul>
        </Section>
      )}
      {r.risks?.length > 0 && (
        <Section title="위험 요소와 대응">
          <ul className="space-y-1">
            {r.risks.map((x, i) => <li key={i}><Badge tone={STATUS_TONE[x.severity]}>{x.severity}</Badge> {x.issue} → <span className="text-stone-600">{x.suggestion}</span></li>)}
          </ul>
        </Section>
      )}

      {['achievements', 'decisions', 'openQuestions', 'recurringIssues', 'priorities', 'followUpResearch', 'followUpQuestions'].map(
        (k) => r[k]?.length > 0 && (
          <Section key={k} title={SECTION_LABELS[k]}>
            <ul className="list-disc space-y-0.5 pl-5">{r[k].map((t, i) => <li key={i}>{t}</li>)}</ul>
          </Section>
        ),
      )}
      {['paperPipeline', 'paperAdvice'].map((k) => r[k] && <Section key={k} title={SECTION_LABELS[k]}><p className="whitespace-pre-wrap">{r[k]}</p></Section>)}

      {r.suggestedTasks?.length > 0 && <SuggestedTasks tasks={r.suggestedTasks} report={report} ctx={ctx} onAddTasks={onAddTasks} />}

      {r.sources?.length > 0 && <p className="text-xs text-stone-400">근거 자료: {r.sources.join(', ')}</p>}
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <h4 className="mb-1 font-semibold text-stone-800">{title}</h4>
      {children}
    </div>
  )
}

// AI 가 제안한 후속 업무 → 골라서 업무 목록에 등록
function SuggestedTasks({ tasks, report, ctx, onAddTasks }) {
  const [checked, setChecked] = useState(() => tasks.map(() => true))
  const [done, setDone] = useState(false)
  const findUser = (name) =>
    ctx.users.find((u) => name && (u.displayName === name || u.email === name || name.includes(u.displayName || '\u0000')))?.uid || ''

  async function add() {
    const selected = tasks
      .filter((_, i) => checked[i])
      .map((t) => ({
        title: t.title,
        projectId: report.projectId || '',
        assigneeId: findUser(t.assignee),
        status: '할 일',
        priority: t.priority,
        dueDate: t.dueInDays > 0 ? daysFromToday(t.dueInDays) : '',
        memo: `[AI 제안] ${t.reason}`,
        source: 'ai',
        aiReportId: report.id || null,
      }))
    if (!selected.length) return
    const ok = await onAddTasks(selected)
    if (ok) setDone(true)
  }

  return (
    <Section title="제안된 후속 업무">
      <ul className="space-y-1.5">
        {tasks.map((t, i) => (
          <li key={i} className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={checked[i]} disabled={done} onChange={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))} />
            <div>
              <p><Badge tone={STATUS_TONE[t.priority]}>{t.priority}</Badge> <b>{t.title}</b> <span className="text-xs text-stone-500">· 담당 {t.assignee} · {t.dueInDays}일 내</span></p>
              <p className="text-xs text-stone-500">{t.reason}</p>
            </div>
          </li>
        ))}
      </ul>
      {onAddTasks && (
        <button className={`${btnPrimary} mt-3`} disabled={done} onClick={add}>
          <ListPlus className="h-4 w-4" /> {done ? '업무로 등록됨' : '선택한 업무 등록'}
        </button>
      )}
    </Section>
  )
}
