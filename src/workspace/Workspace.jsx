import { useEffect, useMemo, useState } from 'react'
import { BookMarked, Bot, CalendarDays, ClipboardList, FileText, FolderKanban, LayoutDashboard, Settings, Clock } from 'lucide-react'
import { useWorkspaceData } from './useWorkspaceData.js'
import { callAI, deleteRecord, saveRecord, setDataCache } from './api.js'
import { ENTITIES } from './schema.js'
import RecordForm from './RecordForm.jsx'
import { withEulReul } from './ui.jsx'
import Dashboard from './views/Dashboard.jsx'
import Projects from './views/Projects.jsx'
import Tasks from './views/Tasks.jsx'
import Meetings from './views/Meetings.jsx'
import Materials from './views/Materials.jsx'
import Papers from './views/Papers.jsx'
import AIAssistant from './views/AIAssistant.jsx'
import Admin from './views/Admin.jsx'
import { ROLES, isActive, isAdmin } from '../../shared/access.js'

// 워크스페이스 메뉴 — 새 화면을 추가하면 여기에 한 줄 추가합니다.
const SECTIONS = [
  { key: 'dashboard', label: '대시보드', icon: LayoutDashboard, view: Dashboard },
  { key: 'projects', label: '연구 주제', icon: FolderKanban, view: Projects },
  { key: 'tasks', label: '업무', icon: ClipboardList, view: Tasks },
  { key: 'meetings', label: '미팅 기록', icon: CalendarDays, view: Meetings },
  { key: 'materials', label: '연구 자료', icon: BookMarked, view: Materials },
  { key: 'papers', label: '논문 현황', icon: FileText, view: Papers },
  { key: 'ai', label: 'AI 연구 비서', icon: Bot, view: AIAssistant },
  { key: 'admin', label: '관리', icon: Settings, view: Admin, adminOnly: true },
]

export default function Workspace({ profile, route, navigate, notify, friendlyError }) {
  const { data, loading } = useWorkspaceData(profile, (e) => notify(friendlyError(e), 'error'))
  const [form, setForm] = useState(null) // { col, record, preset }
  useEffect(() => setDataCache(data), [data])

  const ctx = useMemo(() => {
    const save = async (col, record) => {
      try {
        await saveRecord(col, record, { profile, projects: data.projects })
        notify(`${withEulReul(ENTITIES[col]?.label ?? '항목')} 저장했습니다.`)
        return true
      } catch (e) {
        notify(friendlyError(e), 'error')
        return false
      }
    }
    return {
      ...data,
      profile,
      navigate,
      notify,
      save,
      remove: async (col, id) => {
        if (!window.confirm('삭제하면 되돌릴 수 없습니다. 삭제할까요?')) return
        try {
          await deleteRecord(col, id)
          notify('삭제했습니다.')
        } catch (e) {
          notify(friendlyError(e), 'error')
        }
      },
      addTasks: async (tasks) => {
        try {
          for (const t of tasks) await saveRecord('tasks', t, { profile, projects: data.projects })
          notify(`업무 ${tasks.length}건을 등록했습니다.`)
          return true
        } catch (e) {
          notify(friendlyError(e), 'error')
          return false
        }
      },
      openForm: (col, record = null, preset = null) => setForm({ col, record, preset }),
      runAI: async (payload) => {
        try {
          return await callAI(payload)
        } catch (e) {
          notify(e.message, 'error')
          return null
        }
      },
    }
  }, [data, profile, navigate, notify, friendlyError])

  if (!isActive(profile)) return <PendingNotice profile={profile} />

  const sections = SECTIONS.filter((s) => !s.adminOnly || isAdmin(profile))
  const current = sections.find((s) => s.key === route[0]) || sections[0]
  const View = current.view

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <nav className="flex gap-1 overflow-x-auto lg:w-48 lg:shrink-0 lg:flex-col" aria-label="워크스페이스 메뉴">
        {sections.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => navigate(`ws/${key}`)}
            aria-current={current.key === key ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-left text-sm ${current.key === key ? 'bg-[#1e3a5f] text-white' : 'text-stone-700 hover:bg-stone-200/70'}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        <p className="mt-4 hidden px-3 text-xs text-stone-500 lg:block">
          {profile.displayName}<br />{ROLES[profile.role]}
        </p>
      </nav>

      <div className="min-w-0 flex-1">
        {loading ? <p className="py-20 text-center text-stone-500">불러오는 중입니다…</p> : <View ctx={ctx} param={route[1]} />}
      </div>

      {form && (
        <RecordForm
          col={form.col}
          record={form.record}
          preset={form.preset}
          ctx={ctx}
          onSave={(rec) => ctx.save(form.col, rec)}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  )
}

function PendingNotice({ profile }) {
  const disabled = profile?.role === 'disabled'
  return (
    <div className="mx-auto max-w-lg rounded-lg border border-stone-200 bg-white p-8 text-center shadow-sm">
      <Clock className="mx-auto h-10 w-10 text-amber-600" />
      <h2 className="mt-3 font-serif text-xl font-bold text-[#1e3a5f]">{disabled ? '사용이 중지된 계정입니다' : '관리자 승인을 기다리고 있습니다'}</h2>
      <p className="mt-2 text-sm text-stone-600">
        {disabled
          ? '연구실 관리자에게 문의해 주세요.'
          : '연구실 워크스페이스에는 미공개 연구자료가 있어, 관리자가 역할(연구원/외부 협력자)을 지정한 뒤 이용할 수 있습니다. 승인되면 이 화면이 자동으로 바뀝니다.'}
      </p>
      <p className="mt-4 text-xs text-stone-400">{profile?.email}</p>
    </div>
  )
}
