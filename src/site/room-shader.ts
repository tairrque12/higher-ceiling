/**
 * A room with a ceiling, lit only by what the ceiling lets in.
 *
 * Everything is solved per pixel instead of modelled: the ray meets one of five planes, sky light is
 * the analytic form factor of each opening, and sun is a straight line back up through the ceiling.
 * The letters on the wall are cast by the openings, not drawn on the wall.
 *
 * Space: x and y are CSS pixels as measured on the back wall (y down). z runs from the eye (0) to the
 * back wall (D), so a point projects to vp + (p - vp) * D / z and verticals stay vertical.
 */
export const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export const FRAGMENT = `
precision highp float;
uniform vec2 uRes;uniform float uDpr;
uniform vec4 uWall;uniform vec2 uVp;uniform float uD;
uniform vec4 uPanel[5];
uniform float uRoof;uniform float uFlat;uniform vec2 uSun;uniform vec4 uFig[2];
uniform sampler2D uType;uniform float uType0;
const vec3 SKY=vec3(.604,.847,1.);

float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 ramp(float t){
  vec3 c=mix(vec3(.23,.03,.11),vec3(.66,.12,.17),smoothstep(0.,.25,t));
  c=mix(c,vec3(.945,.31,.205),smoothstep(.2,.5,t));
  c=mix(c,vec3(1.,.56,.35),smoothstep(.48,.72,t));
  c=mix(c,vec3(1.,.80,.56),smoothstep(.7,.9,t));
  return mix(c,vec3(1.,.95,.81),smoothstep(.88,1.12,t));
}
vec3 sky(vec2 px){
  float y=px.y/uRes.y;
  vec3 c=mix(vec3(.20,.60,.98),SKY,smoothstep(-.1,.75,y));
  return mix(c,SKY,uFlat);
}
/* Panel i: x = near edge z, y = far edge z, z = how far it has slid open, w = word strength. */
vec2 span(float open){float m=(uWall.z-uWall.x)*.035;return vec2(uWall.z-m-(uWall.z-uWall.x-2.*m)*open,uWall.z-m);}
vec2 roofSpan(){float w=uWall.z-uWall.x;return vec2(uWall.x,uWall.x+w*uRoof);}
float box(float v,float a,float b,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v));}

float person(vec2 q,vec4 f){
  if(f.z<1.)return 0.;
  vec2 u=vec2((q.x-f.x)/f.z,(f.w-q.y)/f.z);
  float head=length((u-vec2(0.,.875))*vec2(1.,.85))-.062;
  vec2 b=abs(u-vec2(0.,.54))-vec2(.085,.20);
  float body=length(max(b,0.))+min(max(b.x,b.y),0.)-.05;
  vec2 l=abs(u-vec2(0.,.2))-vec2(.085,.22);
  float legs=length(max(l,0.))+min(max(l.x,l.y),0.);
  return 1.-smoothstep(-.012,.014,min(min(head,body),legs));
}
float sun(vec3 p,float words){
  float up=p.y-uWall.y;
  if(up<0.)return 0.;
  vec2 q=vec2(p.x+uSun.x*up,p.z-uSun.y*up);
  float s=.8+up*.004,v=0.;
  for(int i=0;i<5;i++){
    vec4 a=uPanel[i];
    if(a.z<=0.)continue;
    vec2 x=span(a.z);
    float o=box(q.x,x.x,x.y,s)*box(q.y,a.x,a.y,s);
    if(words>0.&&o>0.){
      vec2 f=span(1.);
      vec2 t=vec2((q.x-f.x)/(f.y-f.x),(a.y-q.y)/(a.y-a.x));
      float m=texture2D(uType,vec2(t.x,(float(i)+clamp(t.y,.02,.98))*.1)).a;
      o*=1.-m*a.w;
    }
    v=max(v,o);
  }
  if(uRoof>0.){vec2 x=roofSpan();v=max(v,box(q.x,x.x-4.,x.y,s)*step(q.y,uD+1.));}
  if(words>1.)for(int i=0;i<2;i++){
    vec4 f=uFig[i];float z=uType0*uD;
    if(p.z>z){float r=(p.z-z)/uSun.y;v*=1.-person(vec2(p.x+uSun.x*r,p.y-r),f)*.9;}
  }
  return v;
}
/* Sky light from one opening: exact for a strip across the room, trimmed for its real length. */
float strip(vec3 p,int face,vec2 x,float za,float zb){
  float up=max(p.y-uWall.y,1.);
  float a=za-p.z,b=zb-p.z;
  float ra=length(vec2(up,a)),rb=length(vec2(up,b)),f;
  if(face==0)f=.5*abs(up/rb-up/ra);
  else if(face==1)f=.5*(b/rb-a/ra);
  else f=(atan(b,up)-atan(a,up))/6.2832;
  float r2=up*up+a*b*.25+(a-b)*(a-b)*.1+400.;
  r2=max(r2,400.);
  float l=x.x-p.x,r=x.y-p.x;
  return f*.5*(r/sqrt(r*r+r2)-l/sqrt(l*l+r2));
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 d=px-uVp;
  float n=hash(gl_FragCoord.xy);
  float sw=1.,sy=1e5,sx=1e5;
  if(abs(d.y)>.01)sy=((d.y<0.?uWall.y:uWall.w)-uVp.y)/d.y;
  if(abs(d.x)>.01)sx=((d.x<0.?uWall.x:uWall.z)-uVp.x)/d.x;
  float s=min(sw,min(sy,sx));
  vec3 p=vec3(uVp+d*s,s*uD);
  float lit=0.;
  for(int i=0;i<5;i++)lit+=uPanel[i].z*(uPanel[i].y-uPanel[i].x)/uD;
  lit=min(1.,lit*1.5+uRoof);
  vec3 col;float L;
  if(sy<=min(sw,sx)&&d.y<0.){
    float th=(uWall.w-uWall.y)*.022;
    vec4 ap=vec4(0.);
    for(int i=0;i<5;i++){vec4 a=uPanel[i];vec2 x=span(a.z);if(p.z>a.x&&p.z<a.y&&p.x>x.x&&p.x<x.y&&a.z>0.)ap=vec4(x,a.xy);}
    vec2 rs=roofSpan();
    if(uRoof>0.&&p.x<rs.y)ap=vec4(rs.x-1e4,rs.y,-uD,uD);
    if(ap.y!=ap.x){
      float s2=(uWall.y-th-uVp.y)/d.y,sz=ap.w/uD,se=1e5;
      if(abs(d.x)>.01)se=((d.x<0.?ap.x:ap.y)-uVp.x)/d.x;
      float k=min(sz,se);
      if(k<s2){
        float h=clamp((k-s)/max(s2-s,1e-4),0.,1.);
        col=ramp(sz<se?.80+.2*h:.55+.25*h);
      }else col=sky(px);
    }else{
      float back=1.-(uD-p.z)/uD;
      L=.34+.10*back+lit*.18*back;
      vec2 f=span(1.);
      for(int i=0;i<5;i++){
        vec4 a=uPanel[i];
        float w=(uWall.z-uWall.x)*.93,e=1.2*p.z/uD;
        float in1=box(p.x,f.x,f.y,e)*box(p.z,a.x,a.y,e*2.);
        float edge=in1-box(p.x,f.x+2.,f.y-2.,e)*box(p.z,a.x+uD*.004,a.y-uD*.004,e*2.);
        L-=.10*max(edge,0.);
        if(p.z>a.x&&p.z<a.y){
          L+=.035;
          vec2 t=vec2((p.x-f.x)/w+a.z,(p.z-a.x)/(a.y-a.x));
          t.x=(t.x-.5)/.56+.5;
          if(t.x>0.&&t.x<1.){float m=texture2D(uType,vec2(t.x,(5.+float(i)+clamp(t.y,.02,.98))*.1)).a;L+=m*.52;}
        }
      }
      col=ramp(L);
    }
  }else{
    int face=s==sw?0:(sy<sx?1:2);
    float amb=face==0?.50:(face==1?.46:.36);
    float F=0.;
    for(int i=0;i<5;i++){vec4 a=uPanel[i];if(a.z>0.)F+=strip(p,face,span(a.z),a.x,a.y);}
    if(uRoof>0.)F=max(F,strip(p,face,roofSpan(),-uD,uD*.999));
    vec2 e=vec2(min(p.x-uWall.x,uWall.z-p.x),min(p.y-uWall.y,uWall.w-p.y))/(uWall.w-uWall.y);
    float ao=face==0?(1.-.22*exp(-e.x*7.))*(1.-.20*exp(-e.y*8.)):
             face==1?(1.-.25*exp(-(uD-p.z)/uD*9.))*(1.-.2*exp(-e.x*6.)):
                     (1.-.25*exp(-(uD-p.z)/uD*9.))*(1.-.2*exp(-e.y*6.));
    L=amb*ao*(.93+.28*lit)+F*.95*ao;
    float v=sun(p,face==1?2.:1.);
    L+=v*(face==0?.60:face==1?.46:.30)*(1.-.12*lit);
    L-=(sun(p,0.)-v)*(face==0?.10+.26*lit:.10);
    for(int i=0;i<2;i++){vec4 f=uFig[i];if(f.z>1.&&face==1){vec2 c=vec2((p.x-f.x)/(f.z*.17),(p.z-uType0*uD)/(f.z*.12));L*=1.-.45*exp(-dot(c,c));}}
    col=ramp(L);
  }
  /* Air: a short march for the shafts. */
  float air=0.;
  for(int i=0;i<8;i++){float t=mix(.42,1.,(float(i)+n)/8.)*s;air+=sun(vec3(uVp+d*t,t*uD),0.);}
  col+=vec3(1.,.72,.42)*air/8.*.13*(1.-uRoof)*(1.-uFlat);
  gl_FragColor=vec4(col+(n-.5)/200.,1.);
}`;
