import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import ResourcesTab from './components/ResourcesTab.jsx'
import IdeasTab from './components/IdeasTab.jsx'
import { sampleResources, sampleIdeas } from './data/sampleData.js'

// localStorage 에 값을 저장해 두는 도우미 함수입니다.
// 새로고침해도 추가/수정한 내용이 남아 있도록 해 줍니다.
function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue]
}

export default function App() {
  // 현재 보고 있는 탭: 'resources'(연구 자료) | 'ideas'(아이디어·초고)
  const [activeTab, setActiveTab] = useState('resources')
  // 관리자 모드 체험 여부 (켜면 추가/수정/삭제 버튼이 보입니다)
  const [isAdmin, setIsAdmin] = useState(false)

  // 화면에 보여줄 데이터 (처음에는 샘플 데이터로 시작)
  const [resources, setResources] = useLocalStorage('archive.resources', sampleResources)
  const [ideas, setIdeas] = useLocalStorage('archive.ideas', sampleIdeas)

  // 샘플 데이터로 되돌리기
  function resetAll() {
    if (window.confirm('모든 변경 내용을 지우고 처음 샘플 데이터로 되돌릴까요?')) {
      setResources(sampleResources)
      setIdeas(sampleIdeas)
    }
  }

  return (
    <div className="min-h-screen">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        isAdmin={isAdmin}
        onToggleAdmin={() => setIsAdmin((prev) => !prev)}
      />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {activeTab === 'resources' ? (
          <ResourcesTab resources={resources} setResources={setResources} isAdmin={isAdmin} />
        ) : (
          <IdeasTab ideas={ideas} setIdeas={setIdeas} />
        )}
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        <p>샘플 데이터로 동작하는 체험 화면입니다. 입력한 내용은 이 브라우저에만 저장됩니다.</p>
        {isAdmin && (
          <button onClick={resetAll} className="mt-2 text-xs underline hover:text-stone-700">
            샘플 데이터로 초기화
          </button>
        )}
      </footer>
    </div>
  )
}
