const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 let cloud={revision:0,values:{}},events=0
 const device=async width=>{
 const page=await b.newPage({viewport:{width,height:900}})
 page.on('pageerror',console.error)
 await page.route('**/*',async r=>{
 const u=new URL(r.request().url())
 if(u.hostname==='local.test')return r.fulfill({path:'.'+u.pathname})
 if(r.request().method()==='OPTIONS')return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}})
 const headers={'Access-Control-Allow-Origin':'*'}
 if(u.pathname==='/work'){
 if(r.request().method()==='POST'){cloud=r.request().postDataJSON();cloud.revision++}
 return r.fulfill({json:cloud,headers})}
 events++
 return r.fulfill({json:{},headers})
 })
 await page.addInitScript(()=>localStorage.setItem('notion-study-api.device.v1','test'))
 await page.goto('https://local.test/widgets/work/index.html')
 await page.waitForSelector('#calendar button',{timeout:4000})
 await page.getByText(/À jour/).waitFor({timeout:4000})
 return page
 }
 const a=await device(1000)
 await a.click('#add');await a.selectOption('[name=lunch]','30');await a.check('[name=short]')
 assert.match(await a.innerText('#estimate'),/107,30/)
 await a.click('#edit .accent');await a.waitForTimeout(500)
 assert.equal(events,1);assert.equal(Object.keys(cloud.values).length,1)
 const p=await device(375)
 assert.match(await p.innerText('#list'),/107,30/)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.click('#settings');await p.fill('[name=goal]','500');await p.click('#options .accent')
 await p.waitForTimeout(400);assert.equal(cloud.values.settings.goal,500)
 console.log('OK desktop, mobile, breaks, calendar, sync and goals')
 }finally{await b.close()}
})()
