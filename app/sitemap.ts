import type {MetadataRoute} from "next"
import {SITE_ORIGIN,articles} from "@/lib/growth"
export default function sitemap():MetadataRoute.Sitemap{return ["/","/research","/the-tape-and-the-thesis",...articles.map(a=>"/research/"+a.slug)].map(path=>({url:SITE_ORIGIN+path}))}