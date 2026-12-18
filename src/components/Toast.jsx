import { useEffect } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

// 화면 아래쪽에 잠깐 나타났다 사라지는 안내 메시지
// toast 모양: { type: 'success' | 'error', message: '...' }
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onClose, 4000) // 4초 뒤 자동으로 닫힘
    return () => clearTimeout(timer)
  }, [toast, onClose])

  if (!toast) return null
  const isError = toast.type === 'error'

  return (
    <div
      role="status"
      className={`fixed bottom-6 left-1/2 z-30 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${
        isError ? 'bg-red-600' : 'bg-emerald-600'
      }`}
    >
      {isError ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
      <span>{toast.message}</span>
    </div>
  )
}
