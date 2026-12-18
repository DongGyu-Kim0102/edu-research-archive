import { useMemo, useState } from 'react'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Card, Empty, PageHeader, VisibilityBadge, btnGhost, btnPrimary, inputClass, nameOf, safeUrl } from '../ui.jsx'
import { MATERIAL_TYPE } from '../schema.js'
import { canDelete, canEdit } from '../../../shared/access.js'

// 연구 자료 화면 (미공개 자료 포함 — 볼 수 있는 자료만 표시됩니다)
export default function Materials({ ctx }) {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [projectId, setProjectId] = useState('')
  const list = ctx.materials.filter(
    (m) =>
      (!type || m.type === type) &&
      (!projectId || m.projectId === projectId) &&
      `${m.title} ${m.summary} ${m.content} ${(m.keywords || []).join(' ')}`.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <div>
      <PageHeader title="연구 자료" description="문헌, 사례, 현장 조사, 도면, 데이터 등을 축적합니다. ‘참여자 전용’ 자료는 지정된 사람만 볼 수 있습니다.">
        <button className={btnPrimary} onClick={() => ctx.openForm('materials', null, { projectId })}><Plus className="h-4 w-4" /> 자료 추가</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className={`${inputClass} max-w-xs`} placeholder="제목·내용·키워드 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${inputClass} w-auto`} value={type} onChange={(e) => setType(e.target.value)} aria-label="유형 필터">
          <option value="">모든 유형</option>
          {MATERIAL_TYPE.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className={`${inputClass} w-auto`} value={projectId} onChange={(e) => setProjectId(e.target.value)} aria-label="연구 주제 필터">
          <option value="">모든 연구 주제</option>
          {ctx.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>
      <MaterialList ctx={ctx} materials={list} />
    </div>
  )
}

export function MaterialList({ ctx, materials }) {
  const [openId, setOpenId] = useState(null)
  const projectTitle = useMemo(() => Object.fromEntries(ctx.projects.map((p) => [p.id, p.title])), [ctx.projects])
  if (!materials.length) return <Empty>등록된 자료가 없습니다.</Empty>
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {materials.map((m) => (
        <Card key={m.id}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap gap-1.5"><Badge tone="blue">{m.type}</Badge><VisibilityBadge visibility={m.visibility} /></div>
              <p className="font-medium">{m.title}</p>
              <p className="text-xs text-stone-500">{projectTitle[m.projectId] || '연구 주제 없음'} · {nameOf(ctx.users, m.createdBy)}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              {canEdit(ctx.profile, m) && <button className={`${btnGhost} px-2`} onClick={() => ctx.openForm('materials', m)} aria-label="수정"><Pencil className="h-4 w-4" /></button>}
              {canDelete(ctx.profile, m) && <button className={`${btnGhost} px-2`} onClick={() => ctx.remove('materials', m.id)} aria-label="삭제"><Trash2 className="h-4 w-4" /></button>}
            </div>
          </div>
          {m.summary && <p className="mt-2 text-sm text-stone-700">{m.summary}</p>}
          {(m.keywords || []).length > 0 && <p className="mt-2 text-xs text-stone-500">{m.keywords.map((k) => `#${k}`).join(' ')}</p>}
          <div className="mt-2 flex gap-3 text-xs">
            {m.content && <button className="text-[#1e3a5f] hover:underline" onClick={() => setOpenId(openId === m.id ? null : m.id)}>{openId === m.id ? '본문 접기' : '본문·메모 보기'}</button>}
            {safeUrl(m.link) && <a className="inline-flex items-center gap-1 text-[#1e3a5f] hover:underline" href={safeUrl(m.link)} target="_blank" rel="noreferrer noopener"><ExternalLink className="h-3 w-3" /> 파일 열기</a>}
          </div>
          {openId === m.id && <p className="mt-2 whitespace-pre-wrap rounded bg-stone-50 p-3 text-sm">{m.content}</p>}
        </Card>
      ))}
    </div>
  )
}
