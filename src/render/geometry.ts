import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake rigid parts into one draw call. Vertex colors multiply the instance tint.
export class ModelParts {
  private parts: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    // Preserve shared vertices in boxes, helmets and weapons. mergeGeometries
    // requires a uniform index layout, so index the few flat-shaded pieces too.
    const part = geometry;
    if (!part.index) {
      const n = part.attributes.position.count;
      const indices = new THREE.BufferAttribute(n > 65535 ? new Uint32Array(n) : new Uint16Array(n), 1);
      for (let i = 0; i < n; i++) indices.setX(i, i);
      part.setIndex(indices);
    }
    const tint = new THREE.Color(color);
    const colors = new THREE.BufferAttribute(new Float32Array(part.attributes.position.count * 3), 3);
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b);
    part.setAttribute('color', colors);
    this.parts.push(part.translate(x, y, z));
  }

  box(w: number, h: number, d: number, color: number, x: number, y: number, z: number) {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }

  build() {
    return mergeGeometries(this.parts);
  }
}
