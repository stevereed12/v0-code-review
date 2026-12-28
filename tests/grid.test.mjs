import {test} from "node:test"
import assert from "node:assert/strict"
import {gridSchema} from "../lib/grid.ts"

const testSection=()=>({
  capturedAt:"2026-12-24T13:23:00Z",lead:"No verified premarket comparisons.",
  events:[],disclosure:"Author holdings as of 2026-12-24 · None. Not investment advice.",
  rows:["GEV","VRT","VST","CEG","TLN","CCJ","OKLO"].map(symbol=>({
    symbol,price:"Price unavailable",session:"No verified quote",refs:[],change:""
  }))
})
test("strict section, complete core list, no injected fields or duplicated symbols",()=>{
  const grid=testSection()
  assert.deepEqual(gridSchema.parse(grid),grid)
  for(const g of [{...grid,extra:true},{...grid,rows:grid.rows.slice(1)},{...grid,disclosure:""},{...grid,rows:[...grid.rows,grid.rows[0]]}])
    assert.equal(gridSchema.safeParse(g).success,false)
})
test("prices need a matching source and changes cannot be attributed to a prior close",()=>{
  const grid=testSection()
  const ref={label:"Yahoo close 2026-12-23",url:"https://query1.finance.yahoo.com/v8/finance/chart/GEV"}
  grid.rows[0]={symbol:"GEV",price:"$10.00",session:"Prior close",change:"",refs:[ref]}
  assert.ok(gridSchema.safeParse(grid).success)
  grid.rows[0].change="+5.00%"
  assert.equal(gridSchema.safeParse(grid).success,false)
  grid.rows[0].change=""
  for(const url of ["https://query1.finance.yahoo.com/v8/finance/chart/CEG","javascript:alert(1)","bad","https://api.nasdaq.com.evil.example/api/quote/GEV/info"]){
    ref.url=url
    assert.equal(gridSchema.safeParse(grid).success,false)
  }
})
test("event source, URL, session and symbols must agree",()=>{
  const grid=testSection()
  const e={title:"Regional auction",watch:"Check individual results",symbols:["VST"],source:"PJM",url:"https://insidelines.pjm.com/test/",date:"2026-12-23"}
  grid.events=[e]
  assert.ok(gridSchema.safeParse(grid).success)
  for(const patch of [{source:"SEC EDGAR"},{symbols:["BE"]},{date:"2026-12-25"},{title:"<script>"},{url:"https://evil.example/"}])
    assert.equal(gridSchema.safeParse({...grid,events:[{...e,...patch}]}).success,false)
})

test("daily plays require matching issuer evidence, a sourced price and bounded text",()=>{
  const g=testSection()
  g.events=[{symbols:["GEV"],date:"2026-12-23",source:"SEC EDGAR",angle:"order",title:"Order confirmed",watch:"Watch timing",url:"https://www.sec.gov/Archives/edgar/data/1234/000114036126048913/test.htm"}]
  const play={symbol:"GEV",evidence:0,label:"Order",why:"Order visibility",confirm:"Items shipped",risk:"Delays"}
  g.daily={pulse:"Quiet",plays:[play]}
  assert.equal(gridSchema.safeParse(g).success,false)
  g.rows[0]={symbol:"GEV",price:"$10.00",session:"Prior close",refs:[{label:"Yahoo close 2026-12-23",url:"https://query1.finance.yahoo.com/v8/finance/chart/GEV"}],change:""}
  assert.ok(gridSchema.safeParse(g).success)
  for(const d of [{focus:3},{plays:[play,play]},{plays:[{...play,evidence:1}]},{plays:[{...play,risk:"<script>"}]}])
    assert.equal(gridSchema.safeParse({...g,daily:{...g.daily,...d}}).success,false)
  g.events[0].symbols=["VST"]
  assert.equal(gridSchema.safeParse(g).success,false)
})
