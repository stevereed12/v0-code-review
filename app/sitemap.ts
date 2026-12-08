import type {MetadataRoute} from "next"
import {SITE_ORIGIN,SAMPLE_BRIEF_PATH,articles} from "@/lib/growth"
export default function sitemap():MetadataRoute.Sitemap{return ["/","/research","/the-tape-and-the-thesis",SAMPLE_BRIEF_PATH,...articles.map(a=>"/research/"+a.slug)].map(path=>({url:SITE_ORIGIN+path}))}