import { useState } from 'react'
import { X } from 'lucide-react'
import { ideaCategories, statusLabels } from '../data/sampleData.js'

// 아이디어·초고 작성/수정 팝업 창
export default function IdeaForm({ idea, onSave, onClose }) {
  const [form, setForm] = useState({
    title: idea?.title ?? '',
    content: idea?.content ?? '',
    category: idea?.category ?? ideaCategories[0],
    status: idea?.status ?? 'idea',
    isPublic: idea?.isPublic ?? false, // 공개 여부 (기본: 비공개)
  })

  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.title.trim()) return alert('제목을 입력해 주세요.')
    onSave({
      ...(idea ?? {}), // 태그·AI 출처 등 이 양식에 없는 값은 그대로 유지
      id: idea?.id ?? 'i' + Date.now(),
      createdAt: idea?.createdAt ?? Date.now(), // 정렬용
      ...form,
      title: form.title.trim(),
      updatedAt: new Date().toISOString().slice(0, 10), // 오늘 날짜 (YYYY-MM-DD)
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
          <h2 className="font-serif text-lg font-bold text-[#1e3a5f]">{idea ? '글 수정' : '새 글 쓰기'}</h2>
          <button type="button" onClick={onClose} aria-label="닫기">
            <X className="h-5 w-5 text-stone-500" />
          </button>
        </div>

        <label className="block text-sm">
          제목
          <input className={inputClass} value={form.title} onChange={change('title')} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            분류
            <select className={inputClass} value={form.category} onChange={change('category')}>
              {ideaCategories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            상태
            <select className={inputClass} value={form.status} onChange={change('status')}>
              {Object.entries(statusLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm">
          내용 (초고·메모)
          <textarea rows={7} className={inputClass} value={form.content} onChange={change('content')} />
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isPublic}
            onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
          />
          방문자에게 공개하기 (체크하지 않으면 관리자만 볼 수 있어요)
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
