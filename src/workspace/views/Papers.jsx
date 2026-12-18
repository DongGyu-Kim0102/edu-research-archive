import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { Card, DueBadge, Empty, PageHeader, ProgressBar, VisibilityBadge, btnGhost, btnPrimary, namesOf, safeUrl } from '../ui.jsx'
import { PAPER_STAGE } from '../schema.js'
import { canDelete, canEdit } from '../../../shared/access.js'

// 논문 작성 현황: 집필 단계별 칸반
export default function Papers({ ctx }) {
  return (
    <div>
      <PageHeader title="논문 현황" description="구상부터 게재까지 논문 집필 단계를 관리합니다.">
        <button className={btnPrimary} onClick={() => ctx.openForm('papers')}><Plus className="h-4 w-4" /> 논문 추가</button>
      </PageHeader>
      <div className="flex gap-3 overflow-x-auto pb-3">
        {PAPER_STAGE.map((stage) => {
          const list = ctx.papers.filter((p) => p.stage === stage)
          return (
            <div key={stage} className="w-64 shrink-0">
              <h3 className="mb-2 text-sm font-semibold text-stone-700">{stage} <span className="text-stone-400">{list.length}</span></h3>
              <PaperList ctx={ctx} papers={list} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PaperList({ ctx, papers }) {
  if (!papers.length) return <Empty>없음</Empty>
  return (
    <div className="space-y-2">
      {papers.map((p) => {
        const idx = PAPER_STAGE.indexOf(p.stage)
        const editable = canEdit(ctx.profile, p)
        return (
          <Card key={p.id} className="!p-3">
            <p className="text-sm font-medium">{p.title}</p>
            <p className="mt-0.5 text-xs text-stone-500">{p.venue || '투고처 미정'} · {namesOf(ctx.users, p.authorIds) || '저자 미정'}</p>
            <div className="mt-2"><ProgressBar value={p.progress} /></div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <VisibilityBadge visibility={p.visibility} />
              {p.targetDate && <DueBadge date={p.targetDate} done={p.stage === '게재'} />}
            </div>
            {p.notes && <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-xs text-stone-600">{p.notes}</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {editable && idx > 0 && <button className={`${btnGhost} px-2 py-0.5 text-xs`} onClick={() => ctx.save('papers', { ...p, stage: PAPER_STAGE[idx - 1] })}>◀ 이전 단계</button>}
              {editable && idx < PAPER_STAGE.length - 1 && <button className={`${btnGhost} px-2 py-0.5 text-xs`} onClick={() => ctx.save('papers', { ...p, stage: PAPER_STAGE[idx + 1] })}>다음 단계 ▶</button>}
              {safeUrl(p.link) && <a className={`${btnGhost} px-2 py-0.5`} href={safeUrl(p.link)} target="_blank" rel="noreferrer noopener" aria-label="원고 열기"><ExternalLink className="h-3.5 w-3.5" /></a>}
              {editable && <button className={`${btnGhost} px-2 py-0.5`} onClick={() => ctx.openForm('papers', p)} aria-label="수정"><Pencil className="h-3.5 w-3.5" /></button>}
              {canDelete(ctx.profile, p) && <button className={`${btnGhost} px-2 py-0.5`} onClick={() => ctx.remove('papers', p.id)} aria-label="삭제"><Trash2 className="h-3.5 w-3.5" /></button>}
            </div>
          </Card>
        )
      })}
    </div>
  )
}
