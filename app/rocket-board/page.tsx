import { redirect } from "next/navigation"

// One full product. The dashboard enforces the existing membership check.
export default function RocketBoardPage() {
  redirect("/dashboard/rocket-board")
}
