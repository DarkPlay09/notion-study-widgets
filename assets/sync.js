import { GOOGLE_CONFIG } from '../widgets/schedule/config.js'

const names = ['courses','assignments','resources','navigation','student','custom-tips','player','schedule','schedule-settings']
const prefix = 'dark-academia-'
const baseKey = 'study.sync.base.v1'
const backupKey = 'study.sync.backup.v1'
const status = document.querySelector('#device-status')
const read = () => Object.fromEntries(names.flatMap(name => {
    const value = localStorage.getItem(prefix + name)
    return value === null ? [] : [[name,value]]
}))

function report(message) {
    if (status) status.textContent = message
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
    if (!base && mode === 'auto') return
    const session = localStorage.getItem('notion-study-api.device.v1')
    if (!session) return report('Associe Google Agenda sur cet appareil.')
    async function request(body) {
        const response = await fetch(GOOGLE_CONFIG.apiUrl + '/widgets', {
            method: body ? 'POST' : 'GET', redirect:'error',
            headers:{Authorization:'Bearer ' + session,'Content-Type':'application/json'},
            body: JSON.stringify(body), signal:AbortSignal.timeout(15000)
        })
        if (response.status === 401) throw Error('Reconnecte Google Agenda.')
        if (response.status === 409) throw Error('Données modifiées ailleurs. Relance la synchronisation.')
        if (!response.ok) throw Error('Synchronisation impossible (' + response.status + ').')
        return response.json()
    }
    const remote = await request()
    const local = read()
    if (mode === 'init' && remote.revision) return report('Déjà initialisé. Utilise Récupérer ou Synchroniser.')
    if (!remote.revision && mode !== 'init') return report('Initialise d’abord depuis le PC.')
    if (!base && mode === 'manual') return report('Choisis Initialiser ou Récupérer.')
    if (mode === 'init' && !Object.keys(local).length) return report('Aucune donnée locale détectée ici.')
    const next = {...remote.values}
    if (mode === 'pull' || mode === 'init') {
        if (mode === 'pull' && !confirm('Remplacer les données locales par celles du serveur ? Une copie locale sera conservée.')) return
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
    report('Synchronisé à ' + new Date().toLocaleTimeString('fr-BE'))
}

async function run(mode) {
    try {
        if (mode === 'export') return download(JSON.stringify(read(),null,2))
        if (mode === 'backup') {
            const original = localStorage.getItem(backupKey)
            if (!original) return report('Aucune sauvegarde disponible.')
            return download(JSON.stringify({initial:JSON.parse(original),latest:JSON.parse(localStorage.getItem(backupKey+'.latest'))},null,2))
        }
        await navigator.locks.request('study.sync', {ifAvailable:mode==='auto'}, lock => lock && sync(mode))
    } catch (error) {
        report(navigator.onLine ? error.message : 'Hors connexion. Modifications conservées ici.')
    }
}

document.querySelectorAll('[data-device]').forEach(button => {
    button.addEventListener('click', () => run(button.dataset.device))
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
const refreshKey = {courses:'courses',student:'student',navigation:'navigation'}
window.addEventListener('storage', event => {
    if (refreshKey[widget] && event.key === prefix + refreshKey[widget]) location.reload()
})
auto()
