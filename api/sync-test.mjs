import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import { defaults } from '../assets/defaults.js'

const source = readFileSync(new URL('../assets/sync.js',import.meta.url),'utf8')
    .replace(/^.*import .*$/gm,'')
let cloud = {revision:0,values:{}}
function device(student,pathname='/schedule/') {
    const data = new Map([['notion-study-api.device.v1','test'],['dark-academia-student',student]])
    const status = {addEventListener(){}}
    const context = {defaults,
        localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
        navigator:{locks:{request:(_,options,fn)=>fn(true)},onLine:true},
        document:{hidden:true,querySelector:()=>status,querySelectorAll:()=>[],addEventListener(){}},
        window:{addEventListener(){},dispatchEvent(){}},location:{pathname},Event,
        StorageEvent:class {},setInterval(){},confirm:()=>true,AbortSignal,GOOGLE_CONFIG:{apiUrl:''},
        async fetch(url,{body}) {
            if (!context.navigator.onLine) throw Error()
            if (body) {
                const {revision,values}=JSON.parse(body)
                assert.equal(revision,cloud.revision)
                cloud={revision:revision+1,values}
            }
            return Response.json(cloud)
        }
    }
    return {data,status,run:runInNewContext(source+'\nrun',context),net:context.navigator}
}
const pc=device('PC'), tablet=device('tablette')
await pc.run('init')
assert.equal(cloud.values.student,'PC')
assert.equal(Object.keys(cloud.values).length,9)
assert.deepEqual(JSON.parse(cloud.values.resources),defaults.resources)
assert.deepEqual(JSON.parse(cloud.values.navigation),defaults.navigation)
await tablet.run('pull')
assert.equal(JSON.parse(tablet.data.get('study.sync.backup.v1')).student,'tablette')
assert.equal(tablet.data.get('dark-academia-student'),'PC')
tablet.net.onLine=false
tablet.data.set('dark-academia-student','B')
await tablet.run('auto')
assert.equal(cloud.values.student,'PC')
pc.data.set('dark-academia-courses','[]')
await pc.run('auto')
tablet.net.onLine=true
await tablet.run('auto')
assert.equal(cloud.values.student,'B')
assert.equal(cloud.values.courses,'[]')
pc.data.set('dark-academia-student','C')
await pc.run('manual')
assert.match(pc.status.textContent,/Conflit/)
assert.equal(cloud.values.student,'B')
assert.equal(pc.data.get('dark-academia-student'),'C')
console.log('OK backup, offline, merge, conflict')

// Upgrade a partial PC snapshot and propagate edits from each device.
cloud={revision:1,values:{student:'PC',courses:'[]'}}
const old=device('PC')
old.data.set('dark-academia-courses','[]')
old.data.set('study.sync.base.v1',JSON.stringify(cloud.values))
await old.run('auto')
assert.equal(cloud.values.courses,'[]')
assert.equal(Object.keys(cloud.values).length,9)
const ipad=device('')
await ipad.run('pull')
for(const key of Object.keys(defaults)) {
    assert.equal(ipad.data.get('dark-academia-'+key),old.data.get('dark-academia-'+key))
}
ipad.data.set('dark-academia-resources','[]')
old.data.set('dark-academia-navigation','[]')
await ipad.run('auto')
await old.run('auto')
await ipad.run('auto')
assert.equal(old.data.get('dark-academia-resources'),'[]')
assert.equal(ipad.data.get('dark-academia-navigation'),'[]')
console.log('OK migration, all widgets, bidirectional resources and navigation')

const isolated=device('local','/widgets/courses/index.html')
delete isolated.net.locks
const key='dark-academia-courses'
cloud.values.courses=JSON.stringify([{name:'Test'}])
await isolated.run('auto')
assert.equal(isolated.data.get(key),cloud.values.courses)
assert.equal(isolated.data.get('dark-academia-student'),'local')
isolated.data.set(key,'[]')
await isolated.run('manual')
assert.equal(cloud.values.courses,'[]')
assert.equal(cloud.values.student,'PC')
const separate=device('other','/widgets/courses/')
separate.data.set(key,'[{"name":"Local"}]')
await separate.run('manual')
assert.match(separate.status.textContent,/différentes/)
assert.equal(separate.data.get(key),'[{"name":"Local"}]')
await separate.run('replace')
assert.equal(separate.data.get(key),'[]')
assert.ok([...separate.data.values()].includes('[{"name":"Local"}]'))
console.log('OK isolated courses, no locks, local conflict and backup')
