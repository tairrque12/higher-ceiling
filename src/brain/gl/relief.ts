// Sulcal depth comes from the MRI surface. Long, fine contour lines belong
// to that anatomy even before any discovery particles arrive.
export const reliefVert = `
attribute float aSulc;
uniform vec4 uStory;
varying vec3 vNormal;
varying float vSulc;
varying float vY;
void main(){
  vY=position.y;
  vec3 p=position;
  vec2 d=(p.xy-vec2(.23,.49))*vec2(1.,1.24);
  float bank=exp(-5.3*dot(d,d))*smoothstep(-.06,.46,p.z)*(.32*uStory.z+.68*uStory.w);
  p+=normal*.14*bank;
  p.y+=bank*(.18+.09*cos(d.x*8.));
  vSulc=aSulc;
  vNormal=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
export const reliefFrag = `
uniform vec3 uInk;
uniform float uShow,uDark,uCut;
varying vec3 vNormal;
varying float vSulc;
varying float vY;
void main(){
  vec3 n=normalize(vNormal);
  float light=dot(n,normalize(vec3(-.36,.70,.59)))*.5+.5;
  float rim=pow(1.-abs(n.z),2.);
  float cut=smoothstep(-1.,6.,vSulc);
  float band=vSulc*.43;
  float line=1.-smoothstep(.025,.055+fwidth(band)*.72,abs(fract(band)-.5));
  float shade=mix(1.-light,light,uDark);
  float ink=.018+.12*shade+.10*cut+.075*rim+.12*line;
  float stem=smoothstep(uCut,uCut+.07,vY);
  if(stem<.01) discard;
  ink*=stem;
  gl_FragColor=vec4(uInk,uShow*mix(1.,.7,uDark)*ink);
}`;
