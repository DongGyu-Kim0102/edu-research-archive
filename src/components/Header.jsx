import { BookOpen, FlaskConical, GraduationCap, Lightbulb, LogIn, LogOut, ShieldCheck } from 'lucide-react'
import { LAB_NAME } from '../config.js'
import { ROLES } from '../../shared/access.js'

// 상단 헤더: 사이트 제목 + 메뉴 탭 + 로그인/관리자 배지
export default function Header({ activeTab, onChangeTab, user, profile, isAdmin, authReady, onLogin, onLogout }) {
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
            {LAB_NAME}
          </h1>
        </div>

        <nav className="mt-4 flex flex-wrap items-center gap-2">
          <button className={tabClass('resources')} onClick={() => onChangeTab('resources')}>
            <BookOpen className="h-4 w-4" /> 연구 자료
          </button>
          <button className={tabClass('ideas')} onClick={() => onChangeTab('ideas')}>
            <Lightbulb className="h-4 w-4" /> 아이디어·초고
          </button>
          <button className={tabClass('ws')} onClick={() => onChangeTab('ws')}>
            <FlaskConical className="h-4 w-4" /> 연구실 워크스페이스
          </button>

          {/* 오른쪽 끝: 로그인 상태에 따라 다른 모습 */}
          <div className="ml-auto flex items-center gap-2">
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                <ShieldCheck className="h-3.5 w-3.5" /> 관리자
              </span>
            )}
            {user && (
              <span className="hidden text-xs text-stone-500 sm:inline">
                {user.email}
                {!isAdmin && profile?.role && ` (${ROLES[profile.role]})`}
              </span>
            )}
            {authReady &&
              (user ? (
                <button
                  onClick={onLogout}
                  className="flex items-center gap-1.5 rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-100"
                >
                  <LogOut className="h-4 w-4" /> 로그아웃
                </button>
              ) : (
                <button
                  onClick={onLogin}
                  className="flex items-center gap-1.5 rounded-md border border-[#1e3a5f] px-3 py-2 text-sm font-medium text-[#1e3a5f] hover:bg-blue-50"
                >
                  <LogIn className="h-4 w-4" /> Google 로그인
                </button>
              ))}
          </div>
        </nav>
      </div>
    </header>
  )
}
