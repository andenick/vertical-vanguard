import * as THREE from 'three';
import { ModelParts } from './geometry';
import type { BarrelReward, BossKind, WeaponTier } from '../sim/types';

export function buildRewardIconMesh(reward: BarrelReward): THREE.Group {
  const group = new THREE.Group();

  if (reward.kind === 'soldiers') {
    const blue = new THREE.MeshStandardMaterial({ color: 0x2272f5, roughness: 0.35, metalness: 0.25 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xf1c79a, roughness: 0.65 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xd0d9e4, roughness: 0.3, metalness: 0.7 });
    const count = reward.amount >= 6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.22), blue);
      body.position.y = 0.2;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), skin);
      head.position.y = 0.5;
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), steel);
      helm.position.y = 0.52;
      m.add(body, head, helm);
      if (count === 2) m.position.x = i === 0 ? -0.22 : 0.22;
      group.add(m);
    }
  } else if (reward.kind === 'weapon') {
    const metal = new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.3, metalness: 0.85 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.28, metalness: 0.8 });
    const cyan = new THREE.MeshStandardMaterial({ color: 0x33e0ff, emissive: 0x1aa8d6, emissiveIntensity: 0.9 });
    const t: WeaponTier = reward.tier;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.45), t >= 5 ? metal : new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 }));
    stock.position.set(0, 0.26, 0.2);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(t === 4 ? 0.28 : 0.18, t === 6 ? 0.3 : 0.2, 0.65),
      t === 4 || t === 6 ? gold : metal,
    );
    body.position.set(0, 0.32, -0.05);
    const barrelLen = t === 3 ? 0.48 : t === 5 ? 0.95 : 0.72;
    const barrelRad = t === 6 ? 0.14 : t === 4 ? 0.11 : 0.06;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(barrelRad, barrelRad, barrelLen, 8),
      t === 5 ? cyan : metal,
    );
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.33, -0.5);
    group.add(stock, body, barrel);
    group.rotation.y = 0.55;
  } else if (reward.kind === 'fireRate') {
    const gold = new THREE.MeshStandardMaterial({
      color: 0xffcc29,
      emissive: 0xd98a00,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.65,
    });
    for (let i = 0; i < 2; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.36, 4), gold);
      cone.position.y = 0.22 + i * 0.24;
      cone.rotation.y = Math.PI * 0.25;
      group.add(cone);
    }
  } else if (reward.kind === 'explosive') {
    const flame = new THREE.MeshStandardMaterial({
      color: 0xff7722,
      emissive: 0xff3b00,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 7), flame);
    core.position.y = 0.32;
    group.add(core);
  } else {
    // Hero Champion golden helm
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd046, roughness: 0.2, metalness: 0.85 });
    const crest = new THREE.MeshStandardMaterial({ color: 0xd62424, roughness: 0.5 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), gold);
    dome.position.y = 0.32;
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.48), crest);
    plume.position.y = 0.56;
    group.add(dome, plume);
  }

  return group;
}

export function buildHeroChampionMesh(): THREE.Group {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.22, metalness: 0.85 });
  const royal = new THREE.MeshStandardMaterial({ color: 0x1655cc, roughness: 0.35, metalness: 0.3 });
  const cape = new THREE.MeshStandardMaterial({ color: 0xc91e28, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xecc396, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.42), gold);
  body.position.y = 0.72;
  body.castShadow = true;
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.4), royal);
  skirt.position.y = 0.24;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skin);
  head.position.y = 1.32;
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), gold);
  helm.position.y = 1.36;
  const plume = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.56), cape);
  plume.position.y = 1.62;
  const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.1), cape);
  cloak.position.set(0, 0.76, 0.28);
  const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x35e0ff, emissive: 0x1398cc, emissiveIntensity: 0.8 }));
  lance.rotation.x = Math.PI * 0.5;
  lance.position.set(0.45, 0.8, -0.45);

  g.add(body, skirt, head, helm, plume, cloak, lance);
  return g;
}

