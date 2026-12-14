// Ember Tide rendering: the whole lake is drawn on one canvas — dusk sky,
// pier and fisher, the line and the fish on it, the counted catch, the day
// log and the tackle shop — so every screenshot shows the complete game.

import { RARITY_COLOR, formatWeight } from './fish.js';
import { SHOP_ITEMS, nextPrice, levelPips } from './shop.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const FISHER = { x: 196, feetY: WATER_Y - 6 };

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(16,20,36,0.82)') {
  ctx.save(); ctx.shadowColor='rgba(0,0,0,0.45)'; ctx.shadowBlur=18; ctx.shadowOffsetY=6;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke(); ctx.restore();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- sky, sun and far shore ---------------------------------------------

function drawSky(ctx, state, t) {
  const dusk = clamp((state.clockMinutes - 17 * 60) / 180, 0, 1);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, dusk > 0.5 ? '#23204d' : '#35618f');
  grad.addColorStop(0.45, dusk > 0.5 ? '#8e4a7d' : '#7fb2d9');
  grad.addColorStop(0.78, '#f28c6b');
  grad.addColorStop(1, '#ffc46b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  // low sun with a halo, sinking as the day runs out
  const sunX = 760, sunY = lerp(150, WATER_Y - 78, clamp((state.clockMinutes - 360) / 840, 0, 1));
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)');
  halo.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd98e';
  ctx.fill();

  // drifting clouds
  ctx.fillStyle = 'rgba(255,240,220,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-36, 8, 20], [8, -12, 20]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // early stars up top and birds heading home
  ctx.fillStyle='rgba(255,246,214,0.8)';
  for(let i=0;i<42;i++){const sx=(i*173)%1280, sy=18+((i*61)%120); ctx.globalAlpha=0.25+((i*37)%60)/100; ctx.fillRect(sx,sy,2,2);}
  ctx.globalAlpha=1; ctx.strokeStyle='rgba(38,32,64,0.75)'; ctx.lineWidth=2.4; ctx.lineCap='round';
  for(let i=0;i<7;i++){const bx=430+i*74+Math.sin(t*0.7+i)*8, by=118+((i*29)%54)+Math.sin(t*2+i*1.7)*4, flap=Math.sin(t*7+i*2)*5;
    ctx.beginPath(); ctx.moveTo(bx-13,by+flap); ctx.quadraticCurveTo(bx-4,by-6,bx,by); ctx.quadraticCurveTo(bx+5,by-6,bx+14,by+flap); ctx.stroke();}
  // two mountain ridges and a pine shoreline
  ridge(ctx, 318, '#4a4e7a', [0, 90, 210, 330, 470, 620, 780, 940, 1100, 1280], [70, 130, 84, 150, 96, 140, 88, 132, 92, 120]);
  ridge(ctx, 392, '#2f3a5c', [0, 150, 320, 520, 700, 900, 1080, 1280], [46, 84, 52, 92, 58, 86, 50, 70]);
  ctx.fillStyle = '#22304a';
  for (let x = 330; x < W; x += 26) {
    const hgt = 26 + ((x * 37) % 23);
    pine(ctx, x, WATER_Y - 8, hgt);
  }
  // sun disc sitting in the valley so the sunset actually reads
  const sg=ctx.createRadialGradient(sunX,sunY,4,sunX,sunY,86);
  sg.addColorStop(0,'rgba(255,236,180,0.95)'); sg.addColorStop(0.42,'rgba(255,190,110,0.55)'); sg.addColorStop(1,'rgba(255,150,90,0)');
  ctx.fillStyle=sg; ctx.fillRect(sunX-90,sunY-90,180,180);
  ctx.beginPath(); ctx.arc(sunX,sunY,30,0,Math.PI*2); ctx.fillStyle='#ffe3a3'; ctx.fill();
  ctx.beginPath(); ctx.arc(sunX,sunY,30,0,Math.PI*2); ctx.strokeStyle='rgba(255,160,90,0.8)'; ctx.lineWidth=3; ctx.stroke();
  // little lantern boat anchored off the far shore
  const bx=884+Math.sin(t*0.8)*4, by=WATER_Y-16+Math.sin(t*1.6)*2;
  ctx.fillStyle='#2c2340'; ctx.beginPath(); ctx.moveTo(bx-52,by); ctx.lineTo(bx+54,by); ctx.lineTo(bx+36,by+17); ctx.lineTo(bx-34,by+17); ctx.closePath(); ctx.fill();
  ctx.fillRect(bx-3,by-58,5,58); ctx.beginPath(); ctx.moveTo(bx+2,by-56); ctx.lineTo(bx+40,by-8); ctx.lineTo(bx+2,by-8); ctx.closePath();
  ctx.fillStyle='rgba(255,238,214,0.92)'; ctx.fill();
  const bl=ctx.createRadialGradient(bx-30,by-30,2,bx-30,by-30,42);
  bl.addColorStop(0,'rgba(255,205,120,0.9)'); bl.addColorStop(1,'rgba(255,180,90,0)');
  ctx.fillStyle=bl; ctx.fillRect(bx-74,by-74,88,88);
  roundRect(ctx,bx-37,by-40,14,19,3); ctx.fillStyle='#ffd98e'; ctx.fill(); ctx.strokeStyle='#2c2340'; ctx.lineWidth=2; ctx.stroke();
}

