import * as THREE from 'three';
import {profile} from '../sim/roster';
import type {EnemyEntity} from '../sim/types';
import {ModelParts} from './geometry';

type Gear=ReturnType<typeof profile>['gear'];
const iron=0x354354, bronze=0xe1a343, silver=0xd4dfde;
const gears:Gear[]=['blade','shield','hammer','spear','staff','bow','bomb'];

function equipment(gear:Gear) {
  const p=new ModelParts();
  if(gear==='shield'){
    p.add(new THREE.CylinderGeometry(.39,.39,.12,10).rotateX(Math.PI/2),bronze,0,.56,.32);
    p.add(new THREE.CylinderGeometry(.326,.326,.135,10).rotateX(Math.PI/2),iron,0,.56,.33);
    p.add(new THREE.OctahedronGeometry(.15),bronze,0,.56,.4);
  }else if(gear==='bomb'){
    p.add(new THREE.SphereGeometry(.24,9,6),0x202335,.27,.58,.31);
    p.box(.1,.19,.1,0xffab1d,.27,.86,.31);
  }else if(gear==='bow'){
    p.add(new THREE.TorusGeometry(.4,.04,5,12,Math.PI).rotateZ(-Math.PI*.5),bronze,.22,.6,.24);
    p.box(.035,.8,.04,silver,.22,.6,.24);
    p.box(.05,.05,.6,iron,.27,.57,.4);
  }else{
    p.box(.064,gear==='blade'?.35:1.24,.064,0x84532d,.34,.71,.13);
    if(gear==='spear')p.add(new THREE.OctahedronGeometry(.127).scale(1,2.4,1),silver,.34,1.46,.13);
    if(gear==='hammer'){
      p.box(.47,.3,.29,iron,.34,1.24,.13);
      p.box(.135,.32,.31,bronze,.34,1.24,.13);
    }
    if(gear==='blade'){
      p.box(.26,.065,.1,bronze,.34,.72,.13);
      p.add(new THREE.CylinderGeometry(.01,.095,.56,4).rotateX(.32),silver,.34,1.03,.22);
    }
    if(gear==='staff'){
      p.add(new THREE.TorusGeometry(.15,.045,6,12),bronze,.34,1.41,.13);
      p.add(new THREE.OctahedronGeometry(.1),0x77ffef,.34,1.41,.13);
    }
  }
  return p.build();
}

function body() {
  const p=new ModelParts();
  p.add(new THREE.CylinderGeometry(.249,.185,.46,8).scale(1,1,.81),0xffffff,0,.55,0);
  p.add(new THREE.CylinderGeometry(.19,.26,.18,8),0xd7ced4,0,.29,0);
  for(const side of [-1,1]){
    p.add(new THREE.IcosahedronGeometry(.166),0xfff6e8,.23*side,.685,0);
    p.box(.145,.27,.15,0xc1bec6,.28*side,.53,.078);
  }
  p.add(new THREE.SphereGeometry(.238,8,4,0,2*Math.PI,0,1.69),0xffffff,0,.94,0);
  return p.build();
}
function helmet() {
  const p=new ModelParts();
  p.add(new THREE.CylinderGeometry(.177,.172,.245,9),iron,0,.855,0);
  p.add(new THREE.CylinderGeometry(.235,.23,.056,10),bronze,0,.949,0);
  p.box(.27,.071,.11,0x160d12,0,.86,.145);
  p.box(.05,.17,.085,silver,0,.867,.184);
  p.box(.245,.032,.04,0xffc047,0,.862,.197);
  p.box(.073,.13,.32,bronze,0,1.137,-.025);
  p.box(.11,.07,.16,bronze,-.21,.79,0);
  p.box(.11,.07,.16,bronze,.21,.79,0);
  p.add(new THREE.CylinderGeometry(.219,.23,.094,8),iron,0,.367,0);
  p.box(.13,.09,.09,bronze,0,.376,.19);
  return p.build();
}

function pool(geometry:THREE.BufferGeometry,limit=220){
  const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({
    vertexColors:!!geometry.attributes.color,roughness:.57,metalness:.16,
  }),limit);
  mesh.frustumCulled=false;
  mesh.count=0;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