export function buildBossRig(kind: BossKind): {
  root: THREE.Group;
  shieldMesh: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
} {
  const root = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();

  let bodyMat: THREE.MeshStandardMaterial;
  let accentMat: THREE.MeshStandardMaterial;
  let hornMat: THREE.MeshStandardMaterial;
  let weaponMat: THREE.MeshStandardMaterial;

  if (kind === 'orc_warlord') {
    // Matches yellow-green armored Orc Warlord from Play Store Shot 3 & App Store Shot 7
    bodyMat = new THREE.MeshStandardMaterial({ color: 0x8ea643, roughness: 0.6 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.32, metalness: 0.75 });
    hornMat = new THREE.MeshStandardMaterial({ color: 0xf1e8cf, roughness: 0.45 });
    weaponMat = new THREE.MeshStandardMaterial({ color: 0x992420, roughness: 0.55 });
  } else if (kind === 'crimson_juggernaut') {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0x6f181c, roughness: 0.42, metalness: 0.45 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0x2d2d34, roughness: 0.3, metalness: 0.8 });
    hornMat = new THREE.MeshStandardMaterial({ color: 0xffd046, roughness: 0.3, metalness: 0.7 });
    weaponMat = new THREE.MeshStandardMaterial({ color: 0xff4229, emissive: 0xaa1a00, emissiveIntensity: 0.45 });
  } else if (kind === 'inferno_demon') {
    // Matches horned Fire Demon from Play Store Shot 6
    bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b1818, roughness: 0.55, emissive: 0x6b1408, emissiveIntensity: 0.35 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0xff621f, emissive: 0xff3b00, emissiveIntensity: 0.8 });
    hornMat = new THREE.MeshStandardMaterial({ color: 0x221b18, roughness: 0.45 });
    weaponMat = new THREE.MeshStandardMaterial({ color: 0xff8c1a, emissive: 0xff4500, emissiveIntensity: 1.0 });
  } else {
    // Siege Colossus
    bodyMat = new THREE.MeshStandardMaterial({ color: 0x485368, roughness: 0.38, metalness: 0.42 });
    accentMat = new THREE.MeshStandardMaterial({ color: 0xf2c142, roughness: 0.32, metalness: 0.48 });
    hornMat = new THREE.MeshStandardMaterial({ color: 0x35e0ff, emissive: 0x0a8cbf, emissiveIntensity: 0.8 });
    weaponMat = new THREE.MeshStandardMaterial({ color: 0x454e5e, roughness: 0.25, metalness: 0.85 });
  }

  const torso = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.1, 1.3), bodyMat);
  torso.position.y = 2.05;
  torso.castShadow = true;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.1, 0.82), accentMat);
  legL.position.set(-0.55, 0.55, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.55;

  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), accentMat);
  pauldronL.position.set(-1.25, 2.8, 0);
  pauldronL.castShadow = true;
  const pauldronR = pauldronL.clone();
  pauldronR.position.x = 1.25;

  const head = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 0.98), bodyMat);
  head.position.set(0, 3.55, 0.12);
  head.castShadow = true;

  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 6), hornMat);
  hornL.position.set(-0.62, 4.15, 0.15);
  hornL.rotation.z = 0.55;
  const hornR = hornL.clone();
  hornR.position.x = 0.62;
  hornR.rotation.z = -0.55;

  // Glowing eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: kind === 'siege_colossus' ? 0x6ef7ff : 0xffd02e });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.1), eyeMat);
  eyeL.position.set(-0.24, 3.6, 0.6);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.24;

  // Orc back war-banner or Demon wings
  if (kind === 'orc_warlord') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), accentMat);
    pole.position.set(0, 3.8, -0.75);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.12), weaponMat);
    flag.position.set(0, 4.5, -0.75);
    root.add(pole, flag);
  } else if (kind === 'inferno_demon') {
    const wingGeo = new THREE.BoxGeometry(1.9, 2.2, 0.18);
    const wingL = new THREE.Mesh(wingGeo, accentMat);
    wingL.position.set(-1.6, 3.2, -0.65);
    wingL.rotation.set(0.15, -0.35, 0.3);
    const wingR = wingL.clone();
    wingR.position.x = 1.6;
    wingR.rotation.set(0.15, 0.35, -0.3);
    root.add(wingL, wingR);
  }

  // Arms & weapon
  leftArm.position.set(-1.32, 2.65, 0);
  const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.62), bodyMat);
  armMeshL.position.y = -0.65;
  armMeshL.castShadow = true;
  const bossShield = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.55, 0.24), accentMat);
  bossShield.position.set(-0.1, -0.95, 0.45);
  leftArm.add(armMeshL, bossShield);

  rightArm.position.set(1.32, 2.65, 0);
  const armMeshR = armMeshL.clone();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 6), accentMat);
  handle.rotation.x = Math.PI * 0.42;
  handle.position.set(0.1, -1.1, 0.9);
  const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.85), weaponMat);
  axeHead.position.set(0.1, -1.35, 1.85);
  rightArm.add(armMeshR, handle, axeHead);

  // Translucent energy barrier shown during shielded phase
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.7, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0x3ec8ff,
      transparent: true,
      opacity: 0.24,
      wireframe: false,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 2.2;
  shieldMesh.visible = false;

  root.add(torso, legL, legR, pauldronL, pauldronR, head, hornL, hornR, eyeL, eyeR, leftArm, rightArm, shieldMesh);
  return { root, shieldMesh, leftArm, rightArm };
}