function ridge(ctx, baseY, color, xs, hs) {
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  xs.forEach((x, i) => ctx.lineTo(x, baseY - hs[i] + 60));
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function pine(ctx, x, baseY, hgt) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - hgt);
  ctx.lineTo(x - hgt * 0.34, baseY);
  ctx.lineTo(x + hgt * 0.34, baseY);
  ctx.closePath();
  ctx.fill();
}

// ---- water ---------------------------------------------------------------

function drawWater(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, '#3d8fa8');
  grad.addColorStop(0.3, '#256b8c');
  grad.addColorStop(0.72, '#174a6e');
  grad.addColorStop(1, '#0b2a47');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  ctx.fillStyle = 'rgba(255,205,130,0.55)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 6;
    const spread = 26 + i * 3.4;
    const x = 760 + Math.sin(t * 2.2 + i * 1.7) * spread * 0.55 + ((i * 53) % 41) - 20;
    ctx.fillRect(x - spread * 0.32, y, spread * 0.64, 2.2);
  }

  // moving wavelets
  ctx.strokeStyle = 'rgba(190,230,245,0.4)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 22 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.018 + t * 1.6 + row * 1.3) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // ambient fish silhouettes cruising under the surface
  for (const f of state.ambientFish) {
    const x = f.x + Math.sin(t * f.speed + f.phase) * 60;
    const y = f.y + Math.sin(t * 0.9 + f.phase * 2) * 8;
    drawFishShape(ctx, x, y, f.size*1.25, f.dir, 'rgba(16,64,86,0.72)', 'rgba(120,200,215,0.5)', t * 6 + f.phase);
  }

  // bubbles, seaweed and rocks fill the lower water
  ctx.strokeStyle='rgba(190,240,255,0.5)'; ctx.lineWidth=1.4;
  for(let i=0;i<26;i++){const bx=360+((i*97)%560), by=WATER_Y+44+((i*53+Math.floor(t*14*(1+i%3)))%230);
    ctx.beginPath(); ctx.arc(bx,by,2+(i%4),0,Math.PI*2); ctx.stroke();}
  ctx.strokeStyle='rgba(38,122,92,0.75)'; ctx.lineWidth=5; ctx.lineCap='round';
  for(let i=0;i<16;i++){const x=520+i*28+((i*31)%13), sway=Math.sin(t*1.5+i*1.3)*10;
    ctx.beginPath(); ctx.moveTo(x,H); ctx.quadraticCurveTo(x+sway,H-54,x-sway,H-96-((i*23)%44)); ctx.stroke();}
  ctx.fillStyle='rgba(24,44,66,0.9)';
  for(const [x,y,rx,ry] of [[392,694,74,24],[906,700,96,28],[660,712,120,24]]){
    ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,Math.PI,Math.PI*2); ctx.fill();}
  // reeds at the near shore
  ctx.strokeStyle = '#2e5e4e';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = 8 + i * 13 + ((i * 29) % 7);
    const sway = Math.sin(t * 1.4 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 60, x + sway, H - 92 - ((i * 17) % 34));
    ctx.stroke();
  }
  // lily pads
  for (const [x, y, r] of [[420, 612, 30], [486, 640, 22], [880, 628, 34], [952, 596, 20]]) {
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(t + x) * 2, r, r * 0.34, 0, 0.4, Math.PI * 2 - 0.4);
    ctx.fillStyle = '#2f7d5b';
    ctx.fill();
    ctx.fillStyle='#ffb7c9'; ctx.beginPath(); ctx.arc(x+r*0.35,y-4+Math.sin(t+x)*2,5,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff3b0'; ctx.beginPath(); ctx.arc(x+r*0.35,y-4+Math.sin(t+x)*2,2,0,Math.PI*2); ctx.fill();
  }
  // fireflies over the reeds at dusk
  for(let i=0;i<18;i++){const fx=30+((i*149)%880), fy=560+((i*67)%130)+Math.sin(t*2.2+i*2.4)*9;
    ctx.globalAlpha=0.35+0.55*Math.abs(Math.sin(t*1.8+i)); ctx.fillStyle='#ffe98a';
    ctx.beginPath(); ctx.arc(fx+Math.sin(t+i)*12,fy,2.4,0,Math.PI*2); ctx.fill();}
  ctx.globalAlpha=1;
}

// ---- fish shape ----------------------------------------------------------

