import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import IdeaForm from './IdeaForm.jsx'
import { statusLabels } from '../data/sampleData.js'

// 상태별 배지 색상
const statusStyle = {
  idea: 'bg-yellow-100 text-yellow-800',
  writing: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
}

// "아이디어·초고" 탭: 작성, 열람, 상태 변경, 수정, 삭제
export default function IdeasTab({ ideas, setIdeas }) {
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'idea' | 'writing' | 'done'
  const [editing, setEditing] = useState(null) // null | {} (새 글) | 글 객체 (수정)

  const filtered = ideas.filter((i) => statusFilter === 'all' || i.status === statusFilter)

  function handleSave(item) {
    const exists = ideas.some((i) => i.id === item.id)
    setIdeas(exists ? ideas.map((i) => (i.id === item.id ? item : i)) : [item, ...ideas])
    setEditing(null)
  }

  // 목록에서 바로 상태만 바꾸기
  function changeStatus(id, status) {
    const today = new Date().toISOString().slice(0, 10)
    setIdeas(ideas.map((i) => (i.id === id ? { ...i, status, updatedAt: today } : i)))
  }

  function handleDelete(id) {
    if (window.confirm('이 글을 삭제할까요?')) setIdeas(ideas.filter((i) => i.id !== id))
  }

  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        {/* 상태별 보기 */}
        {[['all', '전체'], ...Object.entries(statusLabels)].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setStatusFilter(key)}
            className={`rounded-full border px-3 py-1 text-xs ${
              statusFilter === key
                ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white'
                : 'border-stone-300 text-stone-600 hover:bg-stone-100'
            }`}
          >
            {label}
            {key !== 'all' && ` (${ideas.filter((i) => i.status === key).length})`}
          </button>
        ))}

        <button
          onClick={() => setEditing({})}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f]"
        >
          <Plus className="h-4 w-4" /> 새 글 쓰기
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-stone-500">해당하는 글이 없습니다.</p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {filtered.map((idea) => (
            <article key={idea.id} className="flex flex-col rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-stone-700">{idea.category}</span>
                <span>수정 {idea.updatedAt}</span>
              </div>
              <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#1e3a5f]">{idea.title}</h3>
              <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-stone-600">{idea.content}</p>

              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                {/* 상태 변경: 선택하면 바로 반영됩니다 */}
                <select
                  value={idea.status}
                  onChange={(e) => changeStatus(idea.id, e.target.value)}
                  className={`rounded-full border-0 px-3 py-1 text-xs font-medium ${statusStyle[idea.status]}`}
                  aria-label="상태 변경"
                >
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1">
                  <button onClick={() => setEditing(idea)} className="rounded p-1.5 text-stone-500 hover:bg-stone-100" aria-label="수정">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(idea.id)} className="rounded p-1.5 text-red-500 hover:bg-red-50" aria-label="삭제">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <IdeaForm idea={editing.id ? editing : null} onSave={handleSave} onClose={() => setEditing(null)} />
      )}
    </section>
  )
}
