import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { pathToFileURL } from "node:url";
const branch="codex/white80-db-migration-once";
if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!==branch)throw Error("Migration requires its isolated preview branch");
const tmp=mkdtempSync(join(tmpdir(),"white80-migrate-"));
let client;
try {
  const ref=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??"").hostname.match(/^([a-z0-9]+)\.supabase\.co$/)?.[1];
  if(!ref)throw Error("Unrecognized Supabase project");
  const urls=[process.env.POSTGRES_URL_NON_POOLING,process.env.POSTGRES_URL].filter(Boolean).map(s=>new URL(s));
  if(!urls.length)throw Error("No database URL");
  for(const u of urls){
    const direct=u.hostname==="db."+ref+".supabase.co";
    const pool=u.hostname.endsWith(".pooler.supabase.com")&&decodeURIComponent(u.username).endsWith("."+ref);
    if(!["postgres:","postgresql:"].includes(u.protocol)||!(direct||pool))throw Error("Database project does not match application Supabase project");
    u.searchParams.delete("sslmode");u.searchParams.delete("ssl");
  }
  const install=spawnSync("npm",["install","--prefix",tmp,"--ignore-scripts","--no-audit","--no-fund","--package-lock=false","postgres@3.4.7"],{stdio:"ignore",env:{PATH:process.env.PATH,HOME:process.env.HOME},timeout:60000});
  if(install.status!==0)throw Error("Pinned database driver unavailable");
  const {default:postgres}=await import(pathToFileURL(join(tmp,"node_modules/postgres/src/index.js")).href);
  const caResponse=await fetch("https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",{redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!caResponse.ok)throw Error("Supabase CA download unavailable");
  const ca=await caResponse.text();
  const cert=new X509Certificate(ca);
  if(!cert.ca||cert.fingerprint256!=="80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA")throw Error("Supabase CA fingerprint mismatch");
  for(const u of urls){
    const candidate=postgres(u.href,{ssl:{ca,rejectUnauthorized:true,servername:u.hostname},max:1,prepare:false,connect_timeout:8,idle_timeout:5});
    try{await candidate`select 1`;client=candidate;break}catch(e){const code=typeof e?.code==="string"&&/^[A-Z0-9_]{1,50}$/.test(e.code)?e.code:"UNKNOWN";console.log("WHITE80_DB_CONNECT_DIAGNOSTIC: "+(u.hostname.startsWith("db.")?"direct":"pooler")+" "+code);await candidate.end({timeout:1}).catch(()=>{})}
  }
  if(!client)throw Error("Verified TLS database connection unavailable");
  const paths=["supabase/migrations/202611280001_white80_morning_editions.sql","supabase/migrations/202611290001_white80_ops_events.sql"];
  await client.begin(async tx=>{
    await tx`set local lock_timeout = '5s'`;
    await tx`set local statement_timeout = '20s'`;
    for(const path of paths)for(const statement of readFileSync(path,"utf8").split(";").map(s=>s.trim()).filter(Boolean))await tx.unsafe(statement);
    const tables=await tx`select c.relname,c.relrowsecurity as rls,
      has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as anon_access,
      has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as auth_access,
      has_table_privilege('service_role',c.oid,'SELECT') as service_read,
      has_table_privilege('service_role',c.oid,'INSERT') as service_insert,
      has_table_privilege('service_role',c.oid,'UPDATE,DELETE,TRUNCATE') as service_mutate
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname in ('white80_morning_editions','white80_ops_events') and c.relkind='r'`;
    if(tables.length!==2||tables.some(t=>!t.rls||t.anon_access||t.auth_access||!t.service_read||!t.service_insert||t.service_mutate))throw Error("Table privilege validation failed");
    const columns=await tx`select table_name,column_name from information_schema.columns where table_schema='public' and table_name in ('white80_morning_editions','white80_ops_events')`;
    const expected={white80_morning_editions:["edition_id","session_date","captured_at","content_sha256","content","published_at"],white80_ops_events:["event_id","session_date","mode","stage","status","occurred_at","event","received_at"]};
    for(const [name,cols] of Object.entries(expected))if(cols.some(c=>!columns.some(r=>r.table_name===name&&r.column_name===c)))throw Error("Table column validation failed");
  });
  console.log("WHITE80_DB_MIGRATION_COMMITTED: 2 tables; RLS enabled; anon/authenticated denied; service role select/insert only");
} catch(e) {
  // Never print connection strings, provider errors, or credentials.
  const safe=["Unrecognized Supabase project","No database URL","Database project does not match application Supabase project","Pinned database driver unavailable","Supabase CA download unavailable","Supabase CA fingerprint mismatch","Verified TLS database connection unavailable","Table privilege validation failed","Table column validation failed"];
  console.error("WHITE80_DB_MIGRATION_FAILED: "+(safe.includes(e?.message)?e.message:"database operation failed; no success confirmed"));
  process.exitCode=1;
} finally {
  if(client)await client.end({timeout:2}).catch(()=>{});
  rmSync(tmp,{recursive:true,force:true});
}
