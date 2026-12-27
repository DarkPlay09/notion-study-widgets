import assert from 'node:assert/strict'
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
globalThis.fetch=async url=>Response.json(url.endsWith('/pair')?{session:'mock'}:{items:[]})
const load=async i=>(await import('../widgets/schedule/google-calendar.js?'+i)).googleCalendar
const first=await load(1)
await first.connect('y'.repeat(43))
const restored=await load(2)
assert.ok(restored.isConnected())
assert.deepEqual(await restored.listCalendars(),[])
await restored.disconnect()
assert.ok(!(await load(3)).isConnected())
console.log('OK session restore and logout')