export function drawFishShape(ctx, x, y, size, dir, color, belly, wiggle = 0) {
  const tailSwing = Math.sin(wiggle) * size * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // tail
  ctx.beginPath();
  ctx.moveTo(-size * 0.82, 0);
  ctx.lineTo(-size * 1.35, -size * 0.5 + tailSwing);
  ctx.lineTo(-size * 1.22, tailSwing * 0.4);
  ctx.lineTo(-size * 1.35, size * 0.5 + tailSwing);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  // body
  const body = ctx.createLinearGradient(0, -size * 0.55, 0, size * 0.55);
  body.addColorStop(0, color);
  body.addColorStop(1, belly);
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.52, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  // dorsal fin and gill curve
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, -size * 0.44);
  ctx.quadraticCurveTo(size * 0.05, -size * 0.85, size * 0.42, -size * 0.4);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.45, 0, size * 0.34, -1.1, 1.1);
  ctx.strokeStyle = 'rgba(20,30,50,0.35)';
  ctx.lineWidth = Math.max(1.4, size * 0.05);
  ctx.stroke();
  // stripes
  ctx.strokeStyle = 'rgba(20,30,50,0.22)';
  for (const sx of [-0.45, -0.1, 0.22]) {
    ctx.beginPath();
    ctx.arc(size * sx, 0, size * 0.4, -1.15, 1.15);
    ctx.stroke();
  }
  // scale arcs, pectoral fin and a wet highlight
  ctx.strokeStyle='rgba(255,255,255,0.28)'; ctx.lineWidth=Math.max(1,size*0.035);
  for(let row=-1;row<=1;row++) for(let col=0;col<4;col++){
    ctx.beginPath(); ctx.arc(size*(-0.55+col*0.3),size*row*0.24,size*0.17,-1.2,1.2); ctx.stroke();}
  ctx.beginPath(); ctx.moveTo(size*0.18,size*0.22);
  ctx.quadraticCurveTo(size*0.42,size*0.52,size*0.08,size*0.58);
  ctx.quadraticCurveTo(size*0.02,size*0.38,size*0.18,size*0.22); ctx.closePath();
  ctx.fillStyle=color; ctx.globalAlpha=0.85; ctx.fill(); ctx.globalAlpha=1;
  ctx.beginPath(); ctx.ellipse(size*0.05,-size*0.3,size*0.55,size*0.13,-0.08,0,Math.PI*2);
  ctx.fillStyle='rgba(255,255,255,0.22)'; ctx.fill();
  // eye and mouth
  ctx.beginPath();
  ctx.arc(size * 0.62, -size * 0.14, size * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.66, -size * 0.14, size * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = '#14213d';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.9, size * 0.1, size * 0.13, 0.4, 2.4);
  ctx.strokeStyle = 'rgba(20,30,50,0.55)';
  ctx.lineWidth = Math.max(1.4, size * 0.05);
  ctx.stroke();
  ctx.restore();
}

// ---- the giant bluefin tuna -------------------------------------------------
// Drawn apart from the lake fish: a torpedo body, metallic blue back over a
// silver belly, sickle tail, and the row of yellow finlets a real bluefin
// carries. `size` is the body's half-length, so the whole fish spans about
// 2.5 * size nose to tail-tip.

