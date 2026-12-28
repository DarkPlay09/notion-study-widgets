import { GOOGLE_CONFIG } from '../widgets/schedule/config.js'
import { defaults } from './defaults.js'

const names = ['courses','assignments','resources','navigation','student','custom-tips','player','schedule','schedule-settings']
const prefix = 'dark-academia-'
const baseKey = 'study.sync.base.v1'
const backupKey = 'study.sync.backup.v1'
const status = document.querySelector('#device-status')
const coursePage = location.pathname.split('/').at(-2) === 'courses' && !!document.querySelector('#course-sync')
const courseBase = 'study.sync.courses.v1'
const courseStatus = document.querySelector('#course-status')
const pair = document.querySelector('#course-pair')
const replace = document.querySelector('#course-replace')
const read = () => Object.fromEntries(names.flatMap(name => {
    const value = localStorage.getItem(prefix + name)
    return value === null ? [] : [[name,value]]
}))

function report(message) {
    if (status) status.textContent = message
    if (coursePage && courseStatus) courseStatus.textContent = message
}

function download(data) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([data], {type:'application/json'}))
    link.download = 'notion-' + Date.now() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

async function sync(mode) {
    const base = JSON.parse(localStorage.getItem(baseKey))
    if (!base && mode === 'auto' && !coursePage) return
    const session = localStorage.getItem('notion-study-api.device.v1')
    if (coursePage) pair.hidden = Boolean(session)
    if (!session) return report('Associe Google Agenda sur cet appareil.')
    async function request(body) {
        const response = await fetch(GOOGLE_CONFIG.apiUrl + '/widgets', {
            method: body ? 'POST' : 'GET', redirect:'error',
            headers:{Authorization:'Bearer ' + session,'Content-Type':'application/json'},
            body: JSON.stringify(body), signal:AbortSignal.timeout?.(15000)
        })
        if (response.status === 401) {
            if (coursePage) pair.hidden = false
            throw Error('Reconnecte Google Agenda.')
        }
        if (response.status === 409) throw Error('Données modifiées ailleurs. Relance la synchronisation.')
        if (!response.ok) throw Error('Synchronisation impossible (' + response.status + ').')
        return response.json()
    }
    const remote = await request()
    const local = read()
    if (coursePage) {
        const key = prefix + 'courses'
        const previous = base ? base.courses : localStorage.getItem(courseBase)
        const server = remote.values.courses
        if (!remote.revision || !server) return report('Initialise les cours depuis le PC.')
        if (!Array.isArray(JSON.parse(server))) throw Error('Liste distante invalide.')
        let value = server
        if (local.courses !== undefined && local.courses !== server) {
            if (mode === 'replace') {
                localStorage.setItem(courseBase + '.backup.' + Date.now(),local.courses)
            } else if (previous !== local.courses) {
                if (previous !== server) {
                    replace.hidden = false
                    return report('Listes différentes. Tes cours locaux sont conservés. Serveur · ' + JSON.parse(server).length + ' cours.')
                }
                value = local.courses
                await request({revision:remote.revision,values:{...remote.values,courses:value}})
            }
        }
        if (session !== localStorage.getItem('notion-study-api.device.v1')) return
        if ((localStorage.getItem(key) ?? undefined) !== local.courses) return report('Modification en cours, nouvelle tentative au prochain cycle.')
        if (local.courses !== value) localStorage.setItem(key,value)
        if (base) localStorage.setItem(baseKey,JSON.stringify({...base,courses:value}))
        else localStorage.setItem(courseBase,value)
        replace.hidden = true
        window.dispatchEvent(new Event('study-courses'))
        return report(JSON.parse(value).length + ' cours synchronisés à ' + new Date().toLocaleTimeString('fr-BE'))
    }
    if (mode === 'init' && remote.revision) return report('Déjà initialisé. Utilise Récupérer ou Synchroniser.')
    if (!remote.revision && mode !== 'init') return report('Initialise d’abord depuis le PC.')
    if (!base && mode === 'manual') return report('Choisis Initialiser ou Récupérer.')
    if (mode === 'init' && !Object.keys(local).length) return report('Aucune donnée locale détectée ici.')
    const next = {...remote.values}
    if (mode === 'pull' || mode === 'init') {
        const backup = JSON.stringify(local)
        if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey,backup)
        if (mode === 'pull' && backup !== localStorage.getItem(backupKey)) {
            localStorage.setItem(backupKey + '.latest',backup)
        }
        if (mode === 'init') Object.assign(next,local)
    } else {
        for (const name of names) {
            if (local[name] === base[name] || local[name] === next[name]) continue
            if (next[name] !== base[name]) {
                return report('Conflit (' + name + '). Exporte tes données avant de récupérer la version serveur.')
            }
            if (local[name] === undefined) delete next[name]
            else next[name] = local[name]
        }
    }
    // Complete older snapshots without replacing saved lists, including intentionally empty ones.
    for (const [name,value] of Object.entries(defaults)) {
        next[name] ??= name === 'student' ? value : JSON.stringify(value)
    }
    if (JSON.stringify(next) !== JSON.stringify(remote.values)) {
        await request({revision:remote.revision,values:next})
    }
    if (localStorage.getItem('notion-study-api.device.v1') !== session) return
    const current = read()
    for (const name of names) {
        if (local[name] === next[name] || local[name] !== current[name]) continue
        const key = prefix + name
        if (next[name] === undefined) localStorage.removeItem(key)
        else localStorage.setItem(key,next[name])
        window.dispatchEvent(new StorageEvent('storage',{key,newValue:next[name] ?? null,storageArea:localStorage}))
    }
    localStorage.setItem(baseKey,JSON.stringify(next))
    const count = key => JSON.parse(next[key]).length
    report('Synchronisé à ' + new Date().toLocaleTimeString('fr-BE') +
        ' · Cours (' + count('courses') + ') · Devoirs (' + count('assignments') +
        ') · Ressources (' + count('resources') + ') · Navigation (' + count('navigation') +
        ') · Identifiant ' + (next.student ? 'enregistré' : 'vide') +
        ' · Conseils personnels (' + count('custom-tips') + ') · Préférences musicales · Planning local (' +
        count('schedule') + ') et réglages')
}

