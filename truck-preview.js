import * as THREE from 'three';
import {toView} from './core.js';

// Dimensions below are metres in the source Unity coordinate system.
// The cab profiles come from measured transformed body parts; the prefab bounds
// are kept separately because the real wheels, exhausts and body can exceed them.
export function buildTruckPreview(design) {
  const model = new THREE.Group();
  const euro = design.id === 'euro';
  const paint = new THREE.MeshLambertMaterial({color:euro?0x27292b:0x4e5c40});
  const shade = new THREE.MeshLambertMaterial({color:euro?0x353739:0x384635});
  const steel = new THREE.MeshLambertMaterial({color:0x858e91});
  const frame = new THREE.MeshLambertMaterial({color:0x333638});
  const rubber = new THREE.MeshLambertMaterial({color:0x222324});
  const glass = new THREE.MeshLambertMaterial({color:0x46606c,side:THREE.DoubleSide});
  const lamps = new THREE.MeshLambertMaterial({color:0xe5dcc4});
  const red = new THREE.MeshLambertMaterial({color:0xaa2727});
  const materials = new Map();

  function add(geometry, material, position, rotation){
    const mesh=new THREE.Mesh(geometry,material);
    if(position)mesh.position.set(...toView(position));
    if(rotation)mesh.rotation.copy(rotation);
    model.add(mesh);
    return mesh;
  }
  function box(x0,x1,y0,y1,z0,z1,material) {
    return add(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),material,{x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2});
  }
  function panel(points,material) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(p=>[p[0],p[1],-p[2]]),3));
    const indices=[];
    for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
    g.setIndex(indices);g.computeVertexNormals();
    // Panels are visible from either side. Use a single visible face per direction.
    material.side=THREE.DoubleSide;
    add(g,material);
  }
  // Convex section loft: each cross-section is [local Z, lower Y, upper Y, half width, roof width].
  // Chamfered upper edges give the cabs their distinctive roof profile.
  function shell(sections,material){
    const rings=sections.map(([z,low,high,w,roof])=>[
      [-w,low,z],[w,low,z],[w,high-.17,z],[roof,high,z],[-roof,high,z],[-w,high-.17,z]
    ]);
    const vertices=rings.flat().flatMap(p=>[p[0],p[1],-p[2]]);
    const indices=[];
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<6;i++){
      const a=k*6+i,b=k*6+(i+1)%6,c=a+6,d=b+6;
      indices.push(a,b,d,a,d,c);
    }
    const last=(rings.length-1)*6;
    for(let i=1;i<5;i++)indices.push(0,i+1,i,last,last+i,last+i+1);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
    material.side=THREE.DoubleSide;
    add(g,material);
  }
  function tyre(wheel){
    const {position:p,radius:r}=wheel;
    // Rear and front tires use the actual visual prop locations, including overhang.
    const width=euro?.34:wheel.steering?.36:.46;
    const rotation=new THREE.Euler(0,0,Math.PI/2);
    add(new THREE.CylinderGeometry(r,r,width,28),rubber,p,rotation);
    add(new THREE.CylinderGeometry(r*.66,r*.66,width+.012,24),steel,p,rotation);
    const side=Math.sign(p.x);
    const outer={...p,x:p.x+side*(width/2+.018)};
    add(new THREE.CylinderGeometry(r*.25,r*.25,.045,20),frame,outer,rotation);
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3;
      add(new THREE.CylinderGeometry(r*.055,r*.055,.035,8),steel,{x:outer.x+side*.02,y:p.y+r*.40*Math.cos(angle),z:p.z+r*.40*Math.sin(angle)},rotation);
    }
  }
  if(euro){
    // Body shell: measured roof rear at Z -1.16, front fascia at Z 1.50,
    // back wall at Z -0.82, roof peak Y 3.26.
    shell([[-1.16,2.35,3.20,1.08,1.02],[-.82,-.46,3.26,1.26,1.09],
           [.55,-.45,3.04,1.28,1.05],[1.10,-.45,2.56,1.26,1.02],[1.50,-.45,2.17,.94,.93]],paint);
    // Separate windscreen faces meet at the front centre. Side windows follow the measured door pillars.
    panel([[-.92,1.40,1.505],[.92,1.40,1.505],[.92,2.18,1.49],[-.92,2.18,1.49]],glass);
    for(const side of [-1,1]){
      const x=side*1.285;
      panel([[x,1.35,-.58],[x,1.35,.66],[x,2.20,.66],[x,2.05,-.40]],glass);
      box(side<0?-1.31:.96,side<0?-.96:1.31,-.43,.30,-2.95,-.77,shade);
      box(side<0?-1.31:1.00,side<0?-1.00:1.31,-.34,-.24,-.74,.32,steel);
      box(side<0?-1.28:.54,side<0?-.54:1.28,.30,.45,-4.10,-3.33,shade);
      box(side<0?-1.15:.84,side<0?-.84:1.15,-.29,-.09,1.49,1.54,lamps);
      box(side<0?-1.03:.80,side<0?-.80:1.03,-.24,-.06,-4.55,-4.45,red);
      // Small side mirror housings remain close to the measured front corners.
      box(side<0?-1.35:1.26,side<0?-1.26:1.35,1.30,1.37,.72,.83,frame);
      box(side<0?-1.40:1.32,side<0?-1.32:1.40,1.17,1.74,.69,.87,shade);
    }
    box(-.48,.48,-.18,.22,-4.72,-.77,frame);
    box(-1.24,1.24,.11,.23,-1.62,-1.08,frame);
    box(-.94,.94,-.44,1.18,1.49,1.53,shade);
    for(let y=-.30;y<1.1;y+=.18)box(-.73,.73,y,y+.055,1.53,1.55,steel);
    box(-1.15,1.15,-.46,-.30,1.45,1.56,frame);
  }else{
    // The sleeper is behind the cockpit, with a low bonnet extending to the measured nose.
    shell([[-3.21,.18,2.51,1.26,1.20],[-1.0,.13,2.52,1.32,1.21],
           [.48,.25,2.09,1.03,.94],[.83,.28,1.88,.97,.89]],paint);
    shell([[.73,.22,1.35,.87,.83],[1.34,.20,1.37,.67,.61],[2.32,.08,.90,.63,.56]],paint);
    // Curved hood and wheel arches, matched to metal-door panel measurements.
    box(-1.345,1.372,-.18,.40,1.32,2.422,shade);
    for(const side of [-1,1]){
      const x=side*1.045;
      panel([[x,1.10,-.74],[x,1.10,.36],[x,1.95,.36],[x,2.04,-.68]],glass);
      box(side<0?-1.40:1.04,side<0?-1.04:1.40,-.33,.14,-1.80,-.58,steel);
      box(side<0?-1.36:1.10,side<0?-1.10:1.36,.03,.29,-2.91,-.85,shade);
      // Twin vertical exhaust stacks measured at X ±1.0, Z -0.98, top 3.34 m.
      add(new THREE.CylinderGeometry(.11,.14,2.1,16),steel,{x:side*1.00,y:2.29,z:-.98});
      box(side<0?-1.22:.82,side<0?-.82:1.22,.18,.42,1.96,2.41,lamps);
      box(side<0?-1.20:.80,side<0?-.80:1.20,-.014,.194,-6.421,-6.28,red);
    }
    panel([[-.87,1.38,.835],[.87,1.38,.835],[.88,1.80,.835],[-.88,1.80,.835]],glass);
    box(-1.451,1.451,-.244,.404,2.311,2.422,steel);
    box(-.59,.59,.04,.82,2.32,2.43,frame);
    for(let i=0;i<5;i++)box(-.51,.51,.15+i*.12,.19+i*.12,2.43,2.45,steel);
    box(-1.259,1.258,-.064,.304,-6.301,-.558,frame);
    box(-1.20,1.20,.30,.39,-6.22,-3.21,shade);
  }
  for(const wheel of design.wheels)tyre(wheel);
  const anchor=design.towAnchor;
  // The coupling remains centred on the actual configured tow anchor.
  add(new THREE.CylinderGeometry(euro?.43:.50,euro?.43:.50,.10,24),steel,{x:anchor.x,y:anchor.y,z:anchor.z});
  box(-.10,.10,anchor.y-.05,anchor.y+.055,anchor.z-.36,anchor.z+.10,frame);

  // Batch all original preview meshes by material for inexpensive rendering.
  for(const mesh of model.children){
    mesh.updateMatrix();
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrix);
    const list=materials.get(mesh.material)??[];
    list.push(geometry);
    materials.set(mesh.material,list);
    mesh.geometry.dispose();
  }
  model.clear();
  for(const [material,geometries] of materials){
    const vertices=[],normals=[];
    for(const g of geometries){
      vertices.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);g.dispose();
    }
    const merged=new THREE.BufferGeometry();
    merged.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    merged.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    model.add(new THREE.Mesh(merged,material));
  }
  return model;
}
