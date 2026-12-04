// A compact engraved plate for readers using the poster-only tier.
export function DiscoveryPlate({ step }: { step: number }) {
  const sites = [[155,128],[243,90],[271,155]];
  return (
    <div className="ld-discovery-plate" aria-hidden="true">
      <svg viewBox="0 0 400 325">
        {sites.slice(0,step+1).map(([x,y],i)=><g key={x}>
          {Array.from({length:68},(_,j)=>{
            const angle=j*2.39996, radius=2.7*Math.sqrt(j);
            return <circle key={j} cx={x+Math.cos(angle)*radius} cy={y+Math.sin(angle)*radius*.69} r={1+(j%3)*.35}/>;
          })}
          {i>0 && <path d={`M155 128 Q189 ${50+i*16} ${x} ${y}`}/>}
        </g>)}
        {step===3 && Array.from({length:8},(_,i)=><path key={i} className="ld-plate-crest" d={`M${240+i*7} ${146+i*2} Q${285+i*3} 112 268 40`}/>)}
      </svg>
    </div>
  );
}
