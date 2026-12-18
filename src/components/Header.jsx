import { BookOpen, GraduationCap, Lightbulb, ShieldCheck } from 'lucide-react'

// 상단 헤더: 사이트 제목 + 메뉴 탭 + 관리자 모드 토글 버튼
export default function Header({ activeTab, onChangeTab, isAdmin, onToggleAdmin }) {
  // 탭 버튼 한 개의 모양을 정하는 함수
  const tabClass = (name) =>
    `flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition ${
      activeTab === name
        ? 'bg-[#1e3a5f] text-white shadow-sm'
        : 'text-stone-600 hover:bg-stone-200/70'
    }`

  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur sticky top-0 z-10">
      <div className="mx-auto max-w-6xl px-4 py-4">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-8 w-8 text-[#1e3a5f]" />
          <h1 className="font-serif text-xl font-bold text-[#1e3a5f] sm:text-2xl">
            교육학 연구 아카이브 &amp; 아이디어 랩
          </h1>
        </div>

        <nav className="mt-4 flex flex-wrap items-center gap-2">
          <button className={tabClass('resources')} onClick={() => onChangeTab('resources')}>
            <BookOpen className="h-4 w-4" /> 연구 자료
          </button>
          <button className={tabClass('ideas')} onClick={() => onChangeTab('ideas')}>
            <Lightbulb className="h-4 w-4" /> 아이디어·초고
          </button>

          {/* 관리자 모드 체험 토글 버튼 (오른쪽 끝) */}
          <button
            onClick={onToggleAdmin}
            aria-pressed={isAdmin}
            className={`ml-auto flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm font-medium transition ${
              isAdmin
                ? 'border-amber-500 bg-amber-100 text-amber-900'
                : 'border-stone-300 text-stone-600 hover:bg-stone-100'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            관리자 모드 체험 {isAdmin ? 'ON' : 'OFF'}
          </button>
        </nav>
      </div>
    </header>
  )
}
