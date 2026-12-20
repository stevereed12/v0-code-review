import { createClient } from "@/lib/supabase/server"
import { BookmarkButton } from "./bookmarks"

export async function EditionBookmark({ date, userId }: { date: string; userId?: string }) {
  const id = userId ?? (await (await createClient()).auth.getUser()).data.user?.id
  return id ? <BookmarkButton key={date} userId={id} date={date} /> : null
}
