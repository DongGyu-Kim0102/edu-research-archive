import { signInWithEmailAndPassword } from 'firebase/auth'
import { X } from 'lucide-react'
import { ADMIN_EMAIL, auth } from '../firebase.js'

// 연습(에뮬레이터) 모드 전용 로그인: 역할별 연습 계정으로 바로 들어가 권한 차이를 체험합니다.
// 계정은 scripts/seed-emulator.js 에서 만들어집니다.
const ACCOUNTS = [
  [ADMIN_EMAIL, '김교수', '관리자(교수) — 모든 자료, 사용자 관리'],
  ['park@lab.example', '박연구원', '연구원 — 미공개 공모 프로젝트 참여자'],
  ['choi@lab.example', '최연구원', '연구원 — 미공개 프로젝트는 보이지 않음'],
  ['jung@partner.example', '정협력', '외부 협력자 — 공유받은 자료만'],
  ['new@lab.example', '신입생', '승인 대기 — 워크스페이스 접근 불가'],
]

export default function PracticeLogin({ onClose, onError }) {
  async function login(email) {
    try {
      await signInWithEmailAndPassword(auth, email, 'practice123')
      onClose()
    } catch (e) {
      onError(e)
    }
  }
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-lg font-bold text-[#1e3a5f]">연습 계정으로 로그인</h2>
          <button onClick={onClose} aria-label="닫기"><X className="h-5 w-5 text-stone-500" /></button>
        </div>
        <p className="mb-3 text-xs text-stone-500">연습 모드입니다. 실제 데이터와 분리된 가짜 데이터베이스를 사용합니다.</p>
        <ul className="space-y-2">
          {ACCOUNTS.map(([email, name, desc]) => (
            <li key={email}>
              <button onClick={() => login(email)} className="w-full rounded-md border border-stone-200 p-3 text-left hover:border-[#1e3a5f] hover:bg-blue-50/40">
                <p className="text-sm font-medium">{name}</p>
                <p className="text-xs text-stone-500">{desc}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
