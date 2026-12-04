import * as T from "three";

export function mountAscent(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-5,5,5,-5,.1,100);
  scene.add(new T.HemisphereLight(0xe5edff,0x7d91a9,2.2));
  const key=new T.DirectionalLight(0xfff4df,3.4);
  key.position.set(-5,14,8); key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-10,right:10,top:12,bottom:-12,near:.1,far:40});
  key.shadow.normalBias=.035; scene.add(key,key.target);
  const stone=new T.MeshStandardMaterial({color:0xe5e9ee,roughness:.86});
  const trim=new T.MeshStandardMaterial({color:0x9cafd0,roughness:.8});
  const cloth=new T.MeshStandardMaterial({color:0x283d59,roughness:.95});
  const skin=new T.MeshStandardMaterial({color:0xb98f73,roughness:.9});
  const shoe=new T.MeshStandardMaterial({color:0x152336,roughness:.8});
  function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent:T.Object3D=scene){
    const o=new T.Mesh(g,m); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;
  }
  const rise=.24,run=.46,count=18;
  for(let i=0;i<count;i++){
    const h=(i+1)*rise;
    mesh(new T.BoxGeometry(2.5,h,run+.015),stone,0,h/2,i*run);
    mesh(new T.BoxGeometry(2.51,.035,.035),trim,0,h-.017,i*run-run/2);
  }
  mesh(new T.BoxGeometry(3.4,.28,2.4),stone,0,count*rise-.14,count*run+.7);
  // Three architectural apertures share the stair material and rhythm.
  for(const i of [4,10,16]){
    const y=(i+1)*rise,z=i*run;
    for(const x of [1.5,3.1]) mesh(new T.BoxGeometry(.12,2.35,.18),trim,x,y+1.175,z);
    mesh(new T.BoxGeometry(1.72,.12,.18),trim,2.3,y+2.29,z);
    mesh(new T.BoxGeometry(1.85,.15,1.15),stone,2.3,y-.075,z);
  }
  const person=new T.Group(); scene.add(person);
  mesh(new T.SphereGeometry(.22,24,16),cloth,0,.21,0,person).scale.set(1,1.55,.65);
  mesh(new T.SphereGeometry(.115,24,16),skin,0,.66,.015,person).scale.set(.85,1.18,.9);
  mesh(new T.CylinderGeometry(.06,.075,.13,16),skin,0,.51,0,person);
  mesh(new T.SphereGeometry(.113,24,16),shoe,0,.71,-.015,person).scale.set(.88,.55,.9);
  mesh(new T.BoxGeometry(.28,.37,.13),trim,0,.22,-.16,person);
  const limbs:T.Mesh[]=[];
  for(let i=0;i<8;i++) limbs.push(mesh(new T.CapsuleGeometry(i<4?.075:.045,1,5,12),cloth,0,0,0,person));
  const feet=[-1,1].map(()=>mesh(new T.BoxGeometry(.13,.085,.23),shoe,0,0,0,person));
  function bone(o:T.Mesh,a:T.Vector3,b:T.Vector3){
    o.position.copy(a).add(b).multiplyScalar(.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
    o.scale.y=a.distanceTo(b)/1.15;
  }
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  function draw(progress:number){
    const step=Math.min(count-1,Math.max(0,progress*(count-1)));
    const phase=step*Math.PI, swing=Math.sin(phase);
    person.position.set(0,(step+1)*rise+.82,step*run);
    for(let j=0;j<2;j++){
      const s=j===0?-1:1,x=s*.12;
      const stride=s*swing*.27;
      const hip=v(x,0,0), knee=v(x,-.38,stride*.55+.10);
      const foot=v(x,-.76+Math.max(0,s*Math.cos(phase))*.12,stride);
      bone(limbs[j*2],hip,knee); bone(limbs[j*2+1],knee,foot);
      feet[j].position.copy(foot).add(v(0,-.035,.045));
      const shoulder=v(s*.23,.39,0), elbow=v(s*.28,.14,-stride*.65), hand=v(s*.26,-.08,-stride);
      bone(limbs[4+j*2],shoulder,elbow); bone(limbs[5+j*2],elbow,hand);
    }
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    const aspect=w/h, span=6.6;
    camera.left=-span*aspect/2; camera.right=span*aspect/2; camera.top=span/2;camera.bottom=-span/2;
    camera.position.set(-8,5+person.position.y,person.position.z+10);
    camera.lookAt(.5,person.position.y-.4,person.position.z+.6);
    camera.updateProjectionMatrix();
    key.position.set(-5,person.position.y+9,person.position.z+5);
    key.target.position.copy(person.position);
    renderer.render(scene,camera);
  }
  return {draw,dispose(){scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();}});[stone,trim,cloth,skin,shoe].forEach(m=>m.dispose());renderer.dispose();}};
}
