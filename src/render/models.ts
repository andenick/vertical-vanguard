import * as THREE from 'three';
import { ModelParts } from './geometry';
import type { BarrelReward, BossKind } from '../sim/types';

export function buildRewardIconMesh(reward: BarrelReward): THREE.Group {
  const group = new THREE.Group();

  // Each collectible rotates as one rigid mesh above the barrel. Keep colors
  // in the geometry so even the six-barrel minigun costs a single draw call.
  const parts = new ModelParts();
  const navy = 0x17203b, steel = 0xb2d3e4, brass = 0xffb928, ivory = 0xffedaa;
  if (reward.kind === 'soldiers') {
    const count = reward.amount >= 6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? 0 : (i - .5) * .53;
      parts.add(new THREE.CylinderGeometry(.26, .2, .42, 8), 0x1662ed, x, .25, 0);
      parts.add(new THREE.CylinderGeometry(.22, .22, .095, 8), navy, x, .16, 0);
      parts.add(new THREE.SphereGeometry(.186, 10, 7), 0xffc99f, x, .58, 0);
      parts.add(new THREE.SphereGeometry(.24, 10, 5, 0, Math.PI * 2, Math.PI / 2), 0x339aff, x, .62, 0);
      parts.add(new THREE.CylinderGeometry(.25, .25, .06, 10), steel, x, .63, 0);
      parts.box(.105, .11, .23, brass, x, .87, 0);
    }
  } else if (reward.kind === 'weapon') {
    const tier = reward.tier;
    const barrel = (radius: number, length: number, color: number, y: number, z: number, x = 0) =>
      parts.add(new THREE.CylinderGeometry(radius, radius, length, 8).rotateX(Math.PI / 2), color, x, y, z);
    parts.box(.24, .32, .54, tier >= 4 ? navy : 0x924629, 0, .31, .61);
    parts.box(.28, .36, .09, brass, 0, .31, .86);
    parts.box(.35, .38, .6, tier >= 4 ? brass : steel, 0, .4, .1);
    parts.box(.19, .25, .18, navy, 0, .15, .13);
    parts.box(.25, .075, .31, 0x392736, 0, .49, .59);
    for (const side of [-1, 1]) {
      parts.box(.04, .09, .44, navy, side * .18, .43, .1);
      parts.box(.045, .055, .17, tier === 5 ? 0x29f8ff : ivory, side * .19, .43, .19);
    }
    if (tier === 4) {
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        barrel(.067, .84, steel, .42 + Math.sin(angle) * .16, -.56, Math.cos(angle) * .16);
      }
      barrel(.25, .1, navy, .42, -.81);
      barrel(.25, .1, brass, .42, -.36);
      barrel(.21, .38, navy, .29, .1, .26);
      for (let i = 0; i < 4; i++) {
        barrel(.055, .28, brass, .1 + i * .1, .12, -.25);
      }
    } else if (tier === 6) {
      // Wide open muzzle and two bright reserve shells on the carriage.
      barrel(.26, .91, navy, .42, -.55);
      barrel(.29, .17, steel, .42, -.33);
      barrel(.31, .18, brass, .42, -.94);
      barrel(.195, .028, 0x21151c, .42, -1.04);
      for (const side of [-1, 1]) {
        barrel(.111, .62, 0xe84a1a, .36, .1, side * .31);
        barrel(.117, .09, brass, .36, .33, side * .31);
        parts.add(new THREE.ConeGeometry(.11, .21, 8).rotateX(-Math.PI / 2), ivory, side * .31, .36, -.312);
      }
    } else if (tier === 5) {
      // Exposed plasma core with two insulated rails and split focusing collar.
      barrel(.13, .98, 0x26f3ff, .42, -.62);
      for (const z of [-.31, -.56, -.81]) barrel(.18, .067, brass, .42, z);
      for (const side of [-1, 1]) {
        parts.box(.08, .15, .96, steel, side * .205, .42, -.56);
        parts.box(.085, .16, .2, navy, side * .205, .42, -.94);
      }
      parts.box(.16, .13, .38, 0x26f3ff, 0, .62, .06);
    } else {
      const radius = tier === 3 ? .16 : .108;
      barrel(radius, .75, navy, .42, -.48);
      barrel(radius * 1.28, .13, brass, .42, -.78);
      barrel(radius * 1.22, .11, steel, .42, -.3);
      if (tier === 2) barrel(.102, .42, navy, .68, .11);
    }
    group.rotation.y = 1.02;
    group.scale.setScalar(tier >= 4 ? 1.27 : 1.12);
  } else if (reward.kind === 'fireRate') {
    for (const y of [.28, .68]) {
      for (const side of [-1, 1]) {
        parts.add(new THREE.BoxGeometry(.6, .2, .23).rotateZ(-side * .63), brass, side * .2, y, 0);
      }
    }
  } else if (reward.kind === 'explosive') {
    parts.add(new THREE.SphereGeometry(.39, 12, 8), navy, 0, .4, 0);
    parts.add(new THREE.CylinderGeometry(.13, .15, .16, 8), brass, 0, .8, 0);
    parts.add(new THREE.CylinderGeometry(.046, .046, .33, 6).rotateZ(-.65), ivory, .085, .97, 0);
    parts.add(new THREE.OctahedronGeometry(.175).scale(1, 1.35, 1), 0xff5709, .19, 1.14, 0);
    parts.add(new THREE.CylinderGeometry(.4, .4, .125, 12), 0xee2924, 0, .4, 0);
  } else {
    parts.add(new THREE.SphereGeometry(.39, 12, 8), brass, 0, .41, 0);
    parts.add(new THREE.CylinderGeometry(.4, .4, .11, 12), navy, 0, .4, 0);
    parts.box(.1, .32, .09, ivory, 0, .31, .38);
    parts.add(new THREE.TorusGeometry(.34, .12, 6, 10, Math.PI).rotateY(1.57), 0xe02432, 0, .67, 0);
  }
  const mesh = new THREE.Mesh(parts.build(), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .4, metalness: .24,
  }));
  group.add(mesh);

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

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(1.24, .87, 2.1, 8).scale(1, 1, .69), bodyMat,
  );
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

  const head = new THREE.Mesh(new THREE.CylinderGeometry(.64, .5, 1, 8).scale(1, 1, .94), bodyMat);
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

  // Bake the pauldrons, face guard and cuirass into one rigid armor layer.
  const armor = new ModelParts();
  const demon = kind === 'inferno_demon';
  const siege = kind === 'siege_colossus';
  const orc = kind === 'orc_warlord';
  const trim = demon ? 0xf24d19 : orc ? 0xb7c3c8 : 0xffbc36;
  const core = siege ? 0x68efff : demon ? 0xffbc2e : orc ? 0xa72c1d : 0xec3221;
  const iron = 0x29283b;
  armor.add(new THREE.CylinderGeometry(1, 1, .25, 8).scale(1, 1, .74), iron, 0, 1.28, 0);
  armor.box(.51, .29, .14, trim, 0, 1.29, .72);
  armor.add(new THREE.OctahedronGeometry(.42).scale(1, 1.16, .69), trim, 0, 2.55, .79);
  armor.add(new THREE.OctahedronGeometry(.26), core, 0, 2.55, .95);
  for (const side of [-1, 1]) {
    const x = side * 1.25;
    armor.add(new THREE.CylinderGeometry(.67, .65, .19, 10), trim, x, 2.92, 0);
    armor.add(new THREE.BoxGeometry(1.1, .2, .17).rotateZ(side * .45), iron, side * .54, 2.73, .68);
    armor.add(new THREE.BoxGeometry(.52, .13, .22).rotateZ(side * .26), trim, side * .26, 3.77, .57);
    armor.box(.84, .27, 1.12, iron, side * .55, .16, .12);
    armor.box(.72, .12, .16, trim, side * .55, .68, .39);
    if (orc || demon) {
      armor.add(new THREE.ConeGeometry(.14, .49, 6).rotateZ(-side * .34), 0xffdfae, side * .36, 3.36, .61);
      armor.add(new THREE.ConeGeometry(.22, .77, 6).rotateZ(-side * .6), trim, side * 1.64, 3.41, 0);
    } else {
      armor.box(.25, .45, .23, iron, side * .31, 3.27, .54);
      armor.box(.1, .29, .14, trim, side * .27, 3.27, .63);
    }
    if (siege) {
      armor.add(new THREE.CylinderGeometry(.37, .55, 1.75, 8), iron, x, 3.32, -.56);
      armor.add(new THREE.CylinderGeometry(.39, .39, .18, 8), core, x, 4.18, -.56);
    }
  }
  if (kind === 'crimson_juggernaut') {
    armor.add(new THREE.TorusGeometry(.5, .16, 6, 12, Math.PI).rotateY(1.57), core, 0, 3.99, 0);
  }
  const plating = new THREE.Mesh(armor.build(), new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .36, roughness: .46,
  }));
  plating.castShadow = true;
  root.add(plating);

  // Orc back war-banner or Demon wings
  if (kind === 'orc_warlord') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), accentMat);
    pole.position.set(0, 3.8, -0.75);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.12), weaponMat);
    flag.position.set(0, 4.5, -0.75);
    root.add(pole, flag);
  } else if (kind === 'inferno_demon') {
    const membrane = new THREE.Shape();
    membrane.moveTo(.84, -.42);
    membrane.lineTo(.65, .64);
    membrane.lineTo(-.43, 1.68);
    membrane.lineTo(-1.45, 1.22);
    membrane.quadraticCurveTo(-.88, .91, -1.33, -.44);
    membrane.quadraticCurveTo(-.69, .05, -.37, -.85);
    membrane.quadraticCurveTo(.16, -.25, .5, -.91);
    membrane.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(membrane, {
      depth: .14, bevelEnabled: false, curveSegments: 5,
    });
    const wingL = new THREE.Mesh(wingGeo, accentMat);
    wingL.position.set(-1.6, 3.2, -0.65);
    wingL.rotation.set(0.15, -0.35, 0.08);
    const wingR = wingL.clone();
    wingR.position.x = 1.6;
    wingR.scale.x = -1;
    wingR.rotation.set(0.15, 0.35, -0.08);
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
  const weaponHead = siege ? new THREE.BoxGeometry(1.17, .94, .85)
    : demon ? new THREE.OctahedronGeometry(.72).scale(.75, 1.22, 1)
    : orc ? new THREE.CylinderGeometry(.65, .4, .39, 7).rotateZ(Math.PI / 2)
    : new THREE.DodecahedronGeometry(.71);
  const axeHead = new THREE.Mesh(weaponHead, weaponMat);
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
