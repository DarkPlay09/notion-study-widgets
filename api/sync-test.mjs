import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'

const source = readFileSync(new URL('../assets/sync.js',import.meta.url),'utf8')
    .replace(/^.*import .*$/m,'')
let cloud = {revision:0,values:{}}
function device(student) {
    const data = new Map([['notion-study-api.device.v1','test'],['dark-academia-student',student]])
    const status = {}
    const context = {
        localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
        navigator:{locks:{request:(_,options,fn)=>fn(true)},onLine:true},
        document:{hidden:true,querySelector:()=>status,querySelectorAll:()=>[],addEventListener(){}},
        window:{addEventListener(){},dispatchEvent(){}},location:{pathname:'/schedule/'},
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
assert.deepEqual(cloud.values,{student:'PC'})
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
assert.deepEqual(cloud.values,{student:'B',courses:'[]'})
pc.data.set('dark-academia-student','C')
await pc.run('manual')
assert.match(pc.status.textContent,/Conflit/)
assert.equal(cloud.values.student,'B')
assert.equal(pc.data.get('dark-academia-student'),'C')
console.log('OK backup, offline, merge, conflict')
