import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { ADMIN_EMAIL, db } from '../firebase.js'

// 로그인한 사람의 프로필(users/{uid})을 불러옵니다.
// 처음 로그인한 사람은 '승인 대기(pending)' 상태로 등록되고, 관리자가 역할을 지정합니다.
export function useProfile(user) {
  const [profile, setProfile] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!user) {
      setProfile(null)
      setReady(true)
      return
    }
    setReady(false)
    const isBootstrap = user.email === ADMIN_EMAIL && user.emailVerified
    const ref = doc(db, 'users', user.uid)
    const unsubscribe = onSnapshot(
      ref,
      async (snap) => {
        if (!snap.exists()) {
          await setDoc(ref, {
            email: user.email,
            displayName: user.displayName || user.email,
            photoURL: user.photoURL || '',
            role: isBootstrap ? 'admin' : 'pending',
            createdAt: Date.now(),
          })
          return // 저장되면 onSnapshot 이 다시 호출됩니다.
        }
        const data = { uid: user.uid, ...snap.data() }
        if (isBootstrap && data.role !== 'admin') {
          await updateDoc(ref, { role: 'admin' })
          return
        }
        setProfile(data)
        setReady(true)
      },
      () => {
        setProfile({ uid: user.uid, email: user.email, role: 'pending' })
        setReady(true)
      },
    )
    return unsubscribe
  }, [user])

  return { profile, ready }
}
