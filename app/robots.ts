import type {MetadataRoute} from "next"
import {SITE_ORIGIN} from "@/lib/growth"
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:"*",allow:"/",disallow:["/dashboard","/account","/auth","/onboarding","/subscribed","/checkout","/api","/unsubscribe","/dev"]},sitemap:SITE_ORIGIN+"/sitemap.xml"}}