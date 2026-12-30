"use strict";

// World axes are X (forward at reset), Y (up), Z (right). One unit is one mm.
function createTable(el) {
  const T = THREE, renderer = new T.WebGLRenderer({canvas:el, antialias:true, alpha:false});
  const materials = new Map(); const scene = new T.Scene(), camera = new T.PerspectiveCamera(36,1,1,6000);
  const bot = new T.Group();
  scene.add(bot);
  const overhead=new T.OrthographicCamera(-1,1,1,-1,1,2000);
  overhead.up.set(0,0,-1);
  const centre=new T.Vector2();
  let topView=false, panned=false;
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
  const ink=0x20272e;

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
    c.save();if(!topView)c.rotate(Math.PI);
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
  // Scale from the OBJ's 211-unit half axle to the simulator's 56 mm.
  // The sensor mount then sits 32 mm ahead, preserving the classroom tuning.
  const scale=56/(211*.4), radius=31.2*scale;
  const chassis=new T.Group();
  chassis.scale.setScalar(scale);
  bot.add(chassis);
  const wheels=[new T.Group(),new T.Group()];
  for(const wheel of wheels){
    wheel.position.y=31.2;
    chassis.add(wheel);
  }
  const parents={body:chassis,left:wheels[0],right:wheels[1]};
  async function loadBase(){
    await Promise.all(technicParts.map(async part=>{
      const compressed=Uint8Array.from(atob(part.data),ch=>ch.charCodeAt(0));
      const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
      const data=await new Response(stream).arrayBuffer();
      const positions=Float32Array.from(new Int16Array(data,0,part.n*3),v=>v/200);
      const indices=new Uint16Array(data,part.n*6);
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.BufferAttribute(positions,3));
      geo.setIndex(new T.BufferAttribute(indices,1));
      const material=new T.MeshStandardMaterial({
        color:new T.Color(...part.rgb).multiplyScalar(part.rgb[0]>.9 ? .66 : 1),
        transparent:part.m==="47",opacity:part.m==="47" ? .3 : 1,
        roughness:part.m==="256" ? .94 : .48,
        flatShading:true,side:T.DoubleSide
      });
      mesh(parents[part.group],geo,material,0,0,0);
    }));
    el.dataset.model="technic-l";
    if(!el.parentElement.hidden)render();
  }
  loadBase().catch(error=>{
    console.warn("Technic L model unavailable",error);
    table=null;
    selectView("flat");
    $("cameraHint").textContent="The 3D model could not load. Top view is ready.";
  });
  for(const z of [-56,56])plane(bot,shadow,0,.65,z,55,24);
  const bank=new T.Group();
  bot.add(bank);
  // These markers sit above the chassis, directly over the simulated readings.
  const pins=new T.Group();
  bot.add(pins);
  const pinMaterials=[0xffffff,0x147d9b,0xe56a18].map(color=>new T.MeshBasicMaterial({color}));
  let count=0;
  function mount(){
    const offsets=sensorOffsets();
    if(count===offsets.length)return;
    count=offsets.length;
    bank.traverse(o=>o.geometry?.dispose());
    bank.clear();
    pins.children.forEach(pin=>pin.geometry.dispose());
    pins.clear();
    // Mark the simulated reading locations independently of the fixed housings.
    if(count>2)box(bank,ink,32,14,0,8,2,Math.max(36,count*15),1);
    offsets.forEach((off,i)=>{
      const color=i<count/2?0x198ca9:0xf47620;
      disc(bank,color,32,1,-off,4,1);
      const ring=disc(pins,pinMaterials[0],32,59,-off,6.4,.5);
      const pin=disc(pins,pinMaterials[i<count/2?1:2],32,60,-off,4.8,.5);
      ring.castShadow=pin.castShadow=false;
      if(count>2){
        const marker=disc(bank,color,32,16,-off,3.6,1.5);
        marker.castShadow=false;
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
    if(topView){
      // Fit the whole table without perspective distortion at any screen size.
      const unit=Math.max(842/w,624/h)/zoom;
      const x=w*unit/2,z=h*unit/2;
      centre.x=clamp(centre.x,-Math.max(0,421-x),Math.max(0,421-x));
      centre.y=clamp(centre.y,-Math.max(0,312-z),Math.max(0,312-z));
      Object.assign(overhead,{left:-x,right:x,top:z,bottom:-z});
      overhead.position.set(centre.x,800,centre.y);
      overhead.lookAt(centre.x,0,centre.y);
      overhead.updateProjectionMatrix();
      renderer.render(scene,overhead);
      return;
    }
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    const dist=(follow?265:Math.max(1210,1810/camera.aspect))/zoom;
    const target=follow?new T.Vector3(sim.x,17,sim.y):new T.Vector3(0,0,0);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target);
    camera.lookAt(target);
    renderer.render(scene,camera);
  }
  function ground(e) {
    const r=el.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},topView?overhead:camera);
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  }
  let gesture=null;
  el.onpointerdown=e=>{
    if(e.button!==0||gesture)return;
    const p=ground(e);
    if(!p)return;
    el.setPointerCapture(e.pointerId);
    gesture={centre:centre.clone(),id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,move:!follow&&Math.hypot(p.x-sim.x,p.z-sim.y)<68,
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
    } else if(topView){
      const unit=2*overhead.right/el.clientWidth;
      panned=zoom>1;
      centre.set(g.centre.x-dx*unit,g.centre.y-dy*unit);
      render();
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
  function magnify(factor){
    if(topView && !panned)centre.set(sim.x,sim.y);
    zoom=clamp(zoom*factor,topView?1:.6,3);
    if(zoom===1)panned=false;
    render();
  }
  $("near").onclick=()=>magnify(1.2);
  $("far").onclick=()=>magnify(1/1.2);
  $("home").onclick=()=>{panned=false;yaw=follow ? .95:.25;pitch=follow ? .52:.96;zoom=1;render();};
  return {render, advance(){spin[0]+=sim.vl*DT/radius;spin[1]+=sim.vr*DT/radius;},
    mode(mode){
      follow=mode==="follow";
      if(topView!==(mode==="flat"))lastPath=null;
      topView=mode==="flat";
      pins.visible=topView;
      $("home").onclick();
    }};
}