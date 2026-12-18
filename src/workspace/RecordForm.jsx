import { useState } from 'react'
import { X } from 'lucide-react'
import { ENTITIES, today } from './schema.js'
import { inputClass, btnPrimary } from './ui.jsx'
import { VISIBILITY, canManageAccess } from '../../shared/access.js'

// schema.js 의 설계대로 입력 팝업을 자동으로 그리는 공통 양식
// record: 수정할 문서(없으면 새로 만들기), preset: 새 문서의 기본값(예: projectId)
export default function RecordForm({ col, record, preset, ctx, onSave, onClose }) {
  const entity = ENTITIES[col]
  const { users, projects, profile } = ctx
  const activeUsers = users.filter((u) => ['admin', 'member', 'guest'].includes(u.role))

  const initial = {}
  for (const f of entity.fields) {
    let v = record?.[f.key] ?? preset?.[f.key] ?? (f.default === 'today' ? today() : f.default)
    if (f.type === 'tags') v = (v || []).join(', ')
    if (f.type === 'members') v = v || []
    initial[f.key] = v ?? ''
  }
  initial.visibility = record?.visibility ?? preset?.visibility ?? ''
  initial.sharedWith = record?.sharedWith ?? []
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const accessEditable = !record || canManageAccess(profile, record)
  const linkedProject = projects.find((p) => p.id === form.projectId)

  async function handleSubmit(e) {
    e.preventDefault()
    const missing = entity.fields.find((f) => f.required && !String(form[f.key] ?? '').trim())
    if (missing) return alert(`${missing.label}을(를) 입력해 주세요.`)
    const out = { ...(record || {}) }
    for (const f of entity.fields) {
      let v = form[f.key]
      if (f.type === 'tags') v = String(v).split(',').map((t) => t.trim()).filter(Boolean)
      else if (f.type === 'number') v = v === '' ? null : Number(v)
      else if (typeof v === 'string') v = v.trim()
      out[f.key] = v
    }
    out.visibility = form.visibility || linkedProject?.visibility || 'lab'
    out.sharedWith = form.sharedWith
    setSaving(true)
    const ok = await onSave(out)
    setSaving(false)
    if (ok) onClose()
  }

  function renderField(f) {
    const value = form[f.key]
    switch (f.type) {
      case 'textarea':
        return <textarea rows={f.rows || 3} className={inputClass} value={value} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
      case 'select':
        return (
          <select className={inputClass} value={value} onChange={(e) => set(f.key, e.target.value)}>
            {f.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        )
      case 'number':
        return <input type="number" min={f.min} max={f.max} className={inputClass} value={value ?? ''} onChange={(e) => set(f.key, e.target.value)} />
      case 'date':
        return <input type="date" className={inputClass} value={value} onChange={(e) => set(f.key, e.target.value)} />
      case 'member':
        return (
          <select className={inputClass} value={value} onChange={(e) => set(f.key, e.target.value)}>
            <option value="">미지정</option>
            {activeUsers.map((u) => <option key={u.uid} value={u.uid}>{u.displayName || u.email}</option>)}
          </select>
        )
      case 'members':
        return <MemberPicker users={activeUsers} value={value} onChange={(v) => set(f.key, v)} />
      case 'project':
        return (
          <select className={inputClass} value={value} onChange={(e) => set(f.key, e.target.value)}>
            <option value="">(연구 주제 없음)</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        )
      default:
        return <input className={inputClass} value={value} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <form onSubmit={handleSubmit} className="max-h-[92vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-[#1e3a5f]">{entity.label} {record ? '수정' : '추가'}</h2>
          <button type="button" onClick={onClose} aria-label="닫기"><X className="h-5 w-5 text-stone-500" /></button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {entity.fields.map((f) => (
            <label key={f.key} className={`block text-sm ${['textarea', 'members', 'text'].includes(f.type) && f.key !== 'venue' ? 'sm:col-span-2' : ''}`}>
              <span className="mb-1 block text-stone-700">{f.label}{f.required && <span className="text-red-600"> *</span>}</span>
              {renderField(f)}
            </label>
          ))}
        </div>

        {/* 접근 권한 */}
        <fieldset className="rounded-md border border-stone-200 bg-stone-50 p-3 text-sm" disabled={!accessEditable}>
          <legend className="px-1 font-medium text-stone-700">접근 권한</legend>
          {!accessEditable && <p className="mb-2 text-xs text-stone-500">공개 범위는 작성자·참여자·관리자만 바꿀 수 있습니다.</p>}
          <div className="flex flex-wrap gap-4">
            {Object.entries(VISIBILITY).map(([key, label]) => (
              <label key={key} className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="visibility"
                  checked={(form.visibility || linkedProject?.visibility || 'lab') === key}
                  onChange={() => set('visibility', key)}
                />
                {label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-stone-500">
            ‘참여자 전용’은 작성자, 이 문서에 지정된 사람{col !== 'projects' && ', 연결된 연구 주제의 책임자·참여자'}, 아래 추가 공유 대상, 관리자만 볼 수 있습니다.
            미공개 연구자료는 ‘참여자 전용’으로 저장하세요.
          </p>
          <div className="mt-2">
            <span className="mb-1 block text-xs text-stone-600">추가 공유 대상 (외부 협력자 등)</span>
            <MemberPicker users={activeUsers} value={form.sharedWith} onChange={(v) => set('sharedWith', v)} />
          </div>
        </fieldset>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-stone-600 hover:bg-stone-100">취소</button>
          <button type="submit" disabled={saving} className={btnPrimary}>{saving ? '저장 중…' : '저장'}</button>
        </div>
      </form>
    </div>
  )
}

function MemberPicker({ users, value, onChange }) {
  const toggle = (uid) => onChange(value.includes(uid) ? value.filter((v) => v !== uid) : [...value, uid])
  if (!users.length) return <p className="text-xs text-stone-500">승인된 사용자가 없습니다.</p>
  return (
    <div className="flex flex-wrap gap-1.5">
      {users.map((u) => (
        <button
          type="button"
          key={u.uid}
          onClick={() => toggle(u.uid)}
          aria-pressed={value.includes(u.uid)}
          className={`rounded-full border px-2.5 py-1 text-xs ${value.includes(u.uid) ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white' : 'border-stone-300 bg-white text-stone-600 hover:bg-stone-100'}`}
        >
          {u.displayName || u.email}
          {u.role === 'guest' && ' (외부)'}
        </button>
      ))}
    </div>
  )
}
