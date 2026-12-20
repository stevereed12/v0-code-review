import { MemberShell } from "@/components/account/member-navigation"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <MemberShell>{children}</MemberShell>
}
