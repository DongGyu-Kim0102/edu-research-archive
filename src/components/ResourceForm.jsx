import { useState } from 'react'
import { X } from 'lucide-react'
import { resourceTypes } from '../data/sampleData.js'

// 연구 자료 추가/수정 팝업 창
// resource 가 있으면 "수정", 없으면 "새로 추가"
export default function ResourceForm({ resource, onSave, onClose }) {
  const [form, setForm] = useState({
    title: resource?.title ?? '',
    summary: resource?.summary ?? '',
    tagsText: resource?.tags.join(', ') ?? '',
    type: resource?.type ?? resourceTypes[0],
    year: resource?.year ?? new Date().getFullYear(),
    link: resource?.link ?? '',
    linkLabel: resource?.linkLabel ?? '',
  })

  // 입력칸 값이 바뀔 때마다 form 을 갱신
  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.title.trim()) return alert('제목을 입력해 주세요.')
    onSave({
      id: resource?.id ?? 'r' + Date.now(),
      createdAt: resource?.createdAt ?? Date.now(), // 정렬용 (새 글일 때만 현재 시각)
      title: form.title.trim(),
      summary: form.summary.trim(),
      // "교육공학, AI" 처럼 쉼표로 쓴 글자를 태그 목록으로 변환
      tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      type: form.type,
      year: Number(form.year) || new Date().getFullYear(),
      link: form.link.trim(),
      linkLabel: form.linkLabel.trim(),
    })
  }

  const inputClass =
    'w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]'

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-[#1e3a5f]">
            {resource ? '연구 자료 수정' : '연구 자료 추가'}
          </h2>
          <button type="button" onClick={onClose} aria-label="닫기">
            <X className="h-5 w-5 text-stone-500" />
          </button>
        </div>

        <label className="block text-sm">
          제목
          <input className={inputClass} value={form.title} onChange={change('title')} />
        </label>
        <label className="block text-sm">
          요약
          <textarea rows={3} className={inputClass} value={form.summary} onChange={change('summary')} />
        </label>
        <label className="block text-sm">
          태그 (쉼표로 구분)
          <input
            className={inputClass}
            placeholder="교육공학, AI 리터러시"
            value={form.tagsText}
            onChange={change('tagsText')}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            유형
            <select className={inputClass} value={form.type} onChange={change('type')}>
              {resourceTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            연도
            <input type="number" className={inputClass} value={form.year} onChange={change('year')} />
          </label>
        </div>
        <label className="block text-sm">
          외부 링크 (Google Drive, 학술지 URL 등)
          <input
            className={inputClass}
            placeholder="https://..."
            value={form.link}
            onChange={change('link')}
          />
        </label>
        <label className="block text-sm">
          링크 버튼 이름 (선택)
          <input
            className={inputClass}
            placeholder="예: Google Drive 열기"
            value={form.linkLabel}
            onChange={change('linkLabel')}
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-stone-600 hover:bg-stone-100">
            취소
          </button>
          <button type="submit" className="rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f]">
            저장
          </button>
        </div>
      </form>
    </div>
  )
}
