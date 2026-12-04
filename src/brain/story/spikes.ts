import { Vector3 } from "three";
import { discoveryVisual } from "@/brain/discovery";
import type { FrameContext, StageHandle } from "@/brain/gl/mount";
const v=new Vector3();
const ns="http://www.w3.org/2000/svg";
export function mountSpikes(svg:SVGSVGElement,handle:StageHandle):()=>void{
  const links=Array.from({length:3},()=>document.createElementNS(ns,"path"));
  links.forEach(path=>path.setAttribute("pathLength","1"));
  const points=Array.from({length:3},()=>document.createElementNS(ns,"circle"));
  const ring=document.createElementNS(ns,"circle");
  const trail=document.createElementNS(ns,"path");
  const label=document.createElementNS(ns,"text");label.setAttribute("class","ld-strength-label");label.textContent="Emerging strength";
  ring.setAttribute("class","ld-strength-ring");trail.setAttribute("class","ld-strength-trail");
  svg.append(...links,...points,ring,trail,label);
  const off=handle.onFrame((ctx:FrameContext)=>{
    const state=discoveryVisual();
    svg.setAttribute("viewBox",`0 0 ${ctx.width} ${ctx.height}`);
    const projected=handle.anchors.slice(0,3).map(a=>{
      v.set(...a).applyMatrix4(ctx.world).project(ctx.camera);
      return {x:(v.x+1)*ctx.width/2,y:(1-v.y)*ctx.height/2,visible:v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1};
    });
    points.forEach((dot,i)=>{
      const p=projected[i];const active=Boolean(p?.visible)&&state.levels[i]>.02;
      dot.style.opacity=active?String(state.levels[i]*.8):"0";
      if(p){dot.setAttribute("cx",String(p.x));dot.setAttribute("cy",String(p.y));dot.setAttribute("r",String(2.5+state.levels[i]*2));}
    });
    [[0,1],[1,2],[0,2]].forEach(([a,b],i)=>{
      const p=projected[a],q=projected[b],path=links[i];
      const amount=Math.min(state.levels[a],state.levels[b])*state.links;
      path.style.strokeDasharray="1";path.style.strokeDashoffset=String(1-amount);
      path.style.opacity=p?.visible&&q?.visible?String(amount*.8):"0";
      if(p&&q){const dx=q.x-p.x,dy=q.y-p.y;path.setAttribute("d",`M${p.x} ${p.y} Q${(p.x+q.x)/2-dy*.16} ${(p.y+q.y)/2+dx*.16} ${q.x} ${q.y}`);}
    });
    const base=handle.anchors[2];
    v.set(base[0]*.8,1.14,base[2]+.06).applyMatrix4(ctx.world).project(ctx.camera);
    const x=(v.x+1)*ctx.width/2,y=(1-v.y)*ctx.height/2;
    const g=state.growth, endX=Math.min(ctx.width-67,x+72);
    ring.style.opacity="0";
    trail.style.opacity=String(g);
    trail.setAttribute("d",`M${x} ${y} l12 -16 H${endX}`);
    label.style.opacity=String(Math.max(0,(g-.55)*2));
    label.setAttribute("x",String(endX));
    label.setAttribute("y",String(y-23));
    label.setAttribute("text-anchor","middle");

  });
  return ()=>{off();svg.replaceChildren();};
}
