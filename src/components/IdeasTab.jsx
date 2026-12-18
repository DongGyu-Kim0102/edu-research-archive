import { useState } from 'react'
import { DatabaseZap, Eye, EyeOff, Plus, Pencil, Trash2 } from 'lucide-react'
import IdeaForm from './IdeaForm.jsx'
import AIDraftPanel from './AIDraftPanel.jsx'
import { statusLabels } from '../data/sampleData.js'

// 상태별 배지 색상
const statusStyle = {
  idea: 'bg-yellow-100 text-yellow-800',
  writing: 'bg-blue-100 text-blue-800',
  done: 'bg-green-100 text-green-800',
}

// "아이디어·초고" 탭
// - 방문자: 공개된 글만 열람
// - 관리자: 작성, 수정, 삭제, 상태 변경, 공개/비공개 설정
export default function IdeasTab({ ideas, resources = [], loading, isAdmin, onSave, onDelete, onImportSamples, notify }) {
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'idea' | 'writing' | 'done'
  const [editing, setEditing] = useState(null) // null | {} (새 글) | 글 객체 (수정)

  const filtered = ideas.filter((i) => statusFilter === 'all' || i.status === statusFilter)

  async function handleSave(item) {
    const ok = await onSave(item)
    if (ok) setEditing(null)
  }

  // 목록에서 바로 상태만 바꾸기 (관리자 전용)
  function changeStatus(idea, status) {
    const today = new Date().toISOString().slice(0, 10)
    onSave({ ...idea, status, updatedAt: today })
  }

  function handleDelete(id) {
    if (window.confirm('이 글을 삭제할까요?')) onDelete(id)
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

        {isAdmin && (
          <button
            onClick={() => setEditing({})}
            className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f]"
          >
            <Plus className="h-4 w-4" /> 새 글 쓰기
          </button>
        )}
      </div>

      {/* 관리자에게만 보이는 AI 초고 생성 영역 */}
      {isAdmin && <AIDraftPanel resources={resources} onSave={onSave} notify={notify} />}

      {loading ? (
        <p className="mt-10 text-center text-stone-500">불러오는 중입니다…</p>
      ) : ideas.length === 0 ? (
        <div className="mt-10 text-center text-stone-500">
          <p>아직 공개된 글이 없습니다.</p>
          {isAdmin && (
            <button
              onClick={onImportSamples}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#1e3a5f] px-4 py-2 text-sm font-medium text-[#1e3a5f] hover:bg-blue-50"
            >
              <DatabaseZap className="h-4 w-4" /> 샘플 데이터 한 번에 가져오기
            </button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-10 text-center text-stone-500">해당하는 글이 없습니다.</p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {filtered.map((idea) => (
            <article key={idea.id} className="flex flex-col rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span className="flex items-center gap-2">
                  <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-stone-700">{idea.category}</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1">
                      {idea.isPublic ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {idea.isPublic ? '공개' : '비공개'}
                    </span>
                  )}
                </span>
                <span>수정 {idea.updatedAt}</span>
              </div>
              <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-[#1e3a5f]">{idea.title}</h3>
              <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-stone-600">{idea.content}</p>
              {idea.tags?.length > 0 && (
                <p className="mt-3 text-xs text-stone-500">
                  {idea.tags.map((t) => `#${t}`).join(' ')}
                  {isAdmin && idea.source === 'gemini' && <span className="ml-2 rounded bg-violet-100 px-1.5 py-0.5 text-violet-800">AI 초고</span>}
                </p>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                {isAdmin ? (
                  <>
                    {/* 상태 변경: 선택하면 바로 저장됩니다 */}
                    <select
                      value={idea.status}
                      onChange={(e) => changeStatus(idea, e.target.value)}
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
                  </>
                ) : (
                  // 방문자에게는 상태를 글자 배지로만 보여줍니다
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[idea.status]}`}>
                    {statusLabels[idea.status]}
                  </span>
                )}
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
