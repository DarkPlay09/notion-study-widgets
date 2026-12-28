import {values,save,start} from './store.js'
const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const clock=new Intl.DateTimeFormat('fr-BE',{timeZone:'Europe/Brussels',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
function now(){
    const p=Object.fromEntries(clock.formatToParts(new Date()).map(x=>[x.type,x.value]))
    return new Date(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)
}
const asDate=s=>new Date(s+'T12:00')
const fmt=(d,opts)=>d.toLocaleDateString('fr-BE',opts)
const euros=n=>n.toLocaleString('fr-BE',{style:'currency',currency:'EUR'})
const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
const duration=r=>minutes(r.end)-minutes(r.start)-r.pause
const total=rows=>rows.reduce((n,r)=>n+duration(r),0)
const pay=rows=>rows.reduce((n,r)=>n+duration(r)*r.rate/60,0)
const hours=n=>Math.floor(n/60)+' h '+(n%60?pad(n%60):'')
let selected=iso(now()),editing,version,settingsVersion,settingsYear
const month=()=>selected.slice(0,7)
const pref=()=>values().settings||{rate:14.8}
const shifts=()=>Object.entries(values()).filter(([k,r])=>k!=='settings'&&!r.deleted).map(([id,r])=>({...r,id})).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
const bar=(n,max,gold=false)=>'<div class="bar '+(gold?'gold':'')+'"><div style="width:'+Math.min(100,max?100*n/max:0)+'%"></div></div>'
const line=(a,b)=>'<div class="line"><span>'+a+'</span><span>'+b+'</span></div>'
const label=d=>fmt(asDate(d),{weekday:'short',day:'numeric',month:'short'})
function render(){
    const today=now(), date=asDate(selected), y=date.getFullYear(),m=date.getMonth()
    const rows=shifts(), current=rows.filter(r=>r.date.startsWith(month()))
    const completed=current.filter(r=>new Date(r.date+'T'+r.end)<=today)
    const monday=asDate(selected)
    monday.setDate(monday.getDate()-(monday.getDay()+6)%7)
    const sunday=new Date(monday);sunday.setDate(monday.getDate()+6)
    const week=rows.filter(r=>r.date>=iso(monday)&&r.date<=iso(sunday))
    const payday=new Date(today.getFullYear(),today.getMonth()+(today.getDate()>27?1:0),today.getDate()<=13||today.getDate()>27?13:27)
    $('month').textContent=fmt(date,{month:'long',year:'numeric'})
    const card=(a,b,c)=>'<section><small>'+a+'</small><strong>'+b+'</strong><span class="muted">'+c+'</span></section>'
    $('stats').innerHTML=card('BRUT ESTIMÉ',euros(pay(current)),euros(pay(completed))+' · services terminés')+
        card('HEURES DU MOIS',hours(total(current)),hours(total(completed))+' effectuées · '+current.length+' services')+
        card('PROCHAINE PAIE',fmt(payday,{day:'numeric',month:'long'}),'Le 13 et le 27 du mois')
    const upcoming=rows.find(r=>new Date(r.date+'T'+r.end)>today)
    let intro='<small>PROCHAIN SERVICE</small><strong>À planifier</strong><span>Ajoute ton premier horaire avec ＋ Service.</span>'
    if(upcoming){
        const delta=Math.ceil((new Date(upcoming.date+'T'+upcoming.start)-today)/60000)
        intro='<small>'+(delta>0?'PROCHAIN SERVICE':'EN SERVICE')+'</small><strong>'+upcoming.start+' – '+upcoming.end+'</strong>'+label(upcoming.date)+' · '+(delta>0?'dans '+(delta>=1440?Math.floor(delta/1440)+' j ': '')+hours(delta%1440):'fin à '+upcoming.end)
    }
    $('upcoming').innerHTML=intro
    const calendar=$('calendar')
    calendar.innerHTML=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(d=>'<span>'+d+'</span>').join('')
    for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
        const d=month()+'-'+pad(i),day=current.filter(r=>r.date===d)
        const b=document.createElement('button')
        if(i===1)b.style.gridColumn=(new Date(y,m,1).getDay()+6)%7+1
        b.className=[day.length?'shift':'',d===selected?'selected':'',d===iso(today)?'now':''].join(' ')
        b.innerHTML=i+([13,27].includes(i)?'<i>◆</i>':'')+(day.length?'<b>'+day[0].start+(day.length>1?' +':'')+'</b>':'')
        b.setAttribute('aria-label',label(d)+' · '+day.length+' service(s)')
        b.onclick=()=>{selected=d;render()}
        calendar.append(b)
    }
    $('day').textContent=label(selected)
    $('list').innerHTML='<p>Semaine du '+label(iso(monday))+' · '+hours(total(week))+' · '+euros(pay(week))+'</p>'
    const list=current.filter(r=>r.date===selected)
    if(!list.length)$('list').insertAdjacentHTML('beforeend','<p>Aucun service ce jour.</p>')
    for(const row of list){
        const b=document.createElement('button');b.className='line'
        b.textContent=row.start+' – '+row.end+' · '+hours(duration(row))+' · '+euros(pay([row]))+(row.outbox?' · Agenda en attente':row.google?' · Agenda':'')+'  ›'
        b.onclick=()=>open(row);$('list').append(b)
    }
    const p=pref(),annual=p.years?.[y]||{},used=total(rows.filter(r=>r.date.startsWith(y+'-')))/60+(annual.used||0)
    $('targets').innerHTML=(p.goal?line('Objectif mensuel',euros(p.goal))+bar(pay(current),p.goal):'<p>Définis un objectif mensuel en euros.</p>')+
        (annual.quota?line('Solde étudiant '+y,((annual.quota-used).toFixed(2))+' h')+bar(used,annual.quota,true):'<p>Contingent étudiant '+y+' à renseigner.</p>')+
        '<p>'+euros(p.rate)+' / heure · pauses déduites</p>'
    const months=Array.from({length:6},(_,i)=>new Date(y,m-i,1))
    const amounts=months.map(d=>pay(rows.filter(r=>r.date.startsWith(iso(d).slice(0,7)))))
    $('history').innerHTML=months.map((d,i)=>line(fmt(d,{month:'short',year:'2-digit'}),euros(amounts[i]))+bar(amounts[i],Math.max(...amounts))).join('')
}
const form=$('edit'), fields=form.elements
function draft(){
    return {date:fields.date.value,start:fields.start.value,end:fields.end.value,rate:+fields.rate.value,pause:+fields.lunch.value+(fields.short.checked?15:0),google:fields.google.checked}
}
function estimate(){
    const r=draft()
    $('estimate').textContent=duration(r)>0?hours(duration(r))+' travaillées · '+euros(pay([r]))+' brut estimé':'Vérifie les heures et la pause.'
}
function open(row){
    editing=row;version=row?.version||0
    $('title').textContent=row?'Modifier le service':'Nouveau service'
    fields.date.value=row?.date||selected
    fields.start.value=row?.start||'09:00';fields.end.value=row?.end||'17:00'
    fields.short.checked=row?.pause%30===15
    fields.lunch.value=Math.floor((row?.pause||0)/30)*30
    fields.rate.value=row?.rate||pref().rate
    fields.google.checked=row?.google??true
    $('remove').hidden=!row;$('remove').textContent='Supprimer ce service'
    estimate();$('editor').showModal()
}
form.oninput=estimate
function commit(deleted){
    const row=deleted?{...editing,deleted}:draft()
    if(!deleted&&duration(row)<=0)return estimate()
    if(!deleted&&shifts().some(r=>r.id!==editing?.id&&r.date===row.date&&r.start<row.end&&row.start<r.end)){
        $('estimate').textContent='Un autre service occupe déjà ce créneau.';return
    }
    const uuid=()=>crypto.randomUUID().replaceAll('-','')
    const id=editing?.id||uuid()
    row.eventId=row.google&&!editing?.google?uuid():editing?.eventId
    row.outbox=!!(row.google||editing?.google||editing?.outbox)
    try{save(id,row,version);selected=row.date;$('editor').close();render()}catch(e){$('estimate').textContent=e.message}
}
form.onsubmit=e=>{e.preventDefault();commit(false)}
$('remove').onclick=e=>{if(e.target.textContent.startsWith('Confirmer'))commit(true);else e.target.textContent='Confirmer la suppression'}
$('newDay').onclick=$('add').onclick=()=>open()
$('today').onclick=()=>{selected=iso(now());render()}
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{const d=asDate(selected);d.setDate(1);d.setMonth(d.getMonth()+n);selected=iso(d);render()}
for(const b of document.querySelectorAll('.cancel'))b.onclick=()=>b.closest('dialog').close()
const opts=$('options').elements
$('settings').onclick=()=>{
    const p=pref();settingsVersion=p.version||0;settingsYear=selected.slice(0,4)
    $('quotaLabel').firstChild.textContent='Contingent '+settingsYear+' (heures)'
    opts.rate.value=p.rate;opts.goal.value=p.goal||''
    opts.quota.value=p.years?.[settingsYear]?.quota||'';opts.used.value=p.years?.[settingsYear]?.used||0
    $('prefs').showModal()
}
$('options').onsubmit=e=>{
    e.preventDefault()
    try{
        save('settings',{rate:+opts.rate.value,goal:+opts.goal.value,years:{...pref().years,[settingsYear]:{quota:+opts.quota.value,used:+opts.used.value}}},settingsVersion)
        $('prefs').close()
    }catch(error){$('prefs').querySelector('p').textContent=error.message}
}
start(render)
