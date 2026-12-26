import * as THREE from 'three';
import type { BiomePalette } from '../data/biomes';

export function createRoadTexture(biome: BiomePalette): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = biome.roadBase;
  ctx.fillRect(0, 0, 512, 512);

  if (biome.id === 'town') {
    ctx.fillStyle='#82715b';
    ctx.fillRect(0,0,512,512);
    for(let row=0;row<20;row++){
      const h=512/20,y=row*h;
      let x=22;
      for(let col=0;col<16;col++){
        const w=col===15?490-x:29.25+Math.sin(4*col+row*5)*6;
        const tone=(Math.sin(2.6*row+3.8*col)+1)*.5;
        const color=new THREE.Color(biome.roadBase).lerp(new THREE.Color(biome.roadAccent),tone);
        const face=ctx.createLinearGradient(x,y,x+5,y+h);
        face.addColorStop(0,'#'+color.clone().multiplyScalar(1.2).getHexString());
        face.addColorStop(.24,'#'+color.getHexString());
        face.addColorStop(.92,'#'+color.clone().multiplyScalar(.92).getHexString());
        face.addColorStop(1,'#7f6b55');
        ctx.fillStyle=face;
        ctx.beginPath();
        ctx.roundRect(x+.65,y+.6,w-1.3,h-1.2,2+tone*3);
        ctx.fill();
        x+=w;
      }
    }
    const edge=ctx.createLinearGradient(0,0,512,0);
    for(const t of [0,1])edge.addColorStop(t,'#44301ca3');
    for(const t of [.18,.82])edge.addColorStop(t,'#69421d00');
    ctx.fillStyle=edge;ctx.fillRect(0,0,512,512);
    for(const x of [0,490])for(let i=0;i<12;i++){
      ctx.fillStyle=i%2?'#b7a48e':'#c1ad95';ctx.fillRect(x,i*512/12,22,41);
    }
  } else if (biome.id === 'forest') {
    // Dirt & gravel forest road matching App Store Shot 8
    for (let i = 0; i < 60; i++) {
      const x = ((i * 89) % 480) + 16;
      const y = ((i * 131) % 512);
      const rw = 28 + (i % 4) * 14;
      const rh = 18 + (i % 3) * 12;
      ctx.fillStyle = i % 2 === 0 ? biome.roadAccent : biome.roadLine;
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.ellipse(x, y, rw, rh, (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 140; i++) {
      const x = (i * 53) % 512;
      const y = (i * 97) % 512;
      ctx.fillStyle = i % 3 === 0 ? '#a89a81' : '#544a3a';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#3f5a2d';
    ctx.fillRect(0, 0, 22, 512);
    ctx.fillRect(490, 0, 22, 512);
    ctx.globalAlpha = 1;
  } else {
    // Crisp bright ivory square stone bridge tiles matching Play Store Shots 1-3
    const size = 64;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? biome.roadBase : biome.roadAccent;
        ctx.fillRect(c * size, r * size, size, size);
        ctx.strokeStyle = biome.roadLine;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(c * size + 1, r * size + 1, size - 2, size - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(c * size + 5, r * size + 5, size - 14, 10);
      }
    }
    // Decorative stone edge bands
    ctx.fillStyle = '#7e8185';
    ctx.fillRect(0, 0, 20, 512);
    ctx.fillRect(492, 0, 20, 512);
    ctx.fillStyle = '#f2efe6';
    ctx.fillRect(20, 0, 6, 512);
    ctx.fillRect(486, 0, 6, 512);
  }

  const grit=ctx.getImageData(0,0,512,512);
  let seed=197;
  for(let j=0;j<grit.data.length;j+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*27;
    for(let c=0;c<3;c++)grit.data[j+c]+=grain;
  }
  ctx.putImageData(grit,0,0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const gateTexCache = new Map<string, THREE.CanvasTexture>();

export function getGateTexture(label: string, positive: boolean, isStat: boolean): THREE.CanvasTexture {
  const key = `${label}|${positive ? 'p' : 'n'}|${isStat ? 's' : 'm'}`;
  const cached = gateTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  if (isStat) {
    grad.addColorStop(0, 'rgba(38, 178, 212, 0.92)');
    grad.addColorStop(1, 'rgba(18, 92, 178, 0.88)');
  } else if (positive) {
    grad.addColorStop(0, 'rgba(46, 176, 255, 0.92)');
    grad.addColorStop(1, 'rgba(18, 86, 218, 0.86)');
  } else {
    grad.addColorStop(0, 'rgba(248, 72, 72, 0.92)');
    grad.addColorStop(1, 'rgba(168, 18, 28, 0.88)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);

  // Subtle vertical sheen stripes
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(18, 0, 22, 192);
  ctx.fillRect(216, 0, 14, 192);

  // Bright top/bottom/side translucent frame trim
  ctx.strokeStyle = positive || isStat ? '#bdf0ff' : '#ffb8b8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 182);

  // Inner dark shadow for ultra-crisp legibility
  const fontSize = label.length >= 7 ? 42 : label.length >= 5 ? 54 : label.length >= 4 ? 66 : 84;
  ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(12, 16, 24, 0.85)';
  ctx.strokeText(label, 128, 98);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 128, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  gateTexCache.set(key, tex);

  if (gateTexCache.size > 160) {
    const firstKey = gateTexCache.keys().next().value;
    if (firstKey) {
      gateTexCache.get(firstKey)?.dispose();
      gateTexCache.delete(firstKey);
    }
  }
  return tex;
}

const barrelWoodCache = new Map<string, THREE.CanvasTexture>();

export function getBarrelTexture(isExplosive: boolean, isHero: boolean): THREE.CanvasTexture {
  const key = isExplosive ? 'exp' : isHero ? 'hero' : 'oak';
  const cached = barrelWoodCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  if (isExplosive) {
    ctx.fillStyle = '#9c231c';
  } else if (isHero) {
    ctx.fillStyle = '#b98929';
  } else {
    ctx.fillStyle = '#8d5b32';
  }
  ctx.fillRect(0, 0, 256, 128);

  // Wooden staves
  ctx.strokeStyle = isExplosive ? '#57110d' : isHero ? '#6e4e10' : '#4f3016';
  ctx.lineWidth = 3;
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,235,195,0.09)';
    ctx.fillRect(x + 4, 0, 7, 128);
  }

  // Iron hoops
  ctx.fillStyle = isHero ? '#f3ca52' : '#2e3136';
  ctx.fillRect(0, 12, 256, 12);
  ctx.fillRect(0, 104, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  barrelWoodCache.set(key, tex);
  return tex;
}

const badgeTexCache = new Map<string, THREE.CanvasTexture>();

export function getNumberBadgeTexture(text: string, variant: 'barrel' | 'squad' | 'enemy'): THREE.CanvasTexture {
  const key = `${variant}|${text}`;
  const cached = badgeTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 160, 96);

  if (variant === 'squad') {
    ctx.fillStyle = '#1d63dc';
    ctx.strokeStyle = '#dff2ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 14, 132, 68, 20);
    ctx.fill();
    ctx.stroke();
  }

  const size = text.length >= 4 ? 46 : text.length >= 3 ? 58 : 70;
  ctx.font = `900 ${size}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = variant === 'enemy' ? '#3d0909' : '#1b140d';
  ctx.strokeText(text, 80, 50);
  ctx.fillStyle = variant === 'barrel' ? '#fff7dc' : '#ffffff';
  ctx.fillText(text, 80, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  badgeTexCache.set(key, tex);

  if (badgeTexCache.size > 220) {
    const firstKey = badgeTexCache.keys().next().value;
    if (firstKey) {
      badgeTexCache.get(firstKey)?.dispose();
      badgeTexCache.delete(firstKey);
    }
  }
  return tex;
}

export function clearTextureCaches(): void {
  for (const t of gateTexCache.values()) t.dispose();
  gateTexCache.clear();
  for (const t of barrelWoodCache.values()) t.dispose();
  barrelWoodCache.clear();
  for (const t of badgeTexCache.values()) t.dispose();
  badgeTexCache.clear();
}
