const host = 'https://notion-study-api.loiccarlier45.workers.dev'
const origin = 'https://darkplay09.github.io'
const callback = host + '/oauth/callback'
const headers = {
  'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'X-Content-Type-Options':'nosniff',
  'Access-Control-Allow-Origin':origin,
  'Access-Control-Allow-Headers':'Authorization, Content-Type, If-Match',
  'Access-Control-Allow-Methods':'GET, POST, PATCH, DELETE, OPTIONS'
}
const reply = (data,status=200) => Response.json(data,{status,headers})
function check(ok,status=400) {
  if (!ok) throw new Response(null,{status,headers})
}
export default {
  async fetch(req,env) {
    try {
      const url = new URL(req.url)
      check(url.origin===host,404)
      if (url.pathname==='/health') {
        await env.DB.prepare('SELECT id FROM sessions LIMIT 1').all()
        return reply({ready:!!(env.GOOGLE_CLIENT_SECRET && env.OWNER_EMAIL && keyBytes(env).length===32)})
      }
      if (url.pathname.startsWith('/oauth/')) return await oauth(req,env,url)
      check(req.headers.get('Origin')===origin,403)
      if (req.method==='OPTIONS') return new Response(null,{status:204,headers})
      return await api(req,env,url)
    } catch(e) {
      return e instanceof Response ? e : reply({error:'Service indisponible'},503)
    }
  },
  async scheduled(_,env) {
    await env.DB.prepare('DELETE FROM sessions WHERE expires<=?').bind(Date.now()).run()
  }
}

const bytes = s => new TextEncoder().encode(s)
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a)))
const decode = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const keyBytes = env => decode(env.TOKEN_KEY)
const random = () => b64(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+','-').replaceAll('/','_').slice(0,43)
const digest = async s => b64(await crypto.subtle.digest('SHA-256',bytes(s)))
async function vault(env,id,value,read=false) {
  const key = await crypto.subtle.importKey('raw',keyBytes(env),'AES-GCM',false,['encrypt','decrypt'])
  const raw = read ? decode(value) : null
  const iv = read ? raw.slice(0,12) : crypto.getRandomValues(new Uint8Array(12))
  const opts = {name:'AES-GCM',iv,additionalData:bytes(id)}
  if(read) return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(opts,key,raw.slice(12))))
  const data = await crypto.subtle.encrypt(opts,key,bytes(JSON.stringify(value)))
  return b64([...iv,...new Uint8Array(data)])
}
async function issue(env,kind,data,seconds) {
  const secret=random(), id=await digest(secret)
  await env.DB.prepare('INSERT INTO sessions VALUES (?,?,?,?)')
    .bind(id,kind,await vault(env,id,data),Date.now()+1000*seconds).run()
  return secret
}
async function lookup(env,kind,secret) {
  check(/^[\w-]{43}$/.test(secret||''),401)
  const id=await digest(secret)
  const sql=kind==='device'?'SELECT payload FROM sessions WHERE id=? AND kind=? AND expires>?':
    'DELETE FROM sessions WHERE id=? AND kind=? AND expires>? RETURNING payload'
  const row=await env.DB.prepare(sql).bind(id,kind,Date.now()).first()
  check(row,401)
  return {id,data:await vault(env,id,row.payload,true)}
}

const client_id='88919424108-jfvohk5d9ifn7qvbh2g9ef61sg3gl2r0.apps.googleusercontent.com'
const scopes=['https://www.googleapis.com/auth/calendar.calendars.readonly','https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly']
function oauthFailure(type,status=502) {
  const hints = new Map([
    ['invalid_client','Vérifie GOOGLE_CLIENT_SECRET et le client Web associé dans Google Cloud.'],
    ['missing_secret','Configure GOOGLE_CLIENT_SECRET en production.'],
    ['invalid_grant','Autorisation expirée ou déjà utilisée. Relance la connexion.'],
    ['invalid_request','Vérifie les paramètres de la demande OAuth.'],
    ['redirect_uri_mismatch','Vérifie la redirection exacte vers '+callback],
    ['unauthorized_client','Vérifie le type et les autorisations du client Web.'],
    ['invalid_scope','Vérifie les autorisations Google Agenda.'],
    ['temporarily_unavailable','Google est temporairement indisponible. Réessaie plus tard.'],
    ['network_error','Connexion au service de jetons impossible. Réessaie plus tard.']
  ])
  const label=hints.has(type)?type:'token_exchange_failed'
  const hint=hints.get(type)||'Réponse inattendue du service de jetons Google.'
  throw new Response('Connexion Google interrompue • '+label+'\n\n'+hint+
    '\n\nRepars de '+host+'/oauth/start dans un nouvel onglet. Ne recharge pas cette page.',{
      status,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}
    })
}

