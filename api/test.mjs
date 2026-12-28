import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const env={GOOGLE_CLIENT_SECRET:'fixture',OWNER_EMAIL:'test@example.com',TOKEN_KEY:btoa('x'.repeat(32)),
 DB:{prepare(sql){
  const stmt=db.prepare(sql)
  return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}
 }}}
const origin='https://darkplay09.github.io'
const call=(path,method='GET',headers={},body)=>worker.fetch(new Request('https://notion-study-api.loiccarlier45.workers.dev'+path,
 {method,headers:{origin,...headers},body}),env)
let refresh=0
const start=await call('/oauth/start')
const query=new URL(start.headers.get('location')).searchParams
const cookie=start.headers.get('set-cookie').split(';')[0]
globalThis.fetch=async (url,opt)=>{
 if(url.includes('userinfo')) return Response.json({email:env.OWNER_EMAIL,email_verified:true})
 if(url.includes('/token')){
  if(opt.body.has('refresh_token')) {
   refresh++
   return Response.json({access_token:'fresh',expires_in:3600})
  }
  return Response.json({access_token:'old',refresh_token:'private-refresh',expires_in:1,scope:query.get('scope')})
 }
 assert.equal(opt.headers.get('Authorization'),'Bearer fresh')
 return Response.json({items:[]})
}
const path='/oauth/callback?code=mock&state='+query.get('state')
const response=await call(path,'GET',{cookie})
const code=(await response.text()).match(/value="([\w-]+)"/)[1]
assert.equal((await call(path,'GET',{cookie})).status,401)
const pair=()=>call('/pair','POST',{},JSON.stringify({code}))
const {session}=await (await pair()).json()
assert.equal((await pair()).status,401)
const auth={Authorization:'Bearer '+session}
const work=(revision,values)=>call('/work','POST',auth,JSON.stringify({revision,values}))
assert.equal((await call('/work')).status,401)
assert.equal((await work(0,{settings:{version:1}})).status,200)
assert.equal((await work(0,{})).status,409)
assert.equal((await work(1,{student:'oops'})).status,400)
assert.equal((await call('/widgets','GET',auth)).status,200)
const save=(revision,values)=>call('/widgets','POST',auth,JSON.stringify({revision,values}))
assert.equal((await call('/widgets')).status,401)
assert.equal((await save(0,{student:'A'})).status,200)
assert.equal((await save(0,{})).status,409)
assert.equal((await save(1,{session:'secret'})).status,400)
assert.equal((await save(1,{student:'B'})).status,200)
assert.equal((await save(1,{})).status,409)
assert.deepEqual(await (await call('/widgets','GET',auth)).json(),{revision:2,values:{student:'B'}})
const route='/calendars/primary/events'
assert.equal((await call(route,'GET',{...auth,origin:'https://example.com'})).status,403)
assert.equal((await call(route,'GET',auth)).status,200)
assert.equal((await call(route,'GET',auth)).status,200)
assert.equal(refresh,1)
assert.ok(!db.prepare('SELECT payload FROM sessions').get().payload.includes('private-refresh'))
assert.equal((await call('/logout','POST',auth)).status,200)
assert.equal((await call(route,'GET',auth)).status,401)
console.log('OK OAuth, pairing, replay, origin, refresh, logout')
