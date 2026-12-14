import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frameAt,eras,starts,duration} from '../lesson/src/river/track.js'
const captions=JSON.parse(readFileSync('../lesson/src/river/bellLines.json'))
const cast=new Set(),years=new Set()
let prev=0
for(let i=0;i<duration*24;i++){
 const p=frameAt(i/24),h=p.hero
 for(const n of [p.x,p.y,p.z,p.pitch,p.yaw,p.fov,p.focus,h.x,h.y,h.heading,h.z,h.distance])assert(Number.isFinite(n))
 if(i)assert(Math.abs(h.distance-prev-1.27/24)<1e-8)
 assert(p.focus>0&&p.fov>10&&p.fov<90&&p.z>0)
 if(i<62)assert(!h.visible);else assert(h.visible)
 prev=h.distance
 cast.add(h.look);years.add(p.year)
}
assert.equal(years.size,7);assert.equal(cast.size,8)
assert.equal(frameAt(84).hero.look,2027);assert.equal(frameAt(84).year,2026)
for(const [i,t] of starts.entries()){
 assert.equal(frameAt(t).year,eras[i])
 if(i)assert.equal(frameAt(t-1/24).year,eras[i-1])
}
for(const t of [26,36,48,60,72]){
 const a=frameAt(t-1/24),b=frameAt(t)
 assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.11)
 assert.equal(a.hero.heading,b.hero.heading)
}
assert.equal(captions.length,21)
for(const [i,[s,e,l]] of captions.entries()){
 assert(s>=0&&e<=96&&e>s&&l.length)
 if(i)assert(captions[i-1][1]<=s)
}
assert.equal(captions[1][2],captions.at(-1)[2])
console.log('OK • 2304 frames, 7 eras, 8 looks, 5 continuous camera transitions, 21 cues')
