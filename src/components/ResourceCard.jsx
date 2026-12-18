import { ExternalLink, Pencil, Trash2 } from 'lucide-react'

// 연구 자료 한 건을 보여주는 카드
export default function ResourceCard({ resource, isAdmin, activeTag, onTagClick, onEdit, onDelete }) {
  return (
    <article className="flex flex-col rounded-lg border border-stone-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="mb-2 flex items-center justify-between text-xs text-stone-500">
        <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-stone-700">
          {resource.type}
        </span>
        <span>{resource.year}</span>
      </div>

      <h3 className="font-serif text-lg font-semibold leading-snug text-[#1e3a5f]">
        {resource.title}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600">{resource.summary}</p>

      {/* 태그: 누르면 그 태그로 필터링됩니다 */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {resource.tags.map((tag) => (
          <button
            key={tag}
            onClick={() => onTagClick(tag)}
            className={`rounded-full px-2.5 py-0.5 text-xs transition ${
              activeTag === tag
                ? 'bg-[#1e3a5f] text-white'
                : 'bg-blue-50 text-[#1e3a5f] hover:bg-blue-100'
            }`}
          >
            #{tag}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
        {resource.link ? (
          <a
            href={resource.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1e3a5f] hover:underline"
          >
            <ExternalLink className="h-4 w-4" />
            {resource.linkLabel || '링크 열기'}
          </a>
        ) : (
          <span className="text-sm text-stone-400">링크 없음</span>
        )}

        {/* 관리자 모드일 때만 수정/삭제 버튼 표시 */}
        {isAdmin && (
          <div className="flex gap-1">
            <button
              onClick={() => onEdit(resource)}
              className="rounded p-1.5 text-stone-500 hover:bg-stone-100"
              aria-label="수정"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(resource.id)}
              className="rounded p-1.5 text-red-500 hover:bg-red-50"
              aria-label="삭제"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
