import { useState } from 'react'
import { KeyRound, Loader2, Save, Sparkles, X } from 'lucide-react'
import { DRAFT_TYPES, GeminiError, generateResearchDraft, getGeminiKey } from '../utils/gemini.js'
import GeminiSettings from './GeminiSettings.jsx'

const inputClass =
  'w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm focus:border-[#1e3a5f] focus:outline-none focus:ring-1 focus:ring-[#1e3a5f]'

// 관리자 전용: AI 로 아이디어·초고 생성 → 확인·수정 → Firestore 저장
export default function AIDraftPanel({ resources, onSave, notify }) {
  const [apiKey, setApiKey] = useState(getGeminiKey)
  const [showSettings, setShowSettings] = useState(false)
  const [topic, setTopic] = useState('')
  const [referenceId, setReferenceId] = useState('')
  const [draftType, setDraftType] = useState('lecture')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState(null) // { title, summary, body, tagsText, isPublic }

  async function handleGenerate(e) {
    e.preventDefault()
    if (loading) return
    if (!apiKey) {
      notify('먼저 관리자 설정에서 Gemini API 키를 입력해 주세요.', 'error')
      setShowSettings(true)
      return
    }
    if (!topic.trim()) return notify('연구 주제나 키워드를 입력해 주세요.', 'error')
    setLoading(true)
    try {
      const referenceItem = resources.find((r) => r.id === referenceId) || null
      const out = await generateResearchDraft({ apiKey, topic: topic.trim(), referenceItem, draftType })
      setDraft({ ...out, tagsText: out.tags.join(', '), isPublic: false, draftType })
    } catch (error) {
      notify(error instanceof GeminiError ? error.message : '문제가 생겼습니다. 잠시 후 다시 시도해 주세요.', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!draft.title.trim()) return notify('제목을 입력해 주세요.', 'error')
    setSaving(true)
    const type = DRAFT_TYPES[draft.draftType]
    const tags = draft.tagsText.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean)
    const ok = await onSave({
      id: 'i' + Date.now(),
      createdAt: Date.now(),
      updatedAt: new Date().toISOString().slice(0, 10),
      title: draft.title.trim(),
      content: `【핵심 요약】\n${draft.summary.trim()}\n\n${draft.body.trim()}`,
      category: type.category,
      status: type.status,
      isPublic: draft.isPublic,
      tags,
      source: 'gemini',
      sourceTopic: topic.trim(),
      referenceId: referenceId || null,
    })
    setSaving(false)
    if (ok) setDraft(null)
  }

  const set = (field) => (e) => setDraft({ ...draft, [field]: e.target.value })

  return (
    <section className="mt-5 rounded-lg border border-violet-200 bg-violet-50/40 p-5" aria-labelledby="ai-draft-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ai-draft-title" className="flex items-center gap-2 font-serif text-lg font-bold text-[#1e3a5f]">
          <Sparkles className="h-5 w-5 text-violet-600" /> AI로 초고/아이디어 생성
        </h2>
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 hover:bg-stone-100"
        >
          <KeyRound className="h-4 w-4" /> AI 설정 {apiKey ? '(키 저장됨)' : '(키 필요)'}
        </button>
      </div>

      <form onSubmit={handleGenerate} className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="block text-sm md:col-span-2">
          <span className="mb-1 block">연구 주제 또는 키워드</span>
          <input className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="예: 생성형 AI 시대의 대학 수업 평가 방식" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block">참고할 연구 자료 (선택)</span>
          <select className={inputClass} value={referenceId} onChange={(e) => setReferenceId(e.target.value)}>
            <option value="">참고 자료 없이 생성</option>
            {resources.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block">생성 유형</span>
          <select className={inputClass} value={draftType} onChange={(e) => setDraftType(e.target.value)}>
            {Object.entries(DRAFT_TYPES).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
          </select>
        </label>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1e3a5f] px-4 py-2 text-sm font-medium text-white hover:bg-[#16304f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? 'AI가 작성하는 중…' : draft ? '다시 생성' : '생성하기'}
          </button>
        </div>
      </form>

      {draft && (
        <div className="mt-5 space-y-3 rounded-md border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-stone-700">생성 결과 — 저장 전에 자유롭게 고쳐 쓰세요</p>
            <button type="button" onClick={() => setDraft(null)} aria-label="결과 닫기"><X className="h-4 w-4 text-stone-500" /></button>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">제목</span>
            <input className={inputClass} value={draft.title} onChange={set('title')} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">핵심 요약</span>
            <textarea rows={4} className={inputClass} value={draft.summary} onChange={set('summary')} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">본문 초고</span>
            <textarea rows={14} className={inputClass} value={draft.body} onChange={set('body')} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-stone-600">추천 태그 (쉼표로 구분)</span>
            <input className={inputClass} value={draft.tagsText} onChange={set('tagsText')} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.isPublic} onChange={(e) => setDraft({ ...draft, isPublic: e.target.checked })} />
            방문자에게 공개하기 (체크하지 않으면 관리자만 볼 수 있어요)
          </label>
          <p className="text-xs text-stone-500">AI 초고에는 사실과 다른 내용이 있을 수 있습니다. 인용·통계는 반드시 원문으로 확인하세요.</p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? '저장 중…' : 'Firestore에 저장'}
          </button>
        </div>
      )}

      {showSettings && <GeminiSettings onClose={() => setShowSettings(false)} onChange={setApiKey} notify={notify} />}
    </section>
  )
}
