import { useMemo, useState } from 'react'
import { DatabaseZap, Plus, Search } from 'lucide-react'
import ResourceCard from './ResourceCard.jsx'
import ResourceForm from './ResourceForm.jsx'

// "연구 자료" 탭: 검색 + 태그 필터 + 카드 목록
// 저장/삭제는 App.jsx 가 Firestore 에 대신 해 줍니다 (onSave, onDelete)
export default function ResourcesTab({ resources, loading, isAdmin, onSave, onDelete, onImportSamples }) {
  const [query, setQuery] = useState('') // 검색어
  const [activeTag, setActiveTag] = useState('') // 선택된 태그 ('' = 전체)
  // 팝업 상태: null(닫힘) | {} (새로 추가) | 자료 객체 (수정)
  const [editing, setEditing] = useState(null)

  // 전체 태그 목록 (중복 제거)
  const allTags = useMemo(
    () => [...new Set(resources.flatMap((r) => r.tags))].sort(),
    [resources],
  )

  // 검색어와 태그 조건에 맞는 자료만 골라내기
  const filtered = resources.filter((r) => {
    const text = (r.title + r.summary + r.tags.join(' ')).toLowerCase()
    const matchQuery = text.includes(query.trim().toLowerCase())
    const matchTag = !activeTag || r.tags.includes(activeTag)
    return matchQuery && matchTag
  })

  function handleTagClick(tag) {
    setActiveTag((prev) => (prev === tag ? '' : tag)) // 같은 태그를 다시 누르면 해제
  }

  async function handleSave(item) {
    const ok = await onSave(item)
    if (ok) setEditing(null) // 저장 성공했을 때만 팝업 닫기
  }

  function handleDelete(id) {
    if (window.confirm('이 자료를 삭제할까요?')) onDelete(id)
  }

  return (
    <section>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="제목, 요약, 태그로 검색"
            className="w-full rounded-md border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
          />
        </div>
        {isAdmin && (
          <button
            onClick={() => setEditing({})}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f]"
          >
            <Plus className="h-4 w-4" /> 자료 추가
          </button>
        )}
      </div>

      {/* 태그 필터 버튼들 */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTag('')}
          className={`rounded-full border px-3 py-1 text-xs ${
            activeTag === '' ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white' : 'border-stone-300 text-stone-600 hover:bg-stone-100'
          }`}
        >
          전체
        </button>
        {allTags.map((tag) => (
          <button
            key={tag}
            onClick={() => handleTagClick(tag)}
            className={`rounded-full border px-3 py-1 text-xs ${
              activeTag === tag ? 'border-[#1e3a5f] bg-[#1e3a5f] text-white' : 'border-stone-300 text-stone-600 hover:bg-stone-100'
            }`}
          >
            #{tag}
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-stone-500">총 {filtered.length}건</p>

      {loading ? (
        <p className="mt-10 text-center text-stone-500">불러오는 중입니다…</p>
      ) : resources.length === 0 ? (
        <div className="mt-10 text-center text-stone-500">
          <p>아직 등록된 연구 자료가 없습니다.</p>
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
        <p className="mt-10 text-center text-stone-500">조건에 맞는 자료가 없습니다.</p>
      ) : (
        <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <ResourceCard
              key={r.id}
              resource={r}
              isAdmin={isAdmin}
              activeTag={activeTag}
              onTagClick={handleTagClick}
              onEdit={setEditing}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {editing && (
        <ResourceForm
          resource={editing.id ? editing : null}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  )
}
