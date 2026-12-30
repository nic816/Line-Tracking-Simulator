"use strict";

// World axes are X (forward at reset), Y (up), Z (right). One unit is one mm.
function createTable(el) {
  const T = THREE, renderer = new T.WebGLRenderer({canvas:el, antialias:true, alpha:false});
  const materials = new Map(); const scene = new T.Scene(), camera = new T.PerspectiveCamera(36,1,1,6000);
  const bot = new T.Group();
  scene.add(bot);
  scene.background = new T.Color(0x263d42);
  scene.add(new T.HemisphereLight(0xfffcf6,0xb3c6d6,1.85));
  const key = new T.DirectionalLight(0xfff5df,2.15);
  key.position.set(340,610,-360);
  scene.add(key);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-132,right:132,top:132,bottom:-132,near:500,far:1050});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.0004;
  key.shadow.normalBias=.35;
  scene.add(key.target);
  plane(scene,new T.ShadowMaterial({opacity:.23}),0,.1,0,800,580).receiveShadow=true;
  const rim = new T.DirectionalLight(0xd8faff,1);
  rim.position.set(-280,200,390);
  scene.add(rim);
  const ink=0x20272e, tyre=0x14181d, aqua=0x00b6d6, yellow=0xffbc00, white=0xf5f6f7;

  function mesh(parent,geo,col,x,y,z) {
    if(!materials.has(col)) materials.set(col,typeof col==="number"?
      new T.MeshStandardMaterial({color:col,roughness:.53}):col);
    const m=new T.Mesh(geo,materials.get(col));
    m.position.set(x,y,z);
    if(parent!==scene && !m.material.transparent) {m.castShadow=true;m.receiveShadow=true;}
    parent.add(m);
    return m;
  }
  function box(parent,col,x,y,z,w,h,d,r=0) {
    if(!r) return mesh(parent,new T.BoxGeometry(w,h,d),col,x,y,z);
    const a=w/2-r,b=d/2-r,s=new T.Shape();
    s.moveTo(-a,-d/2);
    s.lineTo(a,-d/2); s.quadraticCurveTo(w/2,-d/2,w/2,-b);
    s.lineTo(w/2,b); s.quadraticCurveTo(w/2,d/2,a,d/2);
    s.lineTo(-a,d/2); s.quadraticCurveTo(-w/2,d/2,-w/2,b);
    s.lineTo(-w/2,-b); s.quadraticCurveTo(-w/2,-d/2,-a,-d/2);
    const bevel=Math.min(.65,h/4);
    const g=new T.ExtrudeGeometry(s,{depth:h-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:4});
    g.center(); g.rotateX(-Math.PI/2);
    return mesh(parent,g,col,x,y,z);
  }
  function disc(parent,col,x,y,z,r,h,side=false) {
    const m=mesh(parent,new T.CylinderGeometry(r,r,h,32),col,x,y,z);
    if(side) m.rotation.x=Math.PI/2;
    return m;
  }
  function texture(w,h) {
    const canvas=document.createElement("canvas");
    canvas.width=w; canvas.height=h;
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return {map,c:canvas.getContext("2d")};
  }
  function plane(parent,mat,x,y,z,w,h) {
    const m=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
    m.rotation.x=-Math.PI/2;
    return m;
  }
  const floor=texture(512,512);
  const f=floor.c;
  f.fillStyle="#31464c"; f.fillRect(0,0,512,512);
  f.strokeStyle="#40565b"; f.lineWidth=2;
  for(let i=0;i<512;i+=64) {
    f.beginPath(); f.moveTo(i,0);f.lineTo(i,512);f.moveTo(0,i);f.lineTo(512,i);f.stroke();
  }
  floor.map.wrapS=floor.map.wrapT=T.RepeatWrapping;
  floor.map.repeat.set(16,16);
  plane(scene,new T.MeshBasicMaterial({map:floor.map}),0,-30,0,6400,6400);
  box(scene,ink,0,-17,0,816,24,596,11);
  box(scene,0x25a77f,0,-7,0,816,5,596,11);
  box(scene,0xcbd9d7,0,-3,0,816,5,596,11);
  const mat=texture(2400,1740);
  plane(scene,new T.MeshBasicMaterial({map:mat.map}),0,0,0,800,580);
  let lastPath;
  function paint() {
    const c=mat.c;
    c.setTransform(3,0,0,3,1200,870);
    c.fillStyle="#fafaf7"; c.fillRect(-400,-290,800,580);
    c.fillStyle="#cdd7d5";
    for(let x=-375;x<=375;x+=25) for(let y=-275;y<=275;y+=25)
      c.fillRect(x-.65,y-.65,1.3,1.3);
    for(const sx of [-1,1]) for(const sy of [-1,1]){
      c.save();c.scale(sx,sy);
      c.fillStyle="#29856b"; c.fillRect(344,268,36,4);c.fillRect(376,236,4,36);
      c.restore();
    }
    c.strokeStyle="#17191d"; c.lineWidth=22;
    c.beginPath(); path.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));
    c.closePath();c.stroke();
    c.save();c.rotate(Math.PI);
    c.fillStyle="#50716a";c.font="bold 11px sans-serif";c.textAlign="center";
    c.fillText("S P I K E    /    L I N E    L A B",0,270);c.restore();
    mat.map.needsUpdate=true;
    lastPath=path;
  }
  const shade=texture(128,128);
  const grad=shade.c.createRadialGradient(64,64,12,64,64,64);
  grad.addColorStop(0,"#081325bc");grad.addColorStop(.6,"#08132562");grad.addColorStop(1,"#08132500");
  shade.c.fillStyle=grad;shade.c.fillRect(0,0,128,128);
  const shadow=new T.MeshBasicMaterial({map:shade.map,transparent:true,depthWrite:false});
  plane(bot,shadow,-6,.65,4,133,195);
  box(bot,ink,0,16,0,46,7,106,3);
  box(bot,yellow,-4,32,0,40,27,68,4);
  box(bot,white,-4,47,0,40,5,68,4);
  box(bot,0xc5cdd2,-4,50,0,23,1,24,2);
  const led=new T.MeshBasicMaterial({color:0x26dfae});
  for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++)
    box(bot,i===1-Math.abs(j)||(!j&&i<1)?led:0x97a6aa,-4+4*i,50.8,4*j,3,.65,3,.5);
  disc(bot,yellow,-4,50,21,5.5,1.8);
  disc(bot,white,-4,51,21,3.6,1);
  disc(bot,ink,-4,50,-21,3.7,1.8);
  const wheels=[];
  for(const side of [-1,1]) {
    const z=side*56;
    box(bot,aqua,-7,29,side*41,34,26,14,2);
    box(bot,white,7,29,side*41,14,25,15,2);
    plane(bot,shadow,0,.8,z,73,32);
    const wheel=new T.Group();
    wheel.position.set(0,30,z); bot.add(wheel); wheels.push(wheel);
    disc(wheel,tyre,0,0,0,29.7,15,true);
    for(let i=0;i<36;i++) {
      const a=i*Math.PI/18;
      box(wheel,0x24292d,29.5*Math.cos(a),29.5*Math.sin(a),0,1,3.8,14).rotation.z=a;
    }
    const face=side*7.7;
    disc(wheel,0x879299,0,0,face,23,1,true);
    disc(wheel,ink,0,0,face*1.08,21,1,true);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      box(wheel,0xbfc7ca,13*Math.cos(a),13*Math.sin(a),face*1.2,18,2,2).rotation.z=a+.12;
    }
    disc(wheel,0xadb7bd,0,0,face*1.27,7,3,true);
    disc(wheel,ink,0,0,face*1.52,3,1,true);
    box(bot,ink,-9,12,z*.75,62,6,6,2);
    for(const x of [-37,37]) {
      box(bot,ink,x*.83,12,side*36,19,6,5,2);
      box(bot,ink,x,9,side*36,6,8,5,2);
      disc(bot,ink,x,6,side*42,6,7,true);
      disc(bot,0x78818a,x,6,side*42,2.8,8,true);
    }
    for(let row=0;row<3;row++){
      const port=disc(bot,0xa16c00,16.7,25+row*7,side*25,2.7,1);
      port.rotation.z=Math.PI/2;
      disc(bot,ink,17.3,25+row*7,side*25,1.85,.6).rotation.z=Math.PI/2;
    }
    for(const x of [-15,-2,11]) box(bot,ink,x,43,34*side,8,4,2);
  }
  for(const x of [-21,13]) {
    box(bot,ink,x,52,0,6,5,89,2.9);
    for(let j=-7;j<=7;j++) {
      disc(bot,0x48525c,x,54.65,j*5.9,2.25,.55);
      disc(bot,Math.abs(j)===6?0x0078d8:0x0b1014,x,55,j*5.9,1.65,.28);
    }
  }
  for(let z=-1;z<=1;z++) {
    box(bot,0x879399,16.6,45,z*12,1.6,6,10);
    box(bot,ink,17.6,45,z*12,1,4,8);
  }
  box(bot,ink,23,19,0,6,7,94,2);
  const bank=new T.Group(); bot.add(bank);
  let count=0;
  function mount() {
    const offsets=sensorOffsets();
    if(count===offsets.length)return;
    count=offsets.length;
    bank.traverse(o=>o.geometry?.dispose());
    bank.clear();
    box(bank,ink,24,14,0,6,5,Math.max(50,count*15),2);
    offsets.forEach((off,i)=>{
      const z=-off,side=Math.sign(z),color=i<count/2?0x198ca9:0xf47620;
      const width=count===2?17:12;
      box(bank,white,32,14,z,18,16,width,2);
      box(bank,aqua,32,23,z,18,4,width,2);
      box(bank,color,38,25,z,6,2,width,1);
      for(const y of [10,17]){
        disc(bank,0x9faeb4,41.7,y,z,2.7,1).rotation.z=Math.PI/2;
        disc(bank,ink,42.3,y,z,1.8,.6).rotation.z=Math.PI/2;
      }
      disc(bank,ink,32,5,z,5,3);
      disc(bank,color,32,2,z,4,.8);
      if(count===2){
        const curve=new T.CatmullRomCurve3([[32,25,z],[34,34,z],[30,43,side*25],[21,46,side*35],[12,43,side*35]].map(p=>new T.Vector3(...p)));
        mesh(bank,new T.TubeGeometry(curve,20,1.35,8,false),ink,0,0,0);
      }
    });
  }
  const trailGeo=new T.BufferGeometry(), points=new T.BufferAttribute(new Float32Array(5000*3),3);
  trailGeo.setAttribute("position",points);
  const trail=new T.Line(trailGeo,new T.LineBasicMaterial({color:0x12bd76}));
  trail.frustumCulled=false;scene.add(trail);
  let yaw=.25,pitch=.96,zoom=1,follow=false,spin=[0,0],size="";
  function render() {
    if(lastPath!==path)paint();
    mount();
    key.position.set(sim.x+340,610,sim.y-360);
    key.target.position.set(sim.x,0,sim.y);
    bot.position.set(sim.x,0,sim.y);
    bot.rotation.y=-sim.angle;
    wheels.forEach((w,i)=>w.rotation.z=-spin[i]);
    sim.trail.forEach((p,i)=>points.setXYZ(i,p.x,.4,p.y));
    points.needsUpdate=true;
    trailGeo.setDrawRange(0,sim.trail.length);
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    if(size!==w+"x"+h){
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.setSize(w,h,false);
      size=w+"x"+h;
    }
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    const dist=(follow?330:Math.max(1210,1810/camera.aspect))/zoom;
    const target=follow?new T.Vector3(sim.x,20,sim.y):new T.Vector3(0,0,0);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target);
    camera.lookAt(target);
    renderer.render(scene,camera);
  }
  function ground(e) {
    const r=el.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  }
  let gesture=null;
  el.onpointerdown=e=>{
    if(e.button!==0||gesture)return;
    const p=ground(e);
    if(!p)return;
    el.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,move:!follow&&Math.hypot(p.x-sim.x,p.z-sim.y)<68,
      dx:sim.x-p.x,dz:sim.y-p.z};
  };
  el.onpointermove=e=>{
    const g=gesture;
    if(!g||e.pointerId!==g.id)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(!g.drag&&Math.hypot(dx,dy)<4)return;
    g.drag=true;
    if(g.move) {
      const p=ground(e);
      if(p){explore();relocate(clamp(p.x+g.dx,-364,364),clamp(p.z+g.dz,-258,258));}
    } else {
      yaw=g.yaw+dx*.009;pitch=clamp(g.pitch+dy*.008,.18,1.55);render();
    }
  };
  el.onpointerup=e=>{
    if(gesture?.id!==e.pointerId)return;
    const p=ground(e);
    if(!gesture.drag&&!follow&&!gesture.move&&p&&Math.abs(p.x)<400&&Math.abs(p.z)<290){
      explore();relocate(p.x,p.z);
    }
    gesture=null;
  };
  el.onlostpointercapture=el.onpointercancel=()=>gesture=null;
  function magnify(factor){zoom=clamp(zoom*factor,.6,3);render();}
  $("near").onclick=()=>magnify(1.2);
  $("far").onclick=()=>magnify(1/1.2);
  $("home").onclick=()=>{yaw=follow ? .95:.25;pitch=follow ? .52:.96;zoom=1;render();};
  return {render, advance(){spin[0]+=sim.vl*DT/30;spin[1]+=sim.vr*DT/30;},
    mode(close){follow=close;$("home").onclick();}};
}