export function drawTunaShape(ctx, x, y, size, dir, wiggle = 0) {
  const tailSwing = Math.sin(wiggle) * size * 0.10;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // sickle tail: two long crescent lobes on a narrow peduncle
  ctx.fillStyle = '#16365e';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.88, s * size * 0.05 + tailSwing * 0.4);
    ctx.quadraticCurveTo(-size * 1.28, s * size * 0.34 + tailSwing, -size * 1.46, s * size * 0.62 + tailSwing);
    ctx.quadraticCurveTo(-size * 1.18, s * size * 0.30 + tailSwing, -size * 0.94, s * size * 0.10 + tailSwing * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  // torpedo body: pointed nose, deepest just behind the gill, narrow tail stock
  const body = ctx.createLinearGradient(0, -size * 0.42, 0, size * 0.42);
  body.addColorStop(0, '#123a68');
  body.addColorStop(0.38, '#1d5b9e');
  body.addColorStop(0.62, '#7fb2d9');
  body.addColorStop(0.8, '#e8f1f8');
  body.addColorStop(1, '#c8dcea');
  ctx.beginPath();
  ctx.moveTo(size * 1.02, size * 0.02);                       // nose
  ctx.quadraticCurveTo(size * 0.72, -size * 0.34, size * 0.25, -size * 0.42);
  ctx.quadraticCurveTo(-size * 0.45, -size * 0.40, -size * 0.92, -size * 0.10);
  ctx.lineTo(-size * 0.92, size * 0.10);
  ctx.quadraticCurveTo(-size * 0.45, size * 0.40, size * 0.25, size * 0.42);
  ctx.quadraticCurveTo(size * 0.72, size * 0.34, size * 1.02, size * 0.02);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  // dark back sheen + wet highlight along the flank
  ctx.beginPath();
  ctx.ellipse(size * 0.05, -size * 0.27, size * 0.72, size * 0.13, -0.04, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,32,64,0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size * 0.1, -size * 0.12, size * 0.6, size * 0.07, -0.03, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  ctx.fill();
  // first dorsal fin (tall, dark) and second dorsal + anal fin (yellow-edged)
  ctx.fillStyle = '#16365e';
  ctx.beginPath();
  ctx.moveTo(size * 0.34, -size * 0.38);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.72, -size * 0.06, -size * 0.40);
  ctx.closePath();
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.52, s * size * 0.30);
    ctx.quadraticCurveTo(-size * 0.66, s * size * 0.50, -size * 0.80, s * size * 0.24);
    ctx.closePath();
    ctx.fillStyle = '#f2c14e';
    ctx.fill();
  }
  // yellow finlets marching down the tail stock, top and bottom
  ctx.fillStyle = '#f2c14e';
  for (let i = 0; i < 5; i++) {
    const fx = -size * (0.62 + i * 0.075);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx, s * size * (0.26 - i * 0.035));
      ctx.lineTo(fx - size * 0.045, s * size * (0.35 - i * 0.045));
      ctx.lineTo(fx - size * 0.09, s * size * (0.24 - i * 0.035));
      ctx.closePath();
      ctx.fill();
    }
  }
  // pectoral fin, swept back
  ctx.beginPath();
  ctx.moveTo(size * 0.42, size * 0.16);
  ctx.quadraticCurveTo(size * 0.10, size * 0.52, -size * 0.08, size * 0.56);
  ctx.quadraticCurveTo(size * 0.14, size * 0.34, size * 0.30, size * 0.24);
  ctx.closePath();
  ctx.fillStyle = 'rgba(22,54,94,0.9)';
  ctx.fill();
  // lateral line and gill curve
  ctx.strokeStyle = 'rgba(16,42,74,0.45)';
  ctx.lineWidth = Math.max(1.6, size * 0.016);
  ctx.beginPath();
  ctx.moveTo(size * 0.78, -size * 0.02);
  ctx.quadraticCurveTo(0, size * 0.06, -size * 0.88, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size * 0.52, 0, size * 0.34, -1.15, 1.15);
  ctx.stroke();
  // eye and open mouth straining on the hook
  ctx.beginPath();
  ctx.arc(size * 0.72, -size * 0.13, size * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = '#0b1c30';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(size * 0.74, -size * 0.155, size * 0.02, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size * 0.95, size * 0.09, size * 0.085, size * 0.055, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#5e2430';
  ctx.fill();
  ctx.restore();
}

// ---- pier, fisher, rod and line ------------------------------------------

function rodTip(state) {
  const bend = state.phase === 'reel' ? state.tension / 100 : state.phase === 'bite' ? 0.25 : 0.06;
  return { x: 372 - bend * 46, y: 268 + bend * 66, bend };
}

function drawPierAndFisher(ctx, state, t) {
  // pier deck and posts
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, WATER_Y - 14, 318, 16);
  ctx.fillStyle = '#7d5836';
  for (let x = 4; x < 318; x += 34) ctx.fillRect(x, WATER_Y - 14, 30, 5);
  ctx.fillStyle = '#54382a';
  for (const x of [26, 128, 232, 300]) ctx.fillRect(x, WATER_Y, 14, 118);

  // pier props: barrel, crate, coiled rope and bunting flags
  ctx.fillStyle='#7a4f2c'; roundRect(ctx,18,WATER_Y-58,34,44,7); ctx.fill();
  ctx.strokeStyle='rgba(50,32,18,0.75)'; ctx.lineWidth=3;
  for(const yy of [WATER_Y-48,WATER_Y-34,WATER_Y-20]){ctx.beginPath();ctx.moveTo(18,yy);ctx.lineTo(52,yy);ctx.stroke();}
  ctx.fillStyle='#96683c'; ctx.fillRect(258,WATER_Y-46,42,32);
  ctx.strokeStyle='rgba(60,40,20,0.7)'; ctx.lineWidth=2.5; ctx.strokeRect(258,WATER_Y-46,42,32);
  ctx.beginPath();ctx.moveTo(258,WATER_Y-46);ctx.lineTo(300,WATER_Y-14);ctx.moveTo(300,WATER_Y-46);ctx.lineTo(258,WATER_Y-14);ctx.stroke();
  ctx.strokeStyle='#c9a86a'; ctx.lineWidth=3;
  for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(96,WATER_Y-18-i*4,20-i*4,6,0,0,Math.PI*2);ctx.stroke();}
  ctx.strokeStyle='rgba(255,240,210,0.65)'; ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(70,WATER_Y-126);ctx.quadraticCurveTo(190,WATER_Y-104,306,WATER_Y-122);ctx.stroke();
  const flagCols=['#e63946','#ffd166','#57cc99','#8ecae6','#ff8c42'];
  for(let i=0;i<9;i++){const fx=88+i*25, fy=WATER_Y-121+Math.sin(i/8*Math.PI)*13;
    ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+15,fy+1);ctx.lineTo(fx+7,fy+15);ctx.closePath();
    ctx.fillStyle=flagCols[i%5];ctx.fill();}
  // lantern post — brighter with the harbour lantern upgrade
  const glow = 0.35 + state.upgrades.lantern * 0.22;
  ctx.fillStyle = '#3d2c22';
  ctx.fillRect(66, WATER_Y - 128, 7, 116);
  ctx.fillRect(66, WATER_Y - 128, 34, 6);
  const lamp = ctx.createRadialGradient(96, WATER_Y - 104, 2, 96, WATER_Y - 104, 92);
  lamp.addColorStop(0, `rgba(255,205,120,${glow})`);
  lamp.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, WATER_Y - 200, 200, 200);
  roundRect(ctx, 86, WATER_Y - 120, 20, 30, 4);
  ctx.fillStyle = '#ffd98e';
  ctx.fill();
  ctx.strokeStyle = '#3d2c22';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // creel basket with today's counted catch peeking out
  ctx.fillStyle = '#8a623d';
  ctx.beginPath();
  ctx.moveTo(118, WATER_Y - 14);
  ctx.lineTo(128, WATER_Y - 52);
  ctx.lineTo(176, WATER_Y - 52);
  ctx.lineTo(186, WATER_Y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(124 + i * 4, WATER_Y - 24 - i * 10);
    ctx.lineTo(180 - i * 4, WATER_Y - 24 - i * 10);
    ctx.stroke();
  }
  if (state.catchCount > 0) {
    drawFishShape(ctx, 152, WATER_Y - 58, 17, 1, '#f2a65a', '#ffe3b3', t * 3);
  }
  text(ctx, `× ${state.catchCount}`, 152, WATER_Y - 86, 21, '#ffe9bd', 'center', '700');

  // the fisher: boots, coat, hat, arms to the rod
  const fx = FISHER.x, fy = FISHER.feetY;
  const lean = state.phase === 'reel' ? -state.tension * 0.05 : Math.sin(t * 1.2) * 1.5;
  ctx.strokeStyle = '#26324e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 62); ctx.lineTo(fx - 16, fy - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 8, fy - 62); ctx.lineTo(fx + 22, fy - 4); ctx.stroke();
  ctx.fillStyle = '#1b2438';
  ctx.fillRect(fx - 30, fy - 10, 26, 9);
  ctx.fillRect(fx + 10, fy - 10, 26, 9);
  // coat
  ctx.beginPath();
  ctx.moveTo(fx - 24, fy - 58);
  ctx.quadraticCurveTo(fx - 28 + lean, fy - 122, fx - 6 + lean, fy - 138);
  ctx.lineTo(fx + 22 + lean, fy - 132);
  ctx.quadraticCurveTo(fx + 30, fy - 96, fx + 24, fy - 58);
  ctx.closePath();
  ctx.fillStyle = '#b3543f';
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(fx - 24, fy - 72, 48, 7);
  // head and wide hat
  ctx.beginPath();
  ctx.arc(fx + 6 + lean, fy - 152, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#e8b48c';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(fx + 6 + lean, fy - 164, 34, 8, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = '#e9c46a';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(fx + 6 + lean, fy - 172, 18, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // scarf, eye and a grin
  ctx.fillStyle='#ffd166'; roundRect(ctx,fx-8+lean,fy-140,34,11,5); ctx.fill();
  ctx.beginPath();ctx.moveTo(fx-2+lean,fy-132);ctx.lineTo(fx+8+lean,fy-132);ctx.lineTo(fx+2+lean,fy-104);ctx.closePath();ctx.fill();
  ctx.fillStyle='#26324e'; ctx.beginPath();ctx.arc(fx+15+lean,fy-153,2.4,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#8a5638';ctx.lineWidth=2;ctx.beginPath();ctx.arc(fx+14+lean,fy-145,6,0.2,2.2);ctx.stroke();
  // arms gripping the rod
  const hand = { x: fx + 52 + lean, y: fy - 118 };
  ctx.strokeStyle = '#b3543f';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(fx + 16 + lean, fy - 126); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 10 + lean, fy - 112); ctx.lineTo(hand.x - 22, hand.y + 16); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 7, 0, Math.PI * 2); ctx.fill();

  // rod, bent by the fight
  const tip = rodTip(state);
  ctx.beginPath();
  ctx.moveTo(hand.x - 34, hand.y + 26);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.55) - 26, tip.x, tip.y);
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hand.x - 16, hand.y + 18, 10, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  return tip;
}

