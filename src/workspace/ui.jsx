// 워크스페이스 공통 화면 부품
import { Lock, Users } from 'lucide-react'
import { daysLeft } from './schema.js'

export const NAVY = '#1e3a5f'
export const inputClass =
  'w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]'
export const btnPrimary =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f] disabled:opacity-50'
export const btnGhost =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-stone-300 px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-100 disabled:opacity-50'

export function Card({ title, action, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-stone-200 bg-white p-5 shadow-sm ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h3 className="font-serif text-base font-bold text-[#1e3a5f]">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#1e3a5f]">{title}</h2>
        {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

const TONES = {
  gray: 'bg-stone-100 text-stone-700',
  blue: 'bg-blue-50 text-blue-800',
  green: 'bg-emerald-50 text-emerald-800',
  amber: 'bg-amber-50 text-amber-900',
  red: 'bg-red-50 text-red-800',
  purple: 'bg-violet-50 text-violet-800',
}
export function Badge({ tone = 'gray', children }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
}

export function VisibilityBadge({ visibility }) {
  return visibility === 'restricted' ? (
    <Badge tone="amber"><Lock className="h-3 w-3" /> 참여자 전용</Badge>
  ) : (
    <Badge tone="gray"><Users className="h-3 w-3" /> 연구실 공개</Badge>
  )
}

export function ProgressBar({ value = 0 }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-[#1e3a5f]" style={{ width: `${v}%` }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-stone-600">{v}%</span>
    </div>
  )
}

export function DueBadge({ date, done }) {
  if (!date) return null
  const d = daysLeft(date)
  if (done) return <span className="text-xs text-stone-400">{date}</span>
  if (d < 0) return <Badge tone="red">{-d}일 지연</Badge>
  if (d <= 3) return <Badge tone="amber">D-{d === 0 ? 'day' : d}</Badge>
  return <span className="text-xs text-stone-500">{date}</span>
}

export const STATUS_TONE = { '할 일': 'gray', '진행 중': 'blue', '검토 대기': 'purple', 완료: 'green', 높음: 'red', 보통: 'gray', 낮음: 'gray' }

export function Empty({ children }) {
  return <p className="rounded-md border border-dashed border-stone-300 py-8 text-center text-sm text-stone-500">{children}</p>
}

export function Stat({ label, value, hint }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 font-serif text-3xl font-bold text-[#1e3a5f] tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  )
}

// 사람 이름 표시
export function nameOf(users, uid) {
  if (!uid) return '미지정'
  const u = users.find((x) => x.uid === uid)
  return u ? u.displayName || u.email : '(알 수 없음)'
}
export function namesOf(users, ids) {
  return (ids || []).map((id) => nameOf(users, id)).join(', ')
}

// 사용자가 입력한 링크는 http/https 만 허용합니다. (javascript: 같은 위험한 주소 차단)
export function safeUrl(url) {
  try {
    const u = new URL(url)
    return ['http:', 'https:'].includes(u.protocol) ? u.href : null
  } catch {
    return null
  }
}

// 한국어 조사: 받침이 있으면 '을', 없으면 '를'
export function withEulReul(word) {
  const c = word.charCodeAt(word.length - 1)
  const hasBatchim = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0
  return word + (hasBatchim ? '을' : '를')
}
