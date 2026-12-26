import { countryStrip, meadow } from './countryside';
import * as THREE from 'three';
import type { BiomePalette } from '../data/biomes';
import { ROAD_HALF_WIDTH } from '../sim/types';

export class BiomePropManager {
  group = new THREE.Group();
  private slots: Array<{ obj: THREE.Group; baseZ: number }> = [];
  private spanZ = 78;
  private startZ = -60;
  private foam?: THREE.InstancedMesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private ripple = new THREE.Object3D();
  private waterMesh: THREE.Mesh | null = null;
  private groundMesh: THREE.Mesh<THREE.PlaneGeometry,THREE.MeshStandardMaterial> | null = null;

  build(biome: BiomePalette): void {
    this.clear();

    // Surrounding ground or river water
    if (biome.id === 'bridge') {
      const waterGeo = new THREE.PlaneGeometry(80, 110);
      const waterMat = new THREE.MeshStandardMaterial({
        color: biome.waterColor,
        roughness: 0.18,
        metalness: 0.35,
      });
      this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
      this.waterMesh.rotation.x = -Math.PI * 0.5;
      this.waterMesh.position.set(0, -1.6, -24);
      this.group.add(this.waterMesh);
      this.foam = new THREE.InstancedMesh(
        new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xb7f6ff, transparent: true, opacity: 0.38, depthWrite: false }),
        96,
      );
      this.foam.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(this.foam);

      // Bridge side parapet walls
      const wallMat = new THREE.MeshStandardMaterial({ color: biome.curbColor, roughness: 0.72 });
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 86), wallMat);
      wallL.position.set(-ROAD_HALF_WIDTH - 0.45, 0.35, -22);
      wallL.receiveShadow = true;
      wallL.castShadow = true;
      const wallR = wallL.clone();
      wallR.position.x = ROAD_HALF_WIDTH + 0.45;
      this.group.add(wallL, wallR);
    } else {
      const groundGeo = new THREE.PlaneGeometry(90, 110);
      const groundMat = new THREE.MeshStandardMaterial({ map: meadow(biome), roughness: 0.92 });
      this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
      this.groundMesh.rotation.x = -Math.PI * 0.5;
      this.groundMesh.position.set(0, -0.08, -24);
      this.groundMesh.receiveShadow = true;
      this.group.add(this.groundMesh);
    }

    const rowCount = 12;
    const stepZ = this.spanZ / rowCount;

    for (let i = 0; i < rowCount; i++) {
      const row = new THREE.Group();
      const baseZ = this.startZ + i * stepZ;

      for (const side of [-1, 1]) {
        const prop = this.createSideProp(biome, i, side);
        row.add(prop);
      }

      row.position.z = baseZ;
      this.group.add(row);
      this.slots.push({ obj: row, baseZ });
    }
  }

  private createSideProp(biome: BiomePalette, idx: number, side: number): THREE.Group {
    const g = new THREE.Group();
    if (biome.id !== 'bridge') {
      g.add(countryStrip(biome,idx,side));
    } else {
      // Classical Greco-Roman bridge columns & clipped hedges matching Play Store Shots 1-3
      g.position.x = side * (ROAD_HALF_WIDTH + 1.1);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, idx % 2 === 0 ? 2.8 : 1.8, 10),
        new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.55 }),
      );
      pillar.position.y = (idx % 2 === 0 ? 2.8 : 1.8) * 0.5;
      pillar.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.28, 0.92),
        new THREE.MeshStandardMaterial({ color: 0xd0cbc0, roughness: 0.6 }),
      );
      cap.position.y = idx % 2 === 0 ? 2.9 : 1.9;
      g.add(pillar, cap);

      if (idx % 3 === 0) {
        const hedge = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.0, 2.6),
          new THREE.MeshStandardMaterial({ color: biome.foliageA, roughness: 0.85 }),
        );
        hedge.position.set(side * 0.55, 0.5, 0);
        g.add(hedge);
      }
    }

    return g;
  }

  update(scrollDistance: number, time: number): void {
    if(this.groundMesh?.material.map)this.groundMesh.material.map.offset.y=scrollDistance/10;
    for (const s of this.slots) {
      const z = this.startZ + ((s.baseZ - this.startZ + scrollDistance) % this.spanZ);
      s.obj.position.z = z;
    }
    if (this.waterMesh && this.foam) {
      this.waterMesh.position.y = -1.6 + Math.sin(time * 2.0) * 0.08;
      this.foam.position.y = this.waterMesh.position.y + 0.035;
      for (let i = 0; i < this.foam.count; i++) {
        const side = i % 2 ? 1 : -1;
        const drift = Math.sin(i * 7 + time * 1.5);
        const x = side * (7 + (i * 2.37) % 6 + drift * 0.5);
        const z = ((i * 13.7 + scrollDistance + time * 0.8) % 55) - 44;
        this.ripple.position.set(x, 0, z);
        this.ripple.scale.set(0.7 + drift * 0.48, 1, 0.075);
        this.ripple.updateMatrix();
        this.foam.setMatrixAt(i, this.ripple.matrix);
      }
      this.foam.instanceMatrix.needsUpdate = true;
    }
  }

  clear(): void {
    this.groundMesh?.material.map?.dispose();
    this.group.traverse(obj=>{
      if(obj instanceof THREE.Mesh){
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.foam?.dispose();

    this.foam = undefined;
    this.slots = [];
    this.waterMesh = null;
    this.groundMesh = null;
  }

  dispose(): void {
    this.clear();
  }
}