function drawLineAndCatch(ctx, state, tip, t) {
  const target = state.lineEnd;
  if (!target) return;
  const hookedTuna = state.phase === 'reel' && state.hooked?.species.tuna;
  // the giant tuna breaches mid-frame, clamped so it never swallows the
  // pier or the catch log; the line runs taut to its mouth
  const tunaSize = 222;
  const tunaX = clamp(target.x + 95, 580, 645);
  const tunaY = WATER_Y + 38 + Math.sin(t * 5.2) * 7;
  const lineTo = hookedTuna ? { x: tunaX - tunaSize * 0.95, y: tunaY + tunaSize * 0.36 } : target;
  const sag = state.phase === 'reel' ? 6 : 42;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + lineTo.x) / 2, Math.max(tip.y, lineTo.y) + sag, lineTo.x, lineTo.y);
  ctx.strokeStyle = 'rgba(240,248,255,0.92)';
  ctx.lineWidth = hookedTuna ? 2.6 : 2;
  ctx.stroke();

  if (state.phase === 'reel' && state.hooked) {
    const f = state.hooked;
    if (hookedTuna) {
      const thrash = Math.sin(t * 7) * 0.07;
      // white water where the giant breaks the surface
      ctx.fillStyle = 'rgba(225,246,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(tunaX, WATER_Y + 96, tunaSize * 1.25, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(tunaX, tunaY);
      ctx.rotate(-0.30 + thrash);
      drawTunaShape(ctx, 0, 0, tunaSize, -1, t * 9);
      ctx.restore();
      // hook in the lip
      ctx.beginPath();
      ctx.arc(lineTo.x + 10, lineTo.y - 4, 9, 0.4, 4.6);
      ctx.strokeStyle = '#e8e8e8';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      // a big splash crown around the breach
      ctx.strokeStyle = 'rgba(220,245,255,0.9)';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI * (0.08 + i * 0.085);
        const r = 150 + Math.sin(t * 9 + i * 2) * 26;
        ctx.beginPath();
        ctx.moveTo(tunaX + Math.cos(a) * r * 0.55, WATER_Y + 88);
        ctx.lineTo(tunaX + Math.cos(a) * r, WATER_Y + 88 + Math.sin(a) * r * 0.55);
        ctx.stroke();
      }
      panel(ctx, tunaX - 240, tunaY - 218, 480, 50, 'rgba(90,36,64,0.92)');
      text(ctx, `✦ GIANT TUNA on the line! ${formatWeight(f.weightKg)} ✦`, tunaX, tunaY - 193, 27, '#ffe9bd', 'center', '900');
      ctx.fillStyle = '#fff3b0';
      for (let i = 0; i < 16; i++) { const a = t * 3 + i * 2.4, rr = 190 + ((i * 37) % 90);
        ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(t * 5 + i));
        ctx.beginPath(); ctx.arc(tunaX + Math.cos(a) * rr, tunaY + Math.sin(a) * rr * 0.42, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else {
    const size = 46 + Math.min(58, f.weightKg * 8);
    const thrash = Math.sin(t * 11) * 0.16;
    ctx.save();
    ctx.translate(target.x, target.y + 16);
    ctx.rotate(-0.5 + thrash);
    drawFishShape(ctx, 0, 0, size, -1, f.species.color, f.species.belly, t * 13);
    ctx.restore();
    // hook in the lip
    ctx.beginPath();
    ctx.arc(target.x + 4, target.y + 2, 7, 0.4, 4.6);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // splash crown around the fighting fish
    ctx.strokeStyle = 'rgba(220,245,255,0.85)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.15 + i * 0.12);
      const r = 34 + Math.sin(t * 9 + i * 2) * 9;
      ctx.beginPath();
      ctx.moveTo(target.x + Math.cos(a) * r * 0.5, WATER_Y + 6);
      ctx.lineTo(target.x + Math.cos(a) * r, WATER_Y + 6 + Math.sin(a) * r * 0.62);
      ctx.stroke();
    }
    panel(ctx,target.x-150,target.y-92,300,40,'rgba(90,36,64,0.88)');
    text(ctx, `✦ ${f.name} on the line! ✦`, target.x, target.y - 71, 22, '#ffe9bd', 'center', '800');
    ctx.fillStyle='#fff3b0';
    for(let i=0;i<10;i++){const a=t*3+i*2.4, rr=54+((i*29)%36);
      ctx.globalAlpha=0.45+0.5*Math.abs(Math.sin(t*5+i));
      ctx.beginPath();ctx.arc(target.x+Math.cos(a)*rr,target.y+8+Math.sin(a)*rr*0.45,2.6,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;
    }
  } else if (state.phase === 'wait' || state.phase === 'bite' || state.phase === 'cast') {
    // bobber
    const bobY = state.phase === 'cast' ? target.y : WATER_Y + 4 + Math.sin(t * 3) * 3 - (state.phase === 'bite' ? 9 : 0);
    ctx.beginPath();
    ctx.arc(target.x, bobY, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#e63946';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(target.x, bobY, 9, 0, Math.PI);
    ctx.fillStyle = '#f1faee';
    ctx.fill();
    ctx.fillRect(target.x - 1.5, bobY - 20, 3, 12);
    if (state.phase === 'bite') {
      text(ctx, '!', target.x, bobY - 52, 54, '#ffd166', 'center', '900');
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(225,246,255,${clamp(p.life, 0, 1) * 0.9})`;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(210,240,250,0.55)';
  ctx.lineWidth = 2;
  for (const r of state.ripples) {
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 8, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
    ctx.globalAlpha = clamp(r.life, 0, 1);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// ---- HUD: title, clock, counted catch, coins ------------------------------

function clockLabel(minutes) {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawHud(ctx, state) {
  panel(ctx, 16, 14, 640, 90);
  text(ctx, 'EMBER TIDE', 36, 38, 30, '#ffd166', 'left', '800');
  text(ctx, `Day ${state.day} · ${clockLabel(state.clockMinutes)} · quota ${state.quota} coins`, 36, 62, 16, '#cfe3f5');
  // counted catch + coins, big and unmissable
  text(ctx, `🐟 Caught: ${state.catchCount}`, 330, 38, 24, '#ffffff', 'left', '700');
  text(ctx, `🪙 ${state.coins} coins`, 330, 63, 19, '#ffd98e', 'left', '700');
  const worth = state.log.reduce((sum, e) => sum + e.value, 0);
  text(ctx, `Day's worth: ${worth}`, 512, 38, 19, '#a7e8bd', 'left', '700');
  text(ctx, state.muted ? 'M: sound off' : 'S: shop · M: mute', 512, 63, 15, '#9fb6cc');
  const golden = state.clockMinutes >= 17*60 && state.clockMinutes < 19*60+30;
  text(ctx, `🎯 Quest: land ${state.quest.target} fish  ${Math.min(state.catchCount,state.quest.target)}/${state.quest.target}${state.quest.done?' ✓ +60':''}    🔥 Streak ×${state.streak||0}${golden?'    ✦ GOLDEN HOUR: rare fish up!':''}`,
    36, 89, 16, golden ? '#ffd166' : '#cfe3f5', 'left', '700');
}

// ---- catch log panel ------------------------------------------------------

function drawCatchLog(ctx, state) {
  const x = 968, y = 14, w = 296, h = 470;
  panel(ctx, x, y, w, h, 'rgba(24,26,44,0.88)');
  text(ctx, '📖 Catch Log', x + 20, y + 32, 25, '#ffd166', 'left', '800');
  text(ctx, `Day ${state.day} — ${state.catchCount} fish counted`, x + 20, y + 60, 16, '#cfe3f5');
  ctx.strokeStyle = 'rgba(255,209,102,0.4)';
  ctx.beginPath(); ctx.moveTo(x + 18, y + 76); ctx.lineTo(x + w - 18, y + 76); ctx.stroke();

  const rows = state.log.slice(-8).reverse();
  if (rows.length === 0) {
    text(ctx, 'No catch yet today.', x + 20, y + 108, 17, '#9fb6cc');
    text(ctx, 'Hold SPACE to cast.', x + 20, y + 134, 17, '#9fb6cc');
  }
  rows.forEach((entry, i) => {
    const ry = y + 104 + i * 40;
    if (entry.species.tuna) drawTunaShape(ctx, x + 38, ry, 17, 1, i * 2);
    else drawFishShape(ctx, x + 38, ry, 15, 1, entry.species.color, entry.species.belly, i * 2);
    text(ctx, entry.name, x + 66, ry - 8, 17, RARITY_COLOR[entry.rarity], 'left', '700');
    text(ctx, `${formatWeight(entry.weightKg)} · ${entry.rarity}`, x + 66, ry + 12, 14, '#9fb6cc');
    text(ctx, `+${entry.value}`, x + w - 20, ry, 19, '#ffd98e', 'right', '800');
  });

  const worth = state.log.reduce((sum, e) => sum + e.value, 0);
  const best = state.log.reduce((m, e) => (e.weightKg > (m?.weightKg ?? 0) ? e : m), null);
  ctx.beginPath(); ctx.moveTo(x + 18, y + h - 84); ctx.lineTo(x + w - 18, y + h - 84); ctx.stroke();
  text(ctx, `Day's worth: ${worth} coins`, x + 20, y + h - 58, 20, '#a7e8bd', 'left', '800');
  text(ctx, best ? `Best: ${best.name} ${formatWeight(best.weightKg)}` : 'Best: —', x + 20, y + h - 30, 15, '#cfe3f5');
}

// ---- shop strip / panel ---------------------------------------------------

function drawShopStrip(ctx, state) {
  const x = 968, y = 498, w = 296, h = 150;
  panel(ctx, x, y, w, h, 'rgba(24,26,44,0.88)');
  text(ctx, '🛒 Tackle Shop', x + 20, y + 28, 22, '#ffd166', 'left', '800');
  text(ctx, 'press S / click', x + w - 20, y + 28, 14, '#9fb6cc', 'right');
  SHOP_ITEMS.forEach((item, i) => {
    const level = state.upgrades[item.id];
    const price = nextPrice(item, level);
    const ry = y + 62 + i * 30;
    text(ctx, `${item.key} ${item.name}`, x + 20, ry, 16, '#eaf2fb', 'left', '600');
    text(ctx, levelPips(level), x + 196, ry, 15, '#ffd166');
    text(ctx, price === null ? 'MAX' : `${price}🪙`, x + w - 20, ry, 16,
      price !== null && state.coins >= price ? '#a7e8bd' : '#8a97a8', 'right', '700');
  });
}

function drawShopPanel(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 300, y = 120, w = 680, h = 440;
  panel(ctx, x, y, w, h, 'rgba(22,26,46,0.97)');
  text(ctx, '🛒 Tackle Shop', x + w / 2, y + 48, 36, '#ffd166', 'center', '800');
  text(ctx, `You have ${state.coins} coins · today's catch is worth ${state.log.reduce((s, e) => s + e.value, 0)}`,
    x + w / 2, y + 88, 19, '#cfe3f5', 'center');
  SHOP_ITEMS.forEach((item, i) => {
    const level = state.upgrades[item.id];
    const price = nextPrice(item, level);
    const ry = y + 140 + i * 86;
    roundRect(ctx, x + 36, ry, w - 72, 72, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.35)';
    ctx.stroke();
    text(ctx, `${item.key}`, x + 66, ry + 36, 26, '#ffd166', 'center', '800');
    text(ctx, item.name, x + 100, ry + 24, 23, '#ffffff', 'left', '700');
    text(ctx, item.blurb, x + 100, ry + 50, 16, '#9fb6cc');
    text(ctx, levelPips(level), x + w - 170, ry + 36, 20, '#ffd166');
    text(ctx, price === null ? 'MAX' : `${price} coins`, x + w - 56, ry + 36, 21,
      price !== null && state.coins >= price ? '#a7e8bd' : '#8a97a8', 'right', '800');
  });
  text(ctx, 'Press 1 / 2 / 3 to buy · S or click outside to close', x + w / 2, y + h - 30, 17, '#9fb6cc', 'center');
}

// ---- prompts, meters, catch card ------------------------------------------

function drawMetersAndPrompts(ctx, state, t) {
  const cx = 480;
  if (state.phase === 'aim') {
    if (state.charging) {
      panel(ctx, cx - 190, 114, 380, 58);
      text(ctx, 'CAST POWER', cx, 132, 16, '#cfe3f5', 'center', '700');
      roundRect(ctx, cx - 160, 144, 320, 16, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      const grad = ctx.createLinearGradient(cx - 160, 0, cx + 160, 0);
      grad.addColorStop(0, '#8ecae6'); grad.addColorStop(0.7, '#ffd166'); grad.addColorStop(1, '#e63946');
      roundRect(ctx, cx - 160, 144, 320 * state.power, 16, 8);
      ctx.fillStyle = grad;
      ctx.fill();
      text(ctx, state.power > 0.75 ? 'deep water — rare fish!' : state.power > 0.4 ? 'mid water' : 'the shallows',
        cx, 184, 16, '#ffe9bd', 'center');
    } else {
      panel(ctx, cx - 240, 114, 480, 46);
      text(ctx, 'Hold SPACE (or mouse) to charge your cast, release to throw',
        cx, 137, 18, '#ffffff', 'center', '600');
    }
  }
  if (state.phase === 'wait') {
    panel(ctx, cx - 190, 114, 380, 46);
    text(ctx, 'The bobber drifts… wait for the bite', cx, 137, 18, '#eaf2fb', 'center');
  }
  if (state.phase === 'bite') {
    const pulse = 1 + Math.sin(t * 16) * 0.05;
    panel(ctx, cx - 210, 112, 420, 54, 'rgba(120,40,30,0.9)');
    text(ctx, 'BITE! Press SPACE to hook it!', cx, 139, 24 * pulse, '#ffe9bd', 'center', '900');
  }
  if (state.phase === 'reel') {
    panel(ctx, cx - 230, 112, 460, 92);
    text(ctx, 'HOLD to reel · RELEASE when tension spikes', cx, 132, 17, '#ffffff', 'center', '700');
    // reel progress
    text(ctx, 'Reel', cx - 200, 158, 15, '#9fb6cc');
    roundRect(ctx, cx - 150, 150, 350, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    roundRect(ctx, cx - 150, 150, 350 * clamp(state.reelProgress / 100, 0, 1), 15, 7);
    ctx.fillStyle = '#57cc99'; ctx.fill();
    // tension, red past the safe line
    text(ctx, 'Tension', cx - 200, 184, 15, '#9fb6cc');
    roundRect(ctx, cx - 150, 176, 350, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    roundRect(ctx, cx - 150, 176, 350 * clamp(state.tension / 100, 0, 1), 15, 7);
    ctx.fillStyle = state.tension > 78 ? '#e63946' : state.tension > 55 ? '#ffb703' : '#8ecae6';
    ctx.fill();
    const safeX = cx - 150 + 350 * 0.82;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(safeX, 172, 3, 23);
  }
  if (state.message && state.messageUntil > t) {
    panel(ctx, cx - 260, 646, 520, 48);
    text(ctx, state.message, cx, 670, 19, '#ffe9bd', 'center', '600');
  }
}

function drawCatchCard(ctx, state, t) {
  const f = state.lastCatch;
  if (!f) return;
  const tuna = !!f.species.tuna;
  const w = tuna ? 580 : 420, h = tuna ? 340 : 300;
  const x = 540 - w / 2, y = tuna ? 128 : 150;
  panel(ctx, x, y, w, h, 'rgba(22,26,46,0.96)');
  text(ctx, tuna ? '✦ GIANT TUNA LANDED! ✦' : f.rarity === 'legendary' ? '✦ LEGENDARY CATCH ✦' : 'Catch counted!', x + w / 2, y + 40, tuna ? 32 : 26,
    RARITY_COLOR[f.rarity], 'center', '900');
  const bob = Math.sin(t * 4) * 5;
  if (tuna) drawTunaShape(ctx, x + w / 2, y + 136 + bob, 112, 1, t * 7);
  else drawFishShape(ctx, x + w / 2, y + 128 + bob, 78, 1, f.species.color, f.species.belly, t * 7);
  const ty = tuna ? 26 : 0;
  text(ctx, f.name, x + w / 2, y + 208 + ty, tuna ? 36 : 32, '#ffffff', 'center', '800');
  text(ctx, `${formatWeight(f.weightKg)} · ${f.rarity} · worth ${f.value} coins`, x + w / 2, y + 242 + ty, tuna ? 23 : 19, '#ffd98e', 'center');
  text(ctx, `Catch #${state.catchCount} today — logged ✓${f.comboBonus?` · 🔥 combo +${f.comboBonus}`:''} · quest ${Math.min(state.catchCount,state.quest.target)}/${state.quest.target}`, x + w / 2, y + 272 + ty, 16, '#a7e8bd', 'center');
  ctx.fillStyle='#ffe98a';
  for(let i=0;i<16;i++){const sx=x+24+((i*83)%(w-48)), sy=y+22+((i*47)%(h-44));
    ctx.globalAlpha=0.3+0.6*Math.abs(Math.sin(t*4+i*1.9));
    ctx.beginPath();ctx.arc(sx,sy,2.2,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,20,0.62)';
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 140, w = 600, h = 400;
  panel(ctx, x, y, w, h, 'rgba(22,26,46,0.97)');
  const worth = state.log.reduce((s, e) => s + e.value, 0);
  text(ctx, `🌙 Day ${state.day} is done`, x + w / 2, y + 56, 36, '#ffd166', 'center', '800');
  text(ctx, `${state.catchCount} fish counted · the day was worth ${worth} coins`,
    x + w / 2, y + 104, 21, '#eaf2fb', 'center');
  text(ctx, worth >= state.quota ? `Quota ${state.quota} met — the harbour pays a 40 coin bonus!`
    : `Quota ${state.quota} missed — tomorrow's quota eases a little.`,
    x + w / 2, y + 142, 18, worth >= state.quota ? '#a7e8bd' : '#ffb3ab', 'center');
  const best = state.log.reduce((m, e) => (e.weightKg > (m?.weightKg ?? 0) ? e : m), null);
  if (best) {
    if (best.species.tuna) drawTunaShape(ctx, x + w / 2, y + 216, 74, 1, 1);
    else drawFishShape(ctx, x + w / 2, y + 216, 54, 1, best.species.color, best.species.belly, 1);
    text(ctx, `Best of the day: ${best.name}, ${formatWeight(best.weightKg)}`, x + w / 2, y + 282, 20, '#ffffff', 'center', '700');
  }
  text(ctx, 'Press ENTER for the next day · S for the shop', x + w / 2, y + h - 44, 18, '#9fb6cc', 'center');
}

// ---- whole frame ------------------------------------------------------------

export function drawScene(ctx, state, t) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, state, t);
  drawWater(ctx, state, t);
  const tip = drawPierAndFisher(ctx, state, t);
  drawLineAndCatch(ctx, state, tip, t);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  drawCatchLog(ctx, state);
  drawShopStrip(ctx, state);
  drawMetersAndPrompts(ctx, state, t);
  if (state.phase === 'caught') drawCatchCard(ctx, state, t);
  if (state.shopOpen) drawShopPanel(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
  const vg=ctx.createRadialGradient(W/2,H/2,H*0.42,W/2,H/2,H*0.95);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(8,8,24,0.28)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
}
