import { copy } from "@/copy";
import { DISCOVERY_BEATS } from "@/brain/discovery";

const neighbors = [[243,133],[271,118],[304,128],[326,150],[295,174],[258,183],[235,163]];

export function ExposureSequence() {
  return (
    <div className="exposure-track" data-step="0">
      <div className="exposure-panel">
        <div className="exposure-captions">
          <div className="exposure-intro">
            <p className="ld-eyebrow">{copy.exposure.eyebrow}</p>
            <h2 className="ld-h2" id="exposure-title">
              {copy.exposure.title}
            </h2>
          </div>
          {DISCOVERY_BEATS.map((beat,index)=>(
            <article key={beat.title} className="exposure-caption">
              <h3 className="ld-discovery-title">{beat.title}</h3>
              <p className="ld-discovery-description">{beat.description}</p>
              <div className="exposure-meter" aria-hidden="true">
                {DISCOVERY_BEATS.map((item,i)=><i key={item.title} data-filled={i<=index}/>)}
              </div>
            </article>
          ))}
        </div>
        <div className="exposure-art" aria-hidden="true">
          <svg viewBox="0 0 500 406">
            <g className="exposure-cluster">
              {neighbors.map(([x,y],i)=>(
                <g key={x} style={{transformOrigin:`${x}px ${y}px`}}>
                  <path d={`M${x} ${y} L${neighbors[(i+1)%neighbors.length].join(" ")} M${x} ${y} L278 151`}/>
                  <circle cx={x} cy={y} r={i%2===0?4:3}/>
                </g>
              ))}
            </g>
            <path className="exposure-link" pathLength="1" d="M195 184 Q237 148 278 151"/>
            <circle className="exposure-end" cx="278" cy="151" r="6"/>
            <g className="exposure-origin">
              <circle cx="195" cy="184" r="14" fill="none" stroke="currentColor" opacity=".6"/>
              <circle cx="195" cy="184" r="7"/>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