async function token(env,params) {
  const secret=env.GOOGLE_CLIENT_SECRET?.trim()
  if(!secret) oauthFailure('missing_secret',503)
  const r=await fetch('https://oauth2.googleapis.com/token',{
    method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id,client_secret:secret,...params})
  }).catch(()=>oauthFailure('network_error'))
  const body=await r.json().catch(()=>null)
  if(!r.ok || !body?.access_token) {
    oauthFailure(body?.error,body?.error==='invalid_grant'?401:502)
  }
  return {...body,until:Date.now()+body.expires_in*1000}
}
async function oauth(req,env,url) {
  check(req.method==='GET',405)
  if(url.pathname==='/oauth/start') {
    const nonce=random()
    const state=await issue(env,'state',{nonce},600)
    const query=new URLSearchParams({client_id,state,redirect_uri:callback,response_type:'code',
      scope:['openid','email',...scopes].join(' '),access_type:'offline',prompt:'consent'})
    return new Response(null,{status:302,headers:{...headers,
      Location:'https://accounts.google.com/o/oauth2/v2/auth?'+query,
      'Set-Cookie':'__Host-study='+nonce+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=600'}})
  }
  check(url.pathname==='/oauth/callback',404)
  const q=url.searchParams
  const {data}=await lookup(env,'state',q.get('state'))
  check((req.headers.get('Cookie')||'').split(/; */).includes('__Host-study='+data.nonce),403)
  if(!q.get('code')) return reply({error:'Autorisation annulée'},400)
  const t=await token(env,{code:q.get('code'),grant_type:'authorization_code',redirect_uri:callback})
  if(!t.refresh_token || !scopes.every(s=>t.scope?.split(' ').includes(s)))
    return reply({error:'Autorise les deux accès Agenda puis recommence.'},403)
  const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
    headers:{Authorization:'Bearer '+t.access_token}
  })
  const user=await profile.json()
  if(!profile.ok || user.email_verified!==true || !user.email ||
    user.email.toLowerCase()!==env.OWNER_EMAIL.trim().toLowerCase())
    return reply({error:'Compte non autorisé'},403)
  const code=await issue(env,'pair',t,300)
  return new Response(`<!doctype html><meta charset="utf-8"><title>Planning</title>
    <h1>Associer ton planning</h1><p>Copie ce code dans ton widget personnel sous 5 minutes.</p>
    <input readonly size="48" value="${code}"><p>Ne partage jamais ce code. Ferme cet onglet après utilisation.</p>`,
    {headers:{...headers,'Content-Type':'text/html; charset=utf-8','Set-Cookie':'__Host-study=; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'}})
}

async function api(req,env,url) {
  const path=url.pathname
  if(path==='/pair' && req.method==='POST') {
    const {data}=await lookup(env,'pair',(await req.json()).code)
    return reply({session:await issue(env,'device',data,30*86400)})
  }
  const secret=req.headers.get('Authorization')?.match(/^Bearer ([\w-]+)$/)?.[1]
  const session=await lookup(env,'device',secret)
  if(path==='/widgets' || path==='/work') {
    const owner=(path==='/work'?'work:':'')+env.OWNER_EMAIL.trim().toLowerCase()
    if(req.method==='GET') {
      const row=await env.DB.prepare('SELECT revision,payload FROM widget_snapshots WHERE owner=?').bind(owner).first()
      return reply(row ? {revision:row.revision,values:JSON.parse(row.payload)} : {revision:0,values:{}})
    }
    check(req.method==='POST',405)
    const raw=await req.text()
    check(new TextEncoder().encode(raw).length<=1500000,413)
    let body
    try { body=JSON.parse(raw) } catch { check(false) }
    const {revision,values}=body || {}
    check(Number.isSafeInteger(revision) && revision>=0 && values && typeof values==='object' && !Array.isArray(values))
    for(const [key,value] of Object.entries(values)) {
      if(path==='/work') {
        check(/^(settings|[a-f0-9]{32})$/.test(key))
        check(value && typeof value==='object' && !Array.isArray(value))
        check(Number.isSafeInteger(value.version) && value.version>0)
        if(key!=='settings') {
          check(/^\d{4}-\d{2}-\d{2}$/.test(value.date))
          check([value.start,value.end].every(v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))
          check([0,15,30,45,60,75].includes(value.pause) && value.start<value.end)
        }
        continue
      }
      check(/^(courses|assignments|resources|navigation|student|custom-tips|player|schedule|schedule-settings)$/.test(key))
      check(typeof value==='string')
      if(key!=='student') {
        try { check(JSON.parse(value) instanceof Object) } catch { check(false) }
      }
    }
    const payload=JSON.stringify(values)
    const result=revision===0
      ? await env.DB.prepare('INSERT OR IGNORE INTO widget_snapshots VALUES (?,1,?)').bind(owner,payload).run()
      : await env.DB.prepare('UPDATE widget_snapshots SET revision=revision+1,payload=? WHERE owner=? AND revision=?').bind(payload,owner,revision).run()
    check(result.meta.changes,409)
    return reply({revision:revision+1})
  }
  if(path==='/logout' && req.method==='POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(session.id).run()
    return reply({ok:true})
  }
  return calendar(req,env,url,session)
}

async function calendar(req,env,url,{id,data}) {
  const path=url.pathname, method=req.method
  const list=path==='/users/me/calendarList'
  const metadata=path.match(/^\/calendars\/([^/]+)$/)
  const match=path.match(/^\/calendars\/([^/]+)\/events(?:\/([\w-]+))?$/)
  check((list || metadata) ? method==='GET' : match && (match[2]?['GET','DELETE','PATCH']:['GET','POST']).includes(method),404)
  if(metadata) check(!/[\/\\\x00-\x1f]/.test(decodeURIComponent(metadata[1])))
  if(match) check(!/[\/\\\x00-\x1f]/.test(decodeURIComponent(match[1])))
  const allowed=['eventLabelVersion','timeMin','timeMax','singleEvents','orderBy','showDeleted','timeZone','maxResults','pageToken','minAccessRole']
  for(const name of url.searchParams.keys()) check(allowed.includes(name))
  const body=['POST','PATCH'].includes(method)?await req.text():undefined
  if(body) {
    check(body.length<100000,413)
    const event=JSON.parse(body)
    check(Object.keys(event).every(k=>['id','summary','location','description','start','end','colorId','eventLabelId','recurrence'].includes(k)))
  }
  async function refresh() {
    const t=await token(env,{grant_type:'refresh_token',refresh_token:data.refresh_token})
    data={...t,refresh_token:t.refresh_token||data.refresh_token}
    const result=await env.DB.prepare("UPDATE sessions SET payload=? WHERE id=? AND expires>?")
      .bind(await vault(env,id,data),id,Date.now()).run()
    check(result.meta.changes,401)
  }
  if(metadata) {
    check(!url.search)
    url.searchParams.set('fields','labelProperties')
  }
  const send=()=>{
    const h=new Headers({'Content-Type':'application/json',Authorization:'Bearer '+data.access_token})
    if(req.headers.has('If-Match')) h.set('If-Match',req.headers.get('If-Match'))
    return fetch('https://www.googleapis.com/calendar/v3'+path+url.search,{method,headers:h,body,redirect:'manual'})
  }
  const expired=Date.now()+90000>=data.until
  if(expired) await refresh()
  let r=await send()
  if(r.status===401 && !expired) {await refresh();r=await send()}
  if(r.status>=300 && r.status<400) return reply({error:'Redirection refusée'},502)
  return new Response(r.body,{status:r.status,headers:{...headers,'Content-Type':'application/json'}})
}
