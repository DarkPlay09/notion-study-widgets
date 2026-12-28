import {googleCalendar as api} from '../schedule/google-calendar.js'
const key='colruyt.loick.v1'
const $=id=>document.getElementById(id)
const status=text=>$('status').textContent=text
const read=()=>JSON.parse(localStorage.getItem(key)) || {values:{},pending:{}}
export const values=()=>read().values
let busy=false, again=false, redraw
function write(state){
    localStorage.setItem(key,JSON.stringify(state))
    redraw()
}
export function save(id,data,expected){
    const state=read()
    if((state.values[id]?.version||0)!==expected) throw Error('Cette fiche a changé. Ferme-la et ouvre-la à nouveau.')
    state.pending[id]??=expected
    state.values[id]={...data,version:expected+1,change:crypto.randomUUID()}
    write(state)
    status('Enregistrement…')
    sync()
}
async function agenda(id,item){
    const event={summary:'Colruyt · Service',start:{dateTime:item.date+'T'+item.start+':00',timeZone:'Europe/Brussels'},end:{dateTime:item.date+'T'+item.end+':00',timeZone:'Europe/Brussels'}}
    if(item.deleted || !item.google){
        try{await api.deleteEvent(item.eventId)}catch(e){if(![404,410].includes(e.status))throw e}
    }else{
        try{await api.createEvent({...event,id:item.eventId})}catch(e){
            if(e.status!==409)throw e
            await api.updateEvent(item.eventId,event)
        }
    }
}
async function post(remote){
    const response=await api.request('/work',{method:'POST',body:JSON.stringify(remote)})
    remote.revision=response.revision
}
async function sync(){
    if(busy){again=true;return}
    busy=true
    try{
        api.session=localStorage.getItem('notion-study-api.device.v1')
        $('pair').hidden=!!api.session
        if(!api.session)return status('Associe cet appareil pour accéder à ton planning.')
        const remote=await api.request('/work')
        const state=read(), conflicts=[], sent={}
        for(const [id,version] of Object.entries(state.pending)){
            const row=state.values[id]
            if(remote.values[id]?.change===row.change){sent[id]=row;continue}
            if((remote.values[id]?.version||0)!==version){conflicts.push(id);continue}
            sent[id]=remote.values[id]=row
        }
        if(Object.keys(sent).length)await post(remote)
        const latest=read()
        for(const [id,row] of Object.entries(sent)){
            if(latest.values[id]?.change===row.change)delete latest.pending[id]
            else if(id in latest.pending)latest.pending[id]=row.version
        }
        for(const [id,row] of Object.entries(remote.values)){
            if(!(id in latest.pending))latest.values[id]=row
        }
        if(JSON.stringify(latest)!==localStorage.getItem(key))write(latest)
        $('conflict').hidden=!conflicts.length
        if(conflicts.length){
            const id=conflicts[0], row=latest.values[id], server=remote.values[id]
            const box=$('conflict')
            const describe=r=>id==='settings'?'réglages':r.deleted?'supprimé':r.date+' '+r.start+'–'+r.end+' ('+r.pause+' min de pause)'
            box.replaceChildren('Deux modifications simultanées. ')
            for(const [title,choice] of [['Garder ici',row],['Garder serveur',server]]){
                const b=document.createElement('button')
                b.textContent=title+' · '+describe(choice)
                b.onclick=()=>{
                    const s=read()
                    if(s.values[id].change!==row.change)return sync()
                    s.values[id]=choice
                    if(choice===server)delete s.pending[id]
                    else{
                        s.pending[id]=server.version
                        s.values[id].version=server.version+1
                    }
                    write(s);sync()
                }
                box.append(b)
            }
        }
        for(const [id,row] of Object.entries(remote.values)){
            if(!row.outbox || conflicts.includes(id))continue
            await agenda(id,row)
            row.outbox=false
            await post(remote)
            const s=read()
            if(s.values[id]?.change===row.change){s.values[id]=row;write(s)}
        }
        status(conflicts.length?'Conflit à résoudre':Object.keys(read().pending).length?'Modifications en attente':'●  À jour · '+new Date().toLocaleTimeString('fr-BE',{hour:'2-digit',minute:'2-digit'}))
    }catch(e){
        if(!api.session)$('pair').hidden=false
        status(!navigator.onLine?'Hors connexion · reprise automatique':e.status===409?'Actualisation en cours…':'Nouvelle tentative automatique · '+e.message)
    }finally{
        busy=false
        if(again){again=false;setTimeout(sync,100)}
    }
}
export function start(render){
    redraw=render
    $('pair').onsubmit=async e=>{
        e.preventDefault()
        const input=e.target.querySelector('input')
        try{await api.connect(input.value.trim());input.value='';sync()}catch(e){status(e.message)}
    }
    window.addEventListener('storage',e=>{if(e.key===key)render()})
    window.addEventListener('online',sync)
    const refresh=()=>{if(!document.hidden){render();sync()}}
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('pageshow',refresh)
    setInterval(refresh,20000)
    refresh()
}