export class Legion {
  readonly group=new THREE.Group();
  // Keep one instance per visible combatant. One inexpensive ellipse under each
  // body grounds the formation without a second pass for hundreds of helmets.
  private feet = new THREE.InstancedMesh(
    new THREE.CircleGeometry(.46, 9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({color:0x241022, opacity:.33, transparent:true, depthWrite:false}), 220,
  );
  private candidates: EnemyEntity[] = [];
  private body=pool(body());
  private helmet=pool(helmet());
  private legs=pool(new THREE.BoxGeometry(.15,.34,.19).translate(0,-.14,0),440);
  private weapons=new Map(gears.map(g=>[g,pool(equipment(g),g==='shield'?80:220)]));
  private aura=new THREE.InstancedMesh(new THREE.RingGeometry(.55,.64,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial(),220);
  private hp=new THREE.InstancedMesh(new THREE.PlaneGeometry(.72,.09),new THREE.MeshBasicMaterial({color:0xef3732}),220);
  private temp=new THREE.Object3D();
  private tint=new THREE.Color();
  private pools=[this.feet,this.body,this.helmet,this.legs,...this.weapons.values(),this.aura,this.hp];
  constructor(){
    this.feet.renderOrder = -2;
    this.body.material.emissive.setHex(0x160509);
    this.legs.material.color.setHex(0x352a2a);
    for(const mesh of this.pools) {
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    this.group.add(...this.pools);
  }

  update(enemies:readonly EnemyEntity[], idlePhase = 0){
    for(const mesh of this.pools)mesh.count=0;
    const d=this.temp;
    // Reinforcements can arrive before an earlier pack. In overflow keep
    // those nearest the player, without touching simulation order.
    const visible=this.candidates;
    visible.length=0;
    for(const e of enemies) {
      if(!e.dead && e.z>=-40 && e.z<7.2)visible.push(e);
    }
    if(visible.length>this.body.instanceMatrix.count) {
      visible.sort((a,b)=>b.z-a.z);
      visible.length=this.body.instanceMatrix.count;
    }
    // Leave room between shoulders in packed formations. Use one world
    // scale for each soldier so changes in crowd size never cause popping.
    for(const e of visible){
      const unit=profile(e.kind), s=.725*unit.size;
      const stride=Math.sin(e.wobblePhase + idlePhase);
      const y=.045*Math.abs(stride);
      d.position.set(e.x+.045,.022,e.z+.018);
      d.rotation.set(0,0,0);
      d.scale.set(s,1,.69*s);
      d.updateMatrix();
      this.feet.setMatrixAt(this.feet.count++,d.matrix);
      d.position.set(e.x,y,e.z);
      d.rotation.set(.08,0,stride*.055);
      d.scale.set(s,s*1.1,s);
      d.updateMatrix();
      this.body.setColorAt(this.body.count,this.tint.setHex(e.hitFlash>.25?0xffffff:unit.color).multiplyScalar(1.4));
      this.body.setMatrixAt(this.body.count++,d.matrix);
      this.helmet.setMatrixAt(this.helmet.count++,d.matrix);
      const weapon=this.weapons.get(unit.gear)!;
      if(e.kind!=='neutral' && weapon.count<weapon.instanceMatrix.count) {
        // Pump swords and pikes with each stride while shields stay braced.
        if (unit.gear==='blade' || unit.gear==='spear') {
          d.rotation.x += .17*stride;
          d.position.z -= .09*s*stride;
          d.updateMatrix();
        }
        weapon.setMatrixAt(weapon.count++,d.matrix);
      }
      for(let side=-1; side<=1; side+=2){
        d.position.set(e.x+side*.119*s,.33*s+y,e.z);
        d.rotation.set(side*stride*.55,0,0);
        d.updateMatrix();
        this.legs.setMatrixAt(this.legs.count++,d.matrix);
      }
      const aura=e.healing?0x67ff96:e.warded?0xab83ff:e.rallied?0xffca54:0;
      if(aura){
        d.position.set(e.x,.082,e.z);
        d.rotation.set(0,0,0);
        d.updateMatrix();
        this.aura.setColorAt(this.aura.count,this.tint.setHex(aura));
        this.aura.setMatrixAt(this.aura.count++,d.matrix);
      }
      if(e.kind!=='neutral' && (e.hp<e.maxHp || (unit.shot && e.z>-18))){
        d.position.set(e.x,1.65*s,e.z);
        d.rotation.set(-.65,0,0);
        d.scale.set(Math.max(.08,e.hp/e.maxHp)*s,1,1);
        d.updateMatrix();
        this.hp.setMatrixAt(this.hp.count++,d.matrix);
      }
    }
    for(const mesh of this.pools){
      if(!mesh.count)continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }

  dispose(){
    for(const mesh of this.pools){mesh.dispose();mesh.material.dispose();mesh.geometry.dispose()}
  }
}
