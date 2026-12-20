import { redirect } from "next/navigation"

// The homepage FAQ is the current public copy. /faq used to serve the retired
// trading-tool page and the old app sidebar; send visitors to /#faq instead.
export default function FAQPage() {
  redirect("/#faq")
}
