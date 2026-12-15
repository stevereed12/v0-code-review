import { SITE_ORIGIN, X_HANDLE } from "./growth"

export const HOME_TITLE = "White 80 Pro — Daily Market Intelligence"
export const HOME_DESCRIPTION =
  "Daily source-linked market research, qualitative bull and bear cases, and an interactive risk/reward scenario lab. One Pro membership."

const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "White 80 — daily pre-market brief",
} as const

type PageMeta = {
  title: string
  description: string
  alternates: { canonical: string }
  openGraph: {
    title: string
    description: string
    url: string
    siteName: string
    type: "website"
    locale: "en_US"
    images: readonly [typeof OG_IMAGE]
  }
  twitter: {
    card: "summary_large_image"
    site: string
    title: string
    description: string
    images: readonly ["/opengraph-image"]
  }
}

function pageMetadata(input: { title: string; description: string; path: string }): PageMeta {
  const url = new URL(input.path, SITE_ORIGIN).href
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: "White 80",
      type: "website",
      locale: "en_US",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      site: "@" + X_HANDLE,
      title: input.title,
      description: input.description,
      images: ["/opengraph-image"],
    },
  }
}

export const homeMetadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
})

export const privacyMetadata = pageMetadata({
  title: "Privacy Policy | White 80",
  description: "How White 80 collects, uses, and protects information when you visit the site or subscribe to the daily brief.",
  path: "/privacy",
})

export const termsMetadata = pageMetadata({
  title: "Terms of Service | White 80",
  description: "Terms for using White 80, including membership, acceptable use, and the research-only nature of the daily brief.",
  path: "/terms",
})

export const contactMetadata = pageMetadata({
  title: "Contact | White 80",
  description: "Questions about White 80 membership, the daily brief, or your account. Send a note and the team will reply.",
  path: "/contact",
})

export const faqMetadata = pageMetadata({
  title: "FAQ | White 80",
  description: "Answers about the White 80 daily brief, the free trial, cancellation, and how to unsubscribe from email.",
  path: "/faq",
})

export const disclaimerMetadata = pageMetadata({
  title: "Disclaimer | White 80",
  description:
    "White 80 is a general financial newsletter for education and information. It is not personalized investment advice.",
  path: "/disclaimer",
})

export const changelogMetadata = pageMetadata({
  title: "Changelog | White 80",
  description: "New features, improvements, and fixes shipped to the White 80 daily brief and member desk.",
  path: "/changelog",
})

// Auth routes are already disallowed in app/robots.ts and do not set a robots meta tag.
// Leave robots unset so these cards do not change indexing directives.
export const authMetadata = {
  login: pageMetadata({
    title: "Sign in | White 80",
    description: "Sign in to your White 80 account.",
    path: "/auth/login",
  }),
  signup: pageMetadata({
    title: "Create account | White 80",
    description: "Create a White 80 account to start the daily pre-market brief.",
    path: "/auth/signup",
  }),
  forgotPassword: pageMetadata({
    title: "Reset password | White 80",
    description: "Email yourself a link to reset your White 80 password.",
    path: "/auth/forgot-password",
  }),
  resetPassword: pageMetadata({
    title: "New password | White 80",
    description: "Choose a new password for your White 80 account.",
    path: "/auth/reset-password",
  }),
  error: pageMetadata({
    title: "Authentication error | White 80",
    description: "White 80 could not finish signing you in. Try again from the sign-in page.",
    path: "/auth/error",
  }),
}
