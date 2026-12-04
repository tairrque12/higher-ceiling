/** Visual storytelling only: these arbitrary cortical regions are not functional brain maps. */
export const clamp=(v:number)=>Math.min(1,Math.max(0,v));
export function ease(v:number){const t=clamp(v);return t*t*(3-2*t);}
export const DISCOVERY_BEATS=[
  {title:"See the work.",description:"A company visit lets you see the work.",signal:"A new possibility"},
  {title:"Understand the work.",description:"A job shadow lets you ask what it's actually like.",signal:"A new connection"},
  {title:"Discover your strengths.",description:"A hands-on workshop lets you find out what you can do.",signal:"A strength begins to emerge"},
] as const;
export type DiscoveryState={levels:[number,number,number,number];focus:number;growth:number;links:number};
export function discoveryState(beats:readonly number[],strength:number,selected=-1,hover=-1):DiscoveryState{
  const [a,b,c]=[0,1,2].map(i=>ease(beats[i]??0));
  const growth=ease(strength);
  const levels:[number,number,number,number]=[a*.8,b*.88,c*.95,0];
  const focus=selected>=0&&selected<3?selected:2;
  if(selected>=0&&selected<3)levels[selected]=1;
  if(hover>=0&&hover<3)levels[hover]=1;
  levels[focus]=Math.max(levels[focus],growth);
  return {levels,focus,growth,links:Math.min(a,b)*.65+Math.min(b,c)*.35};
}
let current:DiscoveryState={levels:[0,0,0,0],focus:2,growth:0,links:0};
export function discoveryVisual(){return current;}
export function setDiscoveryVisual(next:DiscoveryState){
  if(next.growth===current.growth&&next.focus===current.focus&&next.links===current.links&&next.levels.every((v,i)=>v===current.levels[i]))return;
  current=next;
  document.dispatchEvent(new CustomEvent("hc-discovery"));
}
