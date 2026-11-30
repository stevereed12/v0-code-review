import { redirect } from "next/navigation"
import { verifyCheckoutSession } from "@/app/actions/verify-checkout"
import { createClient } from "@/lib/supabase/server"
import LegacyOnboarding from "./legacy-onboarding"

export const dynamic = "force-dynamic"
export default async function OnboardingPage({searchParams}:{searchParams:Promise<{session_id?:string|string[]}>}){
  if(process.env.WHITE80_UNIFIED_MEMBER_HOME !== "1") return <LegacyOnboarding />
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  if(error||!user)redirect("/auth/login")
  const {session_id}=await searchParams
  if(session_id!==undefined){
    if(typeof session_id!=="string"||!/^cs_[A-Za-z0-9_]+$/.test(session_id))redirect("/pricing")
    const result=await verifyCheckoutSession(session_id)
    if(result.error)redirect("/pricing")
  }
  // The destination enforces active membership; no personal market or model key required.
  redirect("/dashboard/morning-edition")
}