async function run(mode) {
    try {
        if (mode === 'export') return download(JSON.stringify(read(),null,2))
        if (mode === 'backup') {
            const original = localStorage.getItem(backupKey)
            if (!original) return report('Aucune sauvegarde disponible.')
            return download(JSON.stringify({initial:JSON.parse(original),latest:JSON.parse(localStorage.getItem(backupKey+'.latest'))},null,2))
        }
        if (navigator.locks?.request) {
            await navigator.locks.request('study.sync', {ifAvailable:mode==='auto' && !coursePage}, lock => lock && sync(mode))
        } else await sync(mode)
    } catch (error) {
        report(navigator.onLine ? error.message : 'Hors connexion. Modifications conservées ici.')
    }
}

const confirmation = document.querySelector('#device-confirm')
document.querySelector('#device-pull')?.addEventListener('click', () => { confirmation.hidden = false })
document.querySelector('#device-cancel')?.addEventListener('click', () => { confirmation.hidden = true })
document.querySelectorAll('[data-device]').forEach(button => {
    button.addEventListener('click', () => {
        confirmation.hidden = true
        run(button.dataset.device)
    })
})
const auto = () => { if (!document.hidden) run('auto') }
window.addEventListener('online',auto)
document.addEventListener('visibilitychange',auto)
setInterval(auto,30000)
let timer
window.addEventListener('study-save', () => {
    clearTimeout(timer)
    timer = setTimeout(auto,800)
})
const widget = location.pathname.split('/').at(-2)
const refreshKey = {courses:coursePage ? null : 'courses',student:'student',navigation:'navigation'}
if (coursePage) {
    document.querySelector('#course-sync').addEventListener('click', () => run('manual'))
    replace.addEventListener('click', () => run('replace'))
    pair.addEventListener('submit',async event => {
        event.preventDefault()
        const input = pair.querySelector('input')
        try {
            const {googleCalendar} = await import('../widgets/schedule/google-calendar.js')
            await googleCalendar.connect(input.value.trim())
            input.value = ''
            if (!googleCalendar.persistent) throw Error('Stockage indisponible dans cette vue.')
            await run('manual')
        } catch (error) { report(error.message) }
    })
    window.addEventListener('pageshow', event => { if (event.persisted) auto() })
}
window.addEventListener('storage', event => {
    if (refreshKey[widget] && event.key === prefix + refreshKey[widget]) location.reload()
})
auto()
