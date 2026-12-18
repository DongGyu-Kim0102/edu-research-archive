import { Card, DueBadge, Empty, PageHeader, ProgressBar, Stat, nameOf } from '../ui.jsx'
import { PAPER_STAGE, daysLeft } from '../schema.js'

// 대시보드: 연구실 전체 현황을 한눈에
export default function Dashboard({ ctx }) {
  const { profile, projects, tasks, meetings, papers, users, navigate } = ctx
  const openTasks = tasks.filter((t) => t.status !== '완료')
  const myTasks = openTasks.filter((t) => t.assigneeId === profile.uid).sort(byDue)
  const dueSoon = openTasks.filter((t) => t.dueDate && daysLeft(t.dueDate) <= 7)
  const overdue = openTasks.filter((t) => t.dueDate && daysLeft(t.dueDate) < 0)
  const activeProjects = projects.filter((p) => !['완료', '보류'].includes(p.status))
  const activePapers = papers.filter((p) => p.stage !== '게재')
  const projectTitle = (id) => projects.find((p) => p.id === id)?.title

  // 연구원별 미완료 업무 수
  const workload = users
    .filter((u) => ['admin', 'member', 'guest'].includes(u.role))
    .map((u) => {
      const mine = openTasks.filter((t) => t.assigneeId === u.uid)
      return { u, open: mine.length, late: mine.filter((t) => t.dueDate && daysLeft(t.dueDate) < 0).length }
    })
    .sort((a, b) => b.open - a.open)
  const maxLoad = Math.max(1, ...workload.map((w) => w.open))

  return (
    <div className="space-y-6">
      <PageHeader title={`안녕하세요, ${profile.displayName || ''}님`} description="연구실의 연구 주제·업무·논문 진행 현황입니다." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="진행 중인 연구 주제" value={activeProjects.length} hint={`전체 ${projects.length}개`} />
        <Stat label="내 미완료 업무" value={myTasks.length} />
        <Stat label="7일 내 마감 업무" value={dueSoon.length} hint={overdue.length ? `지연 ${overdue.length}건 포함` : '지연 없음'} />
        <Stat label="집필·심사 중인 논문" value={activePapers.length} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="내 업무" action={<button className="text-xs text-[#1e3a5f] hover:underline" onClick={() => navigate('ws/tasks')}>전체 보기</button>}>
          {myTasks.length ? (
            <ul className="divide-y divide-stone-100">
              {myTasks.slice(0, 8).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">{t.title}</p>
                    <p className="truncate text-xs text-stone-500">{projectTitle(t.projectId) || '연구 주제 없음'} · {t.status}</p>
                  </div>
                  <DueBadge date={t.dueDate} />
                </li>
              ))}
            </ul>
          ) : <Empty>배정된 미완료 업무가 없습니다.</Empty>}
        </Card>

        <Card title="연구 주제 진행률" action={<button className="text-xs text-[#1e3a5f] hover:underline" onClick={() => navigate('ws/projects')}>전체 보기</button>}>
          {activeProjects.length ? (
            <ul className="space-y-3">
              {activeProjects.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <button className="w-full text-left" onClick={() => navigate(`ws/projects/${p.id}`)}>
                    <div className="mb-1 flex justify-between text-sm"><span className="truncate font-medium">{p.title}</span><span className="shrink-0 text-xs text-stone-500">{p.status}</span></div>
                    <ProgressBar value={p.progress} />
                  </button>
                </li>
              ))}
            </ul>
          ) : <Empty>진행 중인 연구 주제가 없습니다.</Empty>}
        </Card>

        <Card title="연구원별 업무 현황">
          {workload.length ? (
            <ul className="space-y-2">
              {workload.map(({ u, open, late }) => (
                <li key={u.uid} className="grid grid-cols-[6rem_1fr_auto] items-center gap-2 text-sm">
                  <span className="truncate">{u.displayName || u.email}</span>
                  <div className="h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-[#1e3a5f]" style={{ width: `${(open / maxLoad) * 100}%` }} /></div>
                  <span className="text-xs tabular-nums text-stone-600">{open}건{late ? <span className="text-red-700"> (지연 {late})</span> : ''}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>승인된 연구원이 없습니다.</Empty>}
        </Card>

        <Card title="논문 집필 파이프라인" action={<button className="text-xs text-[#1e3a5f] hover:underline" onClick={() => navigate('ws/papers')}>전체 보기</button>}>
          <ol className="space-y-1.5 text-sm">
            {PAPER_STAGE.map((stage) => {
              const list = papers.filter((p) => p.stage === stage)
              return (
                <li key={stage} className="grid grid-cols-[7rem_auto_1fr] items-baseline gap-2">
                  <span className="text-stone-600">{stage}</span>
                  <span className="font-semibold tabular-nums text-[#1e3a5f]">{list.length}</span>
                  <span className="truncate text-xs text-stone-500">{list.map((p) => p.title).join(' · ')}</span>
                </li>
              )
            })}
          </ol>
        </Card>

        <Card title="최근 미팅" className="lg:col-span-2" action={<button className="text-xs text-[#1e3a5f] hover:underline" onClick={() => navigate('ws/meetings')}>전체 보기</button>}>
          {meetings.length ? (
            <ul className="divide-y divide-stone-100">
              {[...meetings].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5).map((m) => (
                <li key={m.id} className="flex justify-between gap-2 py-2 text-sm">
                  <span className="truncate">{m.title} <span className="text-xs text-stone-500">· {projectTitle(m.projectId) || '일반'}</span></span>
                  <span className="shrink-0 text-xs text-stone-500">{m.date} · 작성 {nameOf(users, m.createdBy)}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>기록된 미팅이 없습니다.</Empty>}
        </Card>
      </div>
    </div>
  )
}

function byDue(a, b) {
  return (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
}
