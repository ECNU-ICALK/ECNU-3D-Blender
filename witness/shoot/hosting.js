// SPDX-License-Identifier: MIT
// At the end of the film the student with the red shirt greets the viewer.
// Three successive right-arm poses are evaluated on the original body mesh,
// the viewer's left, independently of the eyes, breath and head rig.
;(()=>{
 const {figure}=extras,{sin,cos,PI}=Math
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
 const mix=(a,b,u)=>a+u*(b-a)
 window.hostMotion=friend=>{
   const model=friend.userData.motion
   const down=figure({...model,R:[-.245,-.079,.848],Rdir:[-.116,-.164,-.945]})
   const offer=figure({...model,R:[-.627,-.272,1.151],Rdir:[-.977,-.142,-.147]})
   const rig=friend.userData.rig,parts=[]
   for(const m of friend.children){
     const k=m.material.name.split(' · ')[1],start=rig[0][k]||0,end=rig[1][k]||0
     const p=m.geometry.attributes.position,n=m.geometry.attributes.normal
     const other=a=>a.getObjectByName(m.name).geometry.attributes
     const a=other(down),b=other(offer)
     if(a.position.count!==p.count||b.position.count!==p.count)throw Error('right-arm topology mismatch')
     parts.push({k,p,n,a,b,start,end,rest:p.array.slice()})
     m.frustumCulled=false
   }
   const jaw=friend.userData.mouthRig
   // Mean absolute amplitude of the trimmed invitation, sampled at 48 Hz.
   // Five-tap envelope [12,20,36,20,12] after power 0.64, normalized to p92.
   const amplitude='00123578876556899875321100000000000000000000000001369999977776546899998654444322111000000000000000000000000000000001124578764556667999999876655443344444332111000'
   function articulation(t){
     const u=(t-1.5+.026)*48,i=Math.floor(u)
     const at=n=>Number(amplitude[n]||0)
     return .00124*mix(at(i),at(i+1),u-i)
   }
   return t=>{
     const armUp=ease((t-.52)/.62)*(1-ease((t-5.53)/.9))
     const wave=ease((t-1.04)/.4)*(1-ease((t-3.22)/.71))
     const mouth=articulation(t)
     // Move two small steps to the student's left. The leading foot rises
     // first, takes the weight, and the other catches up before the next step.
     const steps=ease((t-4.82)/1.86)
     const turn=-.266-.513*ease((t-3.39)/3.15)-.034*sin(1.7*t)
     const lateral=1.058*steps
     const drop=.025*(cos(8*PI*steps)-1)
     friend.position.set(.296+lateral,-1.316+.075*steps,drop)
     friend.rotation.z=turn
     for(const {k,p,n,a,b,start,end,rest} of parts){
       if(k==='skin'){
         for(let i=0;i<jaw.weights.length;i++)p.array[(i+jaw.begin)*3+2]+=mouth*jaw.weights[i]
       }
       for(let j=start*3;j<end*3;j++){
         p.array[j]=mix(a.position.array[j],mix(b.position.array[j],p.array[j],wave),armUp)
         n.array[j]=mix(a.normal.array[j],mix(b.normal.array[j],n.array[j],wave),armUp)
       }
       for(let j=0;j<start*3;j+=3){
         const z=rest[j+2]
         if(z>.87)continue
         const f=2*steps,cycle=Math.floor(f),phase=f-cycle
         const lead=rest[j]>0,travel=phase*2-(lead?0:1)
         const planted=(cycle+ease(travel))*.5
         const lift=.064*sin(PI*Math.max(0,Math.min(1,travel)))**2
         const w=ease((.86-z)/.68)
         p.array[j]=rest[j]+(planted-steps)*1.058*w*cos(turn)
         p.array[j+1]=rest[j+1]-(planted-steps)*1.058*w*sin(turn)
         p.array[j+2]=z+(lift-drop)*w
       }
       p.needsUpdate=n.needsUpdate=true
     }
   }
 }
})()
