/** Visual storytelling only: these arbitrary cortical regions are not functional brain maps. */
export const clamp=(v:number)=>Math.min(1,Math.max(0,v));
export function ease(v:number){const t=clamp(v);return t*t*(3-2*t);}
export const DISCOVERY_BEATS=[
  {title:"See the work.",description:"Walk through a workplace and see what a team actually does all day."},
  {title:"Shadow the work.",description:"Spend time with someone doing the work. Ask how they got started and what their day is really like."},
  {title:"Try the work.",description:"Try a piece of the work yourself and notice what you want to get better at."},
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
