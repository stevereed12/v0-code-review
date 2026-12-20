import { SiteHeader } from "@/components/newsletter/site-header"

// Keep the existing public page API while sharing account and mobile navigation.
export function PageHeader(_props: { currentPath?: string }) {
  return <SiteHeader />
}
