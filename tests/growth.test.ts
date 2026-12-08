import assert from "node:assert/strict"
import {test} from "node:test"
import {campaignLink,readCampaign,dailyDrafts,articles,X_PROFILE,xCompose,editorialQueue,launchPinnedPost} from "../lib/growth"
import {growthMetrics} from "../lib/growth-metrics"
test("campaign attribution is allowlisted and never carries arbitrary input",()=>{assert.equal(readCampaign(k=>k==="utm_source"?"x":k==="utm_campaign"?"person@example.com":null)?.utm_campaign,undefined);assert.throws(()=>campaignLink("/dashboard","x"));assert.equal(new URL(campaignLink("/research","x")).searchParams.get("utm_source"),"x")})
test("distribution uses public guides only",()=>{assert.equal(articles.length,4);const drafts=dailyDrafts("2026-11-30");assert.equal(drafts.length,4);assert.ok(drafts.every(d=>!d.body.includes("/dashboard")&&d.body.includes("https://www.white80.io/")))})
test("growth metrics isolate Pro subscriptions and exclude trial revenue",()=>{const item={price:{product:"prod_Ub65JmETQwmwln",currency:"usd",unit_amount:4900,recurring:{interval:"month",interval_count:1}}};const m=growthMetrics([{status:"active",items:{data:[item]}},{status:"trialing",items:{data:[item]}},{status:"active",items:{data:[{...item,price:{...item.price,product:"other"}}]}}]);assert.equal(m.active,1);assert.equal(m.trialing,1);assert.equal(m.mrrCents,4900)})
test("paid growth metrics retain search and referral rather than relabeling them untagged",()=>{
 const subs=["search","referral","invalid"].map(source=>({status:"active",metadata:{product_id:"white80-newsletter",utm_source:source}}))
 assert.deepEqual(growthMetrics(subs).channels,{search:1,referral:1,untagged:1})
})

test("X profile and composer use explicit account and encoded draft",()=>{assert.equal(X_PROFILE,"https://x.com/whiteeightyy");const u=new URL(xCompose("Risk & reward"));assert.equal(u.origin,"https://x.com");assert.equal(u.searchParams.get("text"),"Risk & reward")})

test("X editorial queue contains 28 distinct public-only drafts in a two-week window",()=>{
 const queue=editorialQueue("2026-11-30");const posts=queue.flatMap(d=>d.posts)
 assert.equal(queue.length,14);assert.equal(queue[13].date,"2026-12-13");assert.equal(new Set(posts.map(p=>p.body)).size,28)
 for(const p of posts){const url=new URL(p.body.split(" ").at(-1)!);assert.equal(url.origin,"https://www.white80.io");assert.ok(url.pathname.startsWith("/research/"));assert.equal(url.searchParams.get("utm_source"),"x");assert.ok(p.body.split(" ").slice(0,-1).join(" ").length+24<=280)}
 assert.throws(()=>editorialQueue("2026-02-31"));assert.ok(launchPinnedPost.includes("utm_campaign=first-100"))
})
