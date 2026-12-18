import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase.js'
import { WORKSPACE_COLLECTIONS, isActive, isAdmin, isMember } from '../../shared/access.js'

const newestFirst = (list) => [...list].sort((a, b) => (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0))

// 한 컬렉션에서 "내가 읽을 수 있는" 문서만 실시간으로 받아옵니다.
// Firestore 보안 규칙은 '필터'가 아니므로, 규칙이 허용하는 조건으로 질의해야 합니다.
//  - 관리자: 전체
//  - 연구원: (연구실 공개 문서) + (내가 accessIds 에 포함된 문서)
//  - 외부 협력자: (내가 accessIds 에 포함된 문서)만
function subscribeAccessible(col, profile, onChange, onError) {
  const ref = collection(db, col)
  const sources = isAdmin(profile)
    ? [ref]
    : [
        ...(isMember(profile) ? [query(ref, where('visibility', '==', 'lab'))] : []),
        query(ref, where('accessIds', 'array-contains', profile.uid)),
      ]
  const parts = sources.map(() => new Map())
  const unsubs = sources.map((source, i) =>
    onSnapshot(
      source,
      (snap) => {
        parts[i] = new Map(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]))
        const merged = new Map()
        parts.forEach((p) => p.forEach((v, k) => merged.set(k, v)))
        onChange(newestFirst([...merged.values()]))
      },
      onError,
    ),
  )
  return () => unsubs.forEach((u) => u())
}

export function useWorkspaceData(profile, onError) {
  const empty = Object.fromEntries(WORKSPACE_COLLECTIONS.map((c) => [c, []]))
  const [data, setData] = useState({ ...empty, users: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isActive(profile)) return
    setLoading(true)
    let pending = WORKSPACE_COLLECTIONS.length
    const loaded = new Set()
    const unsubs = WORKSPACE_COLLECTIONS.map((col) =>
      subscribeAccessible(
        col,
        profile,
        (list) => {
          setData((prev) => ({ ...prev, [col]: list }))
          if (!loaded.has(col)) {
            loaded.add(col)
            if (--pending === 0) setLoading(false)
          }
        },
        onError,
      ),
    )
    unsubs.push(
      onSnapshot(
        collection(db, 'users'),
        (snap) => setData((prev) => ({ ...prev, users: snap.docs.map((d) => ({ uid: d.id, ...d.data() })) })),
        onError,
      ),
    )
    return () => unsubs.forEach((u) => u())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid, profile?.role])

  return { data, loading }
}
