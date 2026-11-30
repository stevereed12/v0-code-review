import { createAdminClient } from "@/lib/supabase/admin"
import { ingestOps } from "@/lib/operations"
export const runtime="nodejs"
export async function POST(request: Request) {
  return ingestOps(request,{secret:process.env.WHITE80_OPS_INGEST_SECRET,now:()=>new Date(),insert:async e=>{
    const {error}=await createAdminClient().from("white80_ops_events").insert({
      event_id:e.eventId,session_date:e.sessionDate,mode:e.mode,stage:e.stage,status:e.status,occurred_at:e.occurredAt,event:e
    })
    if(error && error.code!=="23505") throw error
  }})
}
