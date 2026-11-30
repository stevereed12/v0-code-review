import assert from "node:assert/strict"
import {test} from "node:test"
import {campaignLink,readCampaign,dailyDrafts,articles,X_PROFILE,xCompose,SPOTIFY_SHOW} from "../lib/growth"
import {growthMetrics} from "../lib/growth-metrics"
test("campaign attribution is allowlisted and never carries arbitrary input",()=>{assert.equal(readCampaign(k=>k==="utm_source"?"x":k==="utm_campaign"?"person@example.com":null)?.utm_campaign,undefined);assert.throws(()=>campaignLink("/dashboard","x"));assert.equal(new URL(campaignLink("/research","x")).searchParams.get("utm_source"),"x")})
test("distribution uses public guides only",()=>{assert.equal(articles.length,4);const drafts=dailyDrafts("2026-11-30");assert.equal(drafts.length,4);assert.ok(drafts.every(d=>!d.body.includes("/dashboard")&&d.body.includes("https://www.white80.io/")))})
test("growth metrics isolate Pro subscriptions and exclude trial revenue",()=>{const item={price:{product:"prod_Ub65JmETQwmwln",currency:"usd",unit_amount:4900,recurring:{interval:"month",interval_count:1}}};const m=growthMetrics([{status:"active",items:{data:[item]}},{status:"trialing",items:{data:[item]}},{status:"active",items:{data:[{...item,price:{...item.price,product:"other"}}]}}]);assert.equal(m.active,1);assert.equal(m.trialing,1);assert.equal(m.mrrCents,4900)})

test("X profile and composer use explicit account and encoded draft",()=>{assert.equal(X_PROFILE,"https://x.com/whiteeightyy");const u=new URL(xCompose("Risk & reward"));assert.equal(u.origin,"https://x.com");assert.equal(u.searchParams.get("text"),"Risk & reward")})

test("Spotify show uses owner-provided clean URL",()=>{const u=new URL(SPOTIFY_SHOW);assert.equal(u.origin,"https://open.spotify.com");assert.equal(u.pathname,"/show/4FeJKBVNZyDNOqZazV0AiD");assert.equal(u.search,"")})