// A single static mesh for the bridge finale, viewed from the south.
export function buildFortress() {
  const parts = new ModelParts();
  const stone = 0x778297;
  const trim = 0xdde2db;
  const iron = 0x273044;
  const gold = 0xffba3c;
  parts.box(10, 7.3, 2, stone, 0, 3.65, 0);
  parts.box(10, 0.38, 2.4, trim, 0, 7.28, 0);
  for (let i = -4; i <= 4; i++) parts.box(0.64, 0.8, 1.6, stone, i * 1.1, 7.8, 0);

  // Oak portcullis, individual voussoirs and a gilded keystone.
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.5;
    const height = 3.1 + Math.sqrt(3.25 ** 2 - x ** 2);
    parts.box(0.5, height, 0.2, i % 2 ? 0x64392b : 0x452a27, x, height / 2, 1.08);
    parts.box(0.085, height, 0.08, iron, x, height / 2, 1.22);
  }
  for (const y of [0.6, 2.5, 4.1]) parts.box(6.4, 0.18, 0.14, iron, 0, y, 1.28);
  for (let i = 0; i < 17; i++) {
    const angle = (i + 0.5) * Math.PI / 17;
    const block = new THREE.BoxGeometry(i === 8 ? 1.05 : 0.74, 0.65, 0.72);
    parts.add(block.rotateZ(angle), i === 8 ? gold : i % 2 ? trim : 0xb8c2cc,
      3.5 * Math.cos(angle), 3.1 + 3.5 * Math.sin(angle), 1.35);
  }
  for (const side of [-1, 1]) {
    const x = side * 5.6;
    parts.box(0.72, 3.1, 0.72, trim, side * 3.5, 1.55, 1.35);
    parts.add(new THREE.CylinderGeometry(1.9, 2.05, 9, 12), stone, x, 4.5, 0);
    for (const y of [0.4, 3, 8.7]) {
      parts.add(new THREE.CylinderGeometry(2.12, 2.12, 0.36, 12), trim, x, y, 0);
    }
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5;
      parts.add(new THREE.BoxGeometry(0.73, 0.9, 0.64).rotateY(angle), trim,
        x + 1.72 * Math.sin(angle), 9.35, 1.72 * Math.cos(angle));
    }
    parts.box(1.42, 3.95, 0.12, 0x9f1831, x, 6.1, 2.02);
    parts.box(1.84, 0.18, 0.22, gold, x, 8.1, 2.02);
    parts.add(new THREE.BoxGeometry(0.76, 0.76, 0.1).rotateZ(Math.PI / 4), gold, x, 6.35, 2.14);
    parts.box(0.24, 1.6, 0.14, iron, x, 6.35, 2.2);
  }
  return new THREE.Mesh(parts.build(), new THREE.MeshStandardMaterial({ vertexColors: true }));
}
