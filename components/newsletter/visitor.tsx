"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { createClient } from "@/lib/supabase/client"

// Client state only controls public navigation. Every protected route checks
// membership independently on the server before looking up any paid content.
const SignedIn = createContext(false)

export function SessionNavigation({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return
    const { data } = createClient().auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
    return () => data.subscription.unsubscribe()
  }, [])
  return <SignedIn.Provider value={signedIn}>{children}</SignedIn.Provider>
}

export function useSignedIn() {
  return useContext(SignedIn)
}

export function Visitor({ children, member = null }: { children: ReactNode; member?: ReactNode }) {
  return useSignedIn() ? member : children
}

// A member without a plan can still explicitly open pricing from My account.
export function PlanOffer({ children }: { children: ReactNode }) {
  const signedIn = useSignedIn()
  const [show, setShow] = useState(false)
  useEffect(() => {
    function sync() {
      setShow(["#signup", "#pricing"].includes(window.location.hash))
    }
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [])
  return signedIn && !show ? null : children
}
