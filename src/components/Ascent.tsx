import { useEffect, useRef } from "react";
import { chapterProgress } from "../ascent/motion";

export function Ascent({hero=false}:{hero?:boolean}){
  const host=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const el=host.current, c=canvas.current;
    if(!el||!c)return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let disposed=false, frame=0, handle:Awaited<ReturnType<typeof import("../ascent/scene").mountAscent>>|undefined;
    let visible=false, loading=false, lastProgress=0;
    const paused=()=>reduce.matches||document.documentElement.classList.contains("rq-paused");
    const paint=()=>{
      frame=0;
      if(!handle||!visible)return;
      const section=el.closest(".ascent-journey");
      const chapters=Array.from(section?.querySelectorAll<HTMLElement>(".ascent-chapter")??[]);
      const centers=chapters.map(chapter=>{const b=chapter.getBoundingClientRect();return b.top+b.height/2;});
      const focus=window.innerHeight*.55;
      const p=hero?0:chapterProgress(centers,focus);
      if(!paused())lastProgress=p;
      if(section){
        const active=centers.reduce((best,center,i)=>Math.abs(center-focus)<Math.abs(centers[best]-focus)?i:best,0);
        chapters.forEach((chapter,i)=>chapter.toggleAttribute("data-active",i===active));
      }
      handle.draw(lastProgress);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(paint);};
    const start=async()=>{
      if(loading||handle||paused()||document.documentElement.dataset.tier==="C")return;
      loading=true;
      try{
        const {mountAscent}=await import("../ascent/scene");
        if(disposed||paused())return;
        handle=mountAscent(c);
        el.dataset.live="true"; schedule();
      }catch{delete el.dataset.live;}
      finally{loading=false;}
    };
    const observer=new IntersectionObserver(entries=>{
      visible=entries.some(e=>e.isIntersecting);
      if(visible){void start();schedule();}
    },{rootMargin:"100px"});
    observer.observe(el);
    const motion=new MutationObserver(()=>{if(visible){void start();schedule();}});
    motion.observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
    const onMotionChange=()=>{if(visible){void start();schedule();}};
    reduce.addEventListener("change",onMotionChange);
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    const resize=new ResizeObserver(schedule);resize.observe(el);
    const lost=(e:Event)=>{e.preventDefault();delete el.dataset.live;};
    c.addEventListener("webglcontextlost",lost);
    return()=>{disposed=true;observer.disconnect();motion.disconnect();resize.disconnect();reduce.removeEventListener("change",onMotionChange);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);c.removeEventListener("webglcontextlost",lost);cancelAnimationFrame(frame);handle?.dispose();};
  },[hero]);
  return <div className={"ascent-art"+(hero?" ascent-art-hero":"")} ref={host} aria-hidden="true">
    <svg className="ascent-poster" viewBox="0 0 640 620" xmlns="http://www.w3.org/2000/svg">
      {Array.from({length:15},(_,i)=>{
        const x=60+i*21,y=530-i*29;
        return <g key={i}><path d={`M${x} ${y} l150 0 56 -35 -150 0 Z`} fill="#e9edf4"/><path d={`M${x} ${y} h150 v29 h-150 Z`} fill="#b6c3d7"/><path d={`M${x+150} ${y} l56 -35 v29 l-56 35 Z`} fill="#899dbb"/></g>;
      })}
      <g fill="#33507f" transform="translate(253 320)"><ellipse cx="0" cy="-54" rx="10" ry="12"/><path d="M-13 -40 Q0 -47 13 -40 L17 -5 L-15 -5 Z"/><path d="M-12 -7 L-16 21 L-5 34 L4 29 L-4 17 L2 -5 M5 -5 L19 13 L18 28 L28 28 L29 10 L15 -9 M-13 -37 L-24 -15 L-18 -8 L-5 -30 M12 -37 L24 -20 L19 -13 L5 -30"/></g>
    </svg>
    <canvas ref={canvas}/>
  </div>;
}
