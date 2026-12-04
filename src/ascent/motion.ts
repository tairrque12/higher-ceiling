/** Pure scroll and gait math, independent of the renderer. */
export const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
export const smooth=(n:number)=>{const t=clamp01(n);return t*t*(3-2*t);};
export const RISE=.24, RUN=.46, STEPS=18;
export function chapterProgress(centers:number[], focus:number){
  if(centers.length!==3)return 0;
  const targets=[4/17,10/17,16/17];
  if(focus<=centers[0])return targets[0]*smooth(1-(centers[0]-focus)/Math.max(1,(centers[1]-centers[0])*.65));
  for(let i=0;i<2;i++){
    if(focus<=centers[i+1])return targets[i]+(targets[i+1]-targets[i])*smooth((focus-centers[i])/Math.max(1,centers[i+1]-centers[i]));
  }
  return targets[2]+(1-targets[2])*smooth((focus-centers[2])/Math.max(1,(centers[2]-centers[1])*.5));
}
/** Each foot remains planted on a tread until its swing phase. */
export function footPose(step:number,leg:number){
  const s=Math.max(0,Math.min(STEPS-1,step));
  const cycle=Math.floor((s+leg)/2);
  const base=cycle*2-leg;
  const t=(s-base)/2;
  const swing=clamp01((t-.5)*2);
  const from=Math.max(0,base),to=Math.min(STEPS-1,Math.max(0,base+2));
  const z=(from+(to-from)*smooth(swing))*RUN;
  const y=(from+1)*RISE+(to-from)*RISE*smooth(swing)+Math.sin(Math.PI*swing)*.19;
  return {y:y+.05,z};
}
