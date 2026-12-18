import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore'
import { Download, ShieldCheck } from 'lucide-react'
import { db } from '../../firebase.js'
import { Card, Empty, PageHeader, btnGhost, inputClass } from '../ui.jsx'
import { daysFromToday } from '../schema.js'
import { ROLES, WORKSPACE_COLLECTIONS } from '../../../shared/access.js'

// 관리 화면(관리자 전용): 사용자 승인·역할, AI 사용량, 데이터 백업
export default function Admin({ ctx }) {
  const [usage, setUsage] = useState([])
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'aiUsage'), where('day', '>=', daysFromToday(-30))), (snap) =>
        setUsage(snap.docs.map((d) => d.data()).sort((a, b) => b.day.localeCompare(a.day))),
      ),
    [],
  )

  async function changeRole(u, role) {
    if (u.uid === ctx.profile.uid && role !== 'admin' && !window.confirm('본인의 관리자 권한을 내려놓습니까?')) return
    try {
      await updateDoc(doc(db, 'users', u.uid), { role, roleUpdatedAt: Date.now(), roleUpdatedBy: ctx.profile.uid })
      ctx.notify(`${u.displayName || u.email}: ${ROLES[role]}`)
    } catch (e) {
      ctx.notify('역할을 바꾸지 못했습니다: ' + e.message, 'error')
    }
  }

  function backup() {
    const out = { exportedAt: new Date().toISOString(), users: ctx.users }
    WORKSPACE_COLLECTIONS.forEach((c) => (out[c] = ctx[c]))
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `lab-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const pending = ctx.users.filter((u) => u.role === 'pending')
  const totals = usage.reduce(
    (acc, u) => ({ count: acc.count + (u.count || 0), input: acc.input + (u.inputTokens || 0), output: acc.output + (u.outputTokens || 0) }),
    { count: 0, input: 0, output: 0 },
  )
  // 대략적 비용: claude-opus-5-5 기준 입력 $4 / 출력 $20 (100만 토큰당)
  const cost = (totals.input * 4 + totals.output * 20) / 1e6

  return (
    <div className="space-y-6">
      <PageHeader title="관리" description="사용자 승인과 역할, AI 사용량, 데이터 백업을 관리합니다." />

      <Card title={`사용자와 권한 ${pending.length ? `(승인 대기 ${pending.length}명)` : ''}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-stone-500">
              <tr><th className="py-2">이름</th><th>이메일</th><th>가입일</th><th className="w-40">역할</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {[...ctx.users].sort((a, b) => (a.role === 'pending' ? -1 : 0) - (b.role === 'pending' ? -1 : 0)).map((u) => (
                <tr key={u.uid} className={u.role === 'pending' ? 'bg-amber-50' : ''}>
                  <td className="py-2">{u.displayName}</td>
                  <td className="text-stone-600">{u.email}</td>
                  <td className="text-xs text-stone-500">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('ko-KR') : ''}</td>
                  <td>
                    <select className={inputClass} value={u.role} onChange={(e) => changeRole(u, e.target.value)} aria-label={`${u.displayName} 역할`}>
                      {Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 space-y-1 text-xs text-stone-500">
          <li><ShieldCheck className="mr-1 inline h-3.5 w-3.5" /><b>관리자(교수)</b>: 모든 자료 열람·수정, 사용자 관리</li>
          <li><b>연구원</b>: ‘연구실 공개’ 자료 + 본인이 참여한 ‘참여자 전용’ 자료</li>
          <li><b>외부 협력자</b>: 본인이 참여·공유받은 ‘참여자 전용’ 자료만</li>
          <li><b>승인 대기 / 사용 중지</b>: 워크스페이스 접근 불가</li>
        </ul>
      </Card>

      <Card title="AI 사용량 (최근 30일)">
        <p className="mb-3 text-sm text-stone-600">
          요청 {totals.count}회 · 입력 {totals.input.toLocaleString()} 토큰 · 출력 {totals.output.toLocaleString()} 토큰 · 추정 비용 약 ${cost.toFixed(2)}
        </p>
        {usage.length ? (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-500"><tr><th className="py-1">날짜</th><th>사용자</th><th className="text-right">횟수</th><th className="text-right">입력</th><th className="text-right">출력</th></tr></thead>
              <tbody className="divide-y divide-stone-100 tabular-nums">
                {usage.map((u) => (
                  <tr key={`${u.day}_${u.uid}`}><td className="py-1">{u.day}</td><td>{u.name}</td><td className="text-right">{u.count}</td><td className="text-right">{(u.inputTokens || 0).toLocaleString()}</td><td className="text-right">{(u.outputTokens || 0).toLocaleString()}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty>사용 기록이 없습니다.</Empty>}
      </Card>

      <Card title="데이터 백업">
        <p className="mb-3 text-sm text-stone-600">워크스페이스 전체 데이터를 JSON 파일로 내려받습니다. 정기 백업(월 1회 권장)은 docs/06-유지관리.md 의 Firestore 내보내기를 함께 사용하세요. 백업 파일에는 미공개 자료가 포함되므로 안전한 곳에 보관하세요.</p>
        <button className={btnGhost} onClick={backup}><Download className="h-4 w-4" /> JSON 백업 내려받기</button>
      </Card>
    </div>
  )
}
