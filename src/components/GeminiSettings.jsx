import { useState } from 'react'
import { ExternalLink, KeyRound, X } from 'lucide-react'
import { clearGeminiKey, getGeminiKey, maskKey, saveGeminiKey } from '../utils/gemini.js'

// 관리자 전용: Gemini API 키 입력·저장·삭제 (이 브라우저에만 보관)
export default function GeminiSettings({ onClose, onChange, notify }) {
  const [saved, setSaved] = useState(getGeminiKey())
  const [input, setInput] = useState('')

  function handleSave(e) {
    e.preventDefault()
    const key = input.trim()
    if (!key) return notify('API 키를 붙여 넣어 주세요.', 'error')
    saveGeminiKey(key)
    setSaved(key)
    setInput('')
    onChange(key)
    notify('API 키를 이 브라우저에 저장했습니다.')
  }

  function handleDelete() {
    if (!window.confirm('이 브라우저에 저장된 API 키를 삭제할까요?')) return
    clearGeminiKey()
    setSaved('')
    onChange('')
    notify('API 키를 삭제했습니다.')
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="gemini-settings-title">
      <form onSubmit={handleSave} className="w-full max-w-lg space-y-4 rounded-lg bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="gemini-settings-title" className="flex items-center gap-2 font-serif text-lg font-bold text-[#1e3a5f]">
            <KeyRound className="h-5 w-5" /> AI 설정 (Gemini API 키)
          </h2>
          <button type="button" onClick={onClose} aria-label="닫기"><X className="h-5 w-5 text-stone-500" /></button>
        </div>

        <div className="rounded-md bg-blue-50 p-3 text-sm text-stone-700">
          <p className="font-semibold">API 키 받는 방법</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            <li>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[#1e3a5f] underline">
                Google AI Studio <ExternalLink className="h-3 w-3" />
              </a>
              에 접속해 Google 계정으로 로그인
            </li>
            <li><b>Get API key</b>(API 키 만들기) 클릭</li>
            <li>만들어진 키를 복사해 아래 칸에 붙여 넣기</li>
          </ol>
        </div>

        <p className="text-sm">
          현재 상태:{' '}
          {saved ? <span className="font-mono text-emerald-700">저장됨 ({maskKey(saved)})</span> : <span className="text-stone-500">저장된 키 없음</span>}
        </p>

        <label className="block text-sm">
          <span className="mb-1 block">{saved ? '새 키로 바꾸기' : 'API 키 입력'}</span>
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="AIza로 시작하는 키를 붙여 넣으세요"
            className="w-full rounded-md border border-stone-300 px-3 py-2 font-mono text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]"
          />
        </label>

        <p className="text-xs leading-relaxed text-stone-500">
          키는 서버나 데이터베이스로 보내지지 않고 <b>지금 사용 중인 이 브라우저에만</b> 저장됩니다. 다른 컴퓨터에서는 다시 입력해야 합니다.
          여러 사람이 쓰는 공용 컴퓨터에서는 사용 후 꼭 <b>키 삭제</b>를 눌러 주세요.
        </p>

        <div className="flex justify-between gap-2">
          <button type="button" onClick={handleDelete} disabled={!saved} className="rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-40">
            키 삭제
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-stone-600 hover:bg-stone-100">닫기</button>
            <button type="submit" className="rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f]">저장</button>
          </div>
        </div>
      </form>
    </div>
  )
}
