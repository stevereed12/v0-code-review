type Sub={status:string;metadata?:Record<string,string>;cancel_at_period_end?:boolean;items?:{data:{quantity?:number|null;price:{product:string|{id:string};currency:string;unit_amount:number|null;recurring?:{interval:string;interval_count:number}|null}}[]}}
const plans=new Set(["white80-newsletter","white80-monthly","white80-yearly"])
const products=new Set(["prod_Ub65JmETQwmwln"])
export function growthMetrics(subs:Sub[]){
 let active=0,trialing=0,canceling=0,mrrCents=0,unpriced=0;const channels:Record<string,number>={}
 for(const s of subs){const rows=s.items?.data??[];const metadata=plans.has(s.metadata?.product_id??"");const matched=rows.filter(i=>products.has(typeof i.price.product==="string"?i.price.product:i.price.product.id));if(!metadata&&!matched.length)continue;if(!["active","trialing"].includes(s.status))continue;
 if(s.status==="trialing"){trialing++;continue}active++;if(s.cancel_at_period_end)canceling++;
 const channel=["x","linkedin","youtube","spotify","apple-podcasts","podcast","white80-email","creator","reddit"].includes(s.metadata?.utm_source??"")?s.metadata!.utm_source:"untagged";channels[channel]=(channels[channel]??0)+1;
 for(const i of metadata?rows:matched){const p=i.price,r=p.recurring;if(p.currency!=="usd"||p.unit_amount===null||!r||!["month","year"].includes(r.interval)||r.interval_count<1){unpriced++;continue}mrrCents+=p.unit_amount*(i.quantity??1)/(r.interval_count*(r.interval==="year"?12:1))}
 }
 return {active,trialing,canceling,mrrCents:Math.round(mrrCents),unpriced,channels}
}