import { ModelParts } from './geometry';
import { countryRow, meadow } from './countryside';
import * as THREE from 'three';
import type { BiomePalette } from '../data/biomes';
import { ROAD_HALF_WIDTH } from '../sim/types';

export class BiomePropManager {
  group = new THREE.Group();
  private slots: Array<{ obj: THREE.Mesh; baseZ: number; coreCount: number }> = [];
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

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: .87, flatShading: biome.id !== 'bridge',
    });
    for (let i = 0; i < rowCount; i++) {
      const baseZ = this.startZ + i * stepZ;
      const {geometry, coreCount} = biome.id === 'bridge' ? this.bridgeRow(biome, i) : countryRow(biome, i);
      const row = new THREE.Mesh(geometry, material);
      row.position.z = baseZ;
      row.receiveShadow = row.castShadow = true;
      this.group.add(row);
      this.slots.push({obj: row, baseZ, coreCount});
    }
  }

  private bridgeRow(biome: BiomePalette, idx: number) {
    const parts = new ModelParts();
    const height = idx % 2 === 0 ? 2.8 : 1.8;
    for (const side of [-1, 1]) {
      const x = side * (ROAD_HALF_WIDTH + 1.1);
      parts.add(new THREE.CylinderGeometry(.32,.36,height,10), 0xe6e1d5, x, height/2, 0);
      parts.box(.92,.28,.92,0xd0cbc0,x,height+.1,0);
      if (idx % 3 === 0) parts.box(1.1,1,2.6,biome.foliageA,x+side*.55,.5,0);
    }
    const geometry = parts.build();
    return {geometry, coreCount: geometry.index!.count};
  }

  update(scrollDistance: number, time: number, aspect = 1): void {
    if (this.groundMesh?.material.map) this.groundMesh.material.map.offset.y = scrollDistance / 10;
    for (const s of this.slots) {
      const z = this.startZ + ((s.baseZ - this.startZ + scrollDistance) % this.spanZ);
      s.obj.position.z = z;
      // Avoid submitting both banks beyond the fog or behind the camera.
      // Keep the complete horizon and all scenery on wide screens.
      s.obj.visible = z > -56 && z < 17;
      const count = aspect <= .62 && z > -12 ? s.coreCount : Infinity;
      if (s.obj.geometry.drawRange.count !== count) s.obj.geometry.setDrawRange(0, count);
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
    const materials = new Set<THREE.Material>();
    const meshes = new Set<THREE.BufferGeometry>();
    this.group.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        meshes.add(obj.geometry);
        materials.add(obj.material);
      }
    });
    for (const mesh of meshes) mesh.dispose();
    for (const material of materials) material.dispose();
    this.group.clear();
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
