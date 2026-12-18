import { useCallback, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { ADMIN_EMAIL, USE_EMULATORS, auth, db, googleProvider } from './firebase.js'
import PracticeLogin from './components/PracticeLogin.jsx'
import Header from './components/Header.jsx'
import ResourcesTab from './components/ResourcesTab.jsx'
import IdeasTab from './components/IdeasTab.jsx'
import Toast from './components/Toast.jsx'
import Workspace from './workspace/Workspace.jsx'
import { useProfile } from './workspace/useProfile.js'
import { sampleResources, sampleIdeas } from './data/sampleData.js'
import { LAB_NAME } from './config.js'
import { withEulReul } from './workspace/ui.jsx'

// Firestore 컬렉션(폴더) 이름
const RESOURCES = 'research_items'
const IDEAS = 'ideas'

// 최신 글이 위로 오도록 정렬
const sortNewest = (list) => [...list].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))

// 주소창의 # 뒤를 화면 경로로 씁니다. 예) #/ws/projects/abc → ['ws','projects','abc']
function readHash() {
  return window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}
function useHashRoute() {
  const [route, setRoute] = useState(readHash)
  useEffect(() => {
    const onChange = () => setRoute(readHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const navigate = useCallback((path) => {
    window.location.hash = `/${path}`
    window.scrollTo(0, 0)
  }, [])
  return [route, navigate]
}

// 에러 코드를 쉬운 한국어 문장으로 바꿔 줍니다.
function friendlyError(error) {
  const code = error?.code ?? ''
  if (code.includes('permission-denied')) return '권한이 없습니다. 관리자 계정으로 로그인했는지 확인해 주세요.'
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return '로그인 창이 닫혔습니다. 다시 시도해 주세요.'
  if (code.includes('popup-blocked')) return '브라우저가 로그인 창을 막았습니다. 팝업 허용 후 다시 시도해 주세요.'
  if (code.includes('unauthorized-domain')) return '이 주소가 Firebase 승인된 도메인에 없습니다. 콘솔에서 도메인을 추가해 주세요.'
  if (code.includes('unavailable') || code.includes('network')) return '인터넷 연결을 확인한 뒤 다시 시도해 주세요.'
  return '문제가 생겼습니다. 잠시 후 다시 시도해 주세요.'
}

export default function App() {
  // 현재 화면: 'resources'(연구 자료) | 'ideas'(아이디어·초고) | 'ws'(연구실 워크스페이스)
  const [route, navigate] = useHashRoute()
  const activeTab = ['resources', 'ideas', 'ws'].includes(route[0]) ? route[0] : 'resources'

  // ── 로그인 상태 (user) 와 관리자 여부 (isAdmin) 는 분리해서 관리합니다 ──
  const [user, setUser] = useState(null) // 로그인한 사람 (없으면 null)
  const [authReady, setAuthReady] = useState(false) // 로그인 확인이 끝났는지
  const { profile } = useProfile(authReady ? user : null) // 연구실 역할 (users 컬렉션)
  const isAdmin = (user?.email === ADMIN_EMAIL && user?.emailVerified) || profile?.role === 'admin'

  const [resources, setResources] = useState([])
  const [ideas, setIdeas] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const closeToast = useCallback(() => setToast(null), [])
  const notify = useCallback((message, type = 'success') => setToast({ message, type }), [])

  // 1) 로그인 상태가 바뀔 때마다 user 를 갱신
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthReady(true)
    })
    return unsubscribe
  }, [])

  // 2) 연구 자료: 누구나 열람 (실시간으로 최신 상태 반영)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, RESOURCES),
      (snap) => {
        setResources(sortNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
        setLoading(false)
      },
      (error) => {
        setLoading(false)
        notify(friendlyError(error), 'error')
      },
    )
    return unsubscribe
  }, [])

  // 3) 아이디어: 방문자는 "공개" 글만, 관리자는 전부 열람
  useEffect(() => {
    if (!authReady) return
    const source = isAdmin
      ? collection(db, IDEAS)
      : query(collection(db, IDEAS), where('isPublic', '==', true))
    const unsubscribe = onSnapshot(
      source,
      (snap) => setIdeas(sortNewest(snap.docs.map((d) => ({ id: d.id, ...d.data() })))),
      (error) => notify(friendlyError(error), 'error'),
    )
    return unsubscribe
  }, [authReady, isAdmin])

  // ── 로그인 / 로그아웃 ──
  const [practiceOpen, setPracticeOpen] = useState(false)
  async function handleLogin() {
    if (USE_EMULATORS) return setPracticeOpen(true) // 연습 모드: 역할별 연습 계정 선택
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (error) {
      notify(friendlyError(error), 'error')
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth)
      notify('로그아웃했습니다.')
      if (activeTab === 'ws') navigate('resources')
    } catch (error) {
      notify(friendlyError(error), 'error')
    }
  }

  // ── 저장(추가·수정) / 삭제: 공통 처리 ──
  // 저장할 때 id 는 문서 이름으로만 쓰고 내용에서는 뺍니다.
  async function saveItem(collectionName, item, label) {
    try {
      const { id, ...data } = item
      await setDoc(doc(db, collectionName, id), data)
      notify(`${withEulReul(label)} 저장했습니다.`)
      return true
    } catch (error) {
      notify(friendlyError(error), 'error')
      return false
    }
  }

  async function deleteItem(collectionName, id, label) {
    try {
      await deleteDoc(doc(db, collectionName, id))
      notify(`${withEulReul(label)} 삭제했습니다.`)
    } catch (error) {
      notify(friendlyError(error), 'error')
    }
  }

  // ── 샘플 데이터 한 번에 가져오기 (관리자 전용) ──
  async function importSamples() {
    try {
      const batch = writeBatch(db)
      const now = Date.now()
      // 이미 있는 글과 겹치지 않게, 비어 있는 컬렉션에만 넣습니다.
      const [resSnap, ideaSnap] = await Promise.all([
        getDocs(collection(db, RESOURCES)),
        getDocs(collection(db, IDEAS)),
      ])
      if (resSnap.empty) {
        sampleResources.forEach(({ id, ...data }, i) => {
          batch.set(doc(db, RESOURCES, id), { ...data, createdAt: now - i })
        })
      }
      if (ideaSnap.empty) {
        sampleIdeas.forEach(({ id, ...data }, i) => {
          batch.set(doc(db, IDEAS, id), { ...data, isPublic: true, createdAt: now - i })
        })
      }
      await batch.commit()
      notify('샘플 데이터를 가져왔습니다.')
    } catch (error) {
      notify(friendlyError(error), 'error')
    }
  }

  return (
    <div className="min-h-screen">
      <Header
        activeTab={activeTab}
        onChangeTab={(tab) => navigate(tab === 'ws' ? 'ws/dashboard' : tab)}
        user={user}
        profile={profile}
        isAdmin={isAdmin}
        authReady={authReady}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      <main className={`mx-auto px-4 py-8 ${activeTab === 'ws' ? 'max-w-7xl' : 'max-w-6xl'}`}>
        {activeTab === 'ws' ? (
          !authReady ? (
            <p className="py-20 text-center text-stone-500">로그인 상태를 확인하는 중입니다…</p>
          ) : !user ? (
            <div className="mx-auto max-w-md rounded-lg border border-stone-200 bg-white p-8 text-center shadow-sm">
              <p className="font-serif text-lg font-bold text-[#1e3a5f]">연구실 구성원 전용 공간입니다</p>
              <p className="mt-2 text-sm text-stone-600">Google 계정으로 로그인하면 관리자 승인 후 이용할 수 있습니다.</p>
              <button onClick={handleLogin} className="mt-4 rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white">Google 로그인</button>
            </div>
          ) : !profile ? (
            <p className="py-20 text-center text-stone-500">권한을 확인하는 중입니다…</p>
          ) : (
            <Workspace profile={profile} route={route.slice(1)} navigate={navigate} notify={notify} friendlyError={friendlyError} />
          )
        ) : activeTab === 'resources' ? (
          <ResourcesTab
            resources={resources}
            loading={loading}
            isAdmin={isAdmin}
            onSave={(item) => saveItem(RESOURCES, item, '연구 자료')}
            onDelete={(id) => deleteItem(RESOURCES, id, '연구 자료')}
            onImportSamples={importSamples}
          />
        ) : (
          <IdeasTab
            ideas={ideas}
            resources={resources}
            notify={notify}
            loading={loading}
            isAdmin={isAdmin}
            onSave={(item) => saveItem(IDEAS, item, '글')}
            onDelete={(id) => deleteItem(IDEAS, id, '글')}
            onImportSamples={importSamples}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        <p>{LAB_NAME} · 공개 글 작성·수정은 관리자만, 워크스페이스는 승인된 연구실 구성원만 이용할 수 있습니다.</p>
      </footer>

      {practiceOpen && <PracticeLogin onClose={() => setPracticeOpen(false)} onError={(e) => notify(friendlyError(e), 'error')} />}
      {USE_EMULATORS && (
        <p className="fixed bottom-2 right-2 z-20 rounded bg-amber-500 px-2 py-1 text-xs font-semibold text-white">연습 모드 (가짜 데이터)</p>
      )}
      <Toast toast={toast} onClose={closeToast} />
    </div>
  )
}
