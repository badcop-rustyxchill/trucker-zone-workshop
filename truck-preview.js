import * as THREE from 'three';
import {toView} from './core.js';

// Original Unity origin is the group origin. Dimensions are taken from Bounds;
// wheel positions and the fifth wheel are guided by the source JSON.
export function buildTruckPreview(design) {
  const group = new THREE.Group();
  const b = design.bounds;
  const width = b.Size.x, height = b.Size.y, length = b.Size.z;
  const left = b.Center.x-width/2, right = b.Center.x+width/2;
  const bottom = b.Center.y-height/2, top = b.Center.y+height/2;
  const front = b.Center.z+length/2, rear = b.Center.z-length/2;
  const euro = design.id === 'euro';
  const paint = new THREE.MeshLambertMaterial({color:euro?0x202327:0x556247});
  const trim = new THREE.MeshLambertMaterial({color:0x343737});
  const steel = new THREE.MeshLambertMaterial({color:0x91999b});
  const rubber = new THREE.MeshLambertMaterial({color:0x242627});
  const glass = new THREE.MeshLambertMaterial({color:0x354e61});
  const lights = new THREE.MeshLambertMaterial({color:0xf4e6b6});
  const red = new THREE.MeshLambertMaterial({color:0x971f22});
  function box(x0,x1,y0,y1,z0,z1,material) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),material);
    mesh.position.set(...toView({x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2}));
    group.add(mesh);
    return mesh;
  }
  const mid=(left+right)/2;
  const cabBack=euro?front-length*.43:front-length*.44, cabFront=euro?front-.08:front-length*.19;
  const deck=bottom+height*.30, windowBase=bottom+height*.61, windowTop=top-height*.16;
  const cabHalf=width*.43;
  // Chassis, rear deck, bumpers and steps.
  box(mid-width*.32,mid+width*.32,deck-.30,deck-.06,rear,front-.08,trim);
  box(mid-width*.38,mid+width*.38,deck-.06,deck,rear,cabBack,steel);
  box(left,right,deck-.28,deck+.03,front-.20,front,steel);
  box(left+.08,right-.08,deck-.24,deck+.01,rear,rear+.16,trim);
  // Cab and bonnet. Flat-front European tractor vs longer American bonnet.
  box(mid-cabHalf,mid+cabHalf,deck,top-.12,cabBack,cabFront,paint);
  box(mid-cabHalf,mid+cabHalf,top-.12,top,cabBack+.08,cabFront-.08,paint);
  if(!euro) {
    box(mid-width*.26,mid+width*.26,deck,windowBase-.12,cabFront,front-.12,paint);
    box(mid-width*.22,mid+width*.22,deck+.06,windowBase-.17,front-.12,front-.02,trim);
    for(const side of [-1,1]) {
      const x=mid+side*width*.34;
      box(x-width*.12,x+width*.12,deck-.03,deck+.25,cabFront,front-.12,paint);
    }
  } else {
    box(mid-width*.30,mid+width*.30,deck+.05,windowBase-.07,cabFront,front-.015,trim);
  }
  const windshieldZ=cabFront+.008;
  for(const side of [-1,1]) {
    const x=mid+side*width*.205;
    box(x-width*.19,x+width*.19,windowBase,windowTop,windshieldZ-.016,windshieldZ,glass);
    const outer=mid+side*cabHalf;
    box(outer-.018,outer+.018,windowBase,windowTop,cabBack+(cabFront-cabBack)*.48,cabFront-.10,glass);
    const step=mid+side*width*.42;
    box(step-width*.07,step+width*.07,deck-.24,deck-.15,cabBack+.15,cabFront-.12,steel);
    const lamp=mid+side*width*.365;
    box(lamp-width*.075,lamp+width*.075,deck+.055,deck+.20,front-.025,front-.005,lights);
    box(lamp-width*.05,lamp+width*.05,deck-.19,deck-.08,rear+.003,rear+.022,red);
  }
  // Tyres use source axle Z and radius, fitted inside the configured bounds.
  for(const wheel of design.wheels) {
    const r=Math.min(wheel.radius,(deck-bottom)*.69);
    const tread=width*(wheel.steering?.115:.15);
    const x=THREE.MathUtils.clamp(wheel.position.x,left+tread*.54,right-tread*.54);
    const z=THREE.MathUtils.clamp(wheel.position.z,rear+r,front-r);
    const y=bottom+r;
    function cylinder(radius,depth,at,material) {
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,24),material);
      mesh.rotation.z=Math.PI/2; mesh.position.set(...toView({x:at,y,z}));group.add(mesh);
    }
    cylinder(r,tread,x,rubber);
    cylinder(r*.60,tread*1.045,x,steel);
    cylinder(r*.24,tread*1.08,x,trim);
  }
  const anchor=design.towAnchor;
  const hitchY=THREE.MathUtils.clamp(anchor.y,deck,top-.1);
  box(mid-width*.24,mid+width*.24,hitchY-.06,hitchY+.06,anchor.z-.38,anchor.z+.30,trim);
  // Keep the exact prefab envelope: the rear deck, bumper and roof define its extents.
  return group;
}
