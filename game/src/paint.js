// Painting one postcard panel: sky, distant silhouette, ground, then the
// scene objects back to front. Every object is a bold flat shape with a
// dark outline so it stays readable when the panel shrinks.
import { THEMES, SCENE_W, SCENE_H } from './scenes.js';

const INK = 'rgba(24,32,44,0.85)';

function shape(ctx, fill, draw) {
  ctx.beginPath();
  draw();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function circle(ctx, x, y, r, fill) {
  shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2));
}

function box(ctx, x, y, w, h, fill) {
  shape(ctx, fill, () => ctx.rect(x, y, w, h));
}

function triangle(ctx, x1, y1, x2, y2, x3, y3, fill) {
  shape(ctx, fill, () => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); });
}

function patternOverlay(ctx, o) {
  if (o.pattern === 'stripes') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-o.s * 0.55, -o.s * 0.55, o.s * 1.1, o.s * 1.1);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = -3; i < 4; i++) ctx.fillRect(i * o.s * 0.28, -o.s * 0.6, o.s * 0.14, o.s * 1.2);
    ctx.restore();
  } else if (o.pattern === 'spots') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-o.s * 0.55, -o.s * 0.55, o.s * 1.1, o.s * 1.1);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const spots = [[-0.3, -0.3], [0.05, -0.38], [0.34, -0.18], [-0.36, 0.05],
      [0, 0], [0.3, 0.22], [-0.2, 0.34], [0.14, 0.4]];
    for (const [dx, dy] of spots) {
      ctx.beginPath();
      ctx.arc(dx * o.s, dy * o.s, o.s * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

const PAINTERS = {
  sun(ctx, o) {
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * o.s * 0.42, Math.sin(a) * o.s * 0.42);
      ctx.lineTo(Math.cos(a) * o.s * 0.62, Math.sin(a) * o.s * 0.62);
      ctx.stroke();
    }
    circle(ctx, 0, 0, o.s * 0.38, '#ffd166');
  },
  moon(ctx, o) {
    shape(ctx, '#f4ead5', () => {
      ctx.arc(0, 0, o.s * 0.42, Math.PI * 0.32, Math.PI * 1.68, false);
      ctx.arc(o.s * 0.24, 0, o.s * 0.34, Math.PI * 1.62, Math.PI * 0.38, true);
      ctx.closePath();
    });
  },
  cloud(ctx, o) {
    circle(ctx, -o.s * 0.28, o.s * 0.08, o.s * 0.26, '#ffffff');
    circle(ctx, 0, -o.s * 0.08, o.s * 0.34, '#ffffff');
    circle(ctx, o.s * 0.3, o.s * 0.08, o.s * 0.25, '#ffffff');
    box(ctx, -o.s * 0.5, o.s * 0.02, o.s, o.s * 0.24, '#ffffff');
  },
  bird(ctx, o) {
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-o.s * 0.22, 0, o.s * 0.24, Math.PI * 1.1, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath(); ctx.arc(o.s * 0.22, 0, o.s * 0.24, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke();
    circle(ctx, 0, o.s * 0.06, o.s * 0.1, o.c);
  },
  star(ctx, o) {
    shape(ctx, '#ffd166', () => {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? o.s * 0.2 : o.s * 0.46;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    });
  },
  balloon(ctx, o) {
    circle(ctx, 0, -o.s * 0.18, o.s * 0.36, o.c);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-o.s * 0.14, -o.s * 0.32, o.s * 0.1, o.s * 0.18, 0.4, 0, Math.PI * 2); ctx.fill();
    triangle(ctx, -o.s * 0.08, o.s * 0.16, o.s * 0.08, o.s * 0.16, 0, o.s * 0.3, o.c2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, o.s * 0.3);
    ctx.quadraticCurveTo(o.s * 0.16, o.s * 0.48, 0, o.s * 0.66); ctx.stroke();
  },
  house(ctx, o) {
    box(ctx, -o.s * 0.36, -o.s * 0.05, o.s * 0.72, o.s * 0.52, o.c2);
    triangle(ctx, -o.s * 0.46, -o.s * 0.05, o.s * 0.46, -o.s * 0.05, 0, -o.s * 0.48, o.c);
    box(ctx, -o.s * 0.1, o.s * 0.14, o.s * 0.2, o.s * 0.33, '#5b3a29');
    box(ctx, -o.s * 0.3, o.s * 0.06, o.s * 0.16, o.s * 0.16, '#ffe9a8');
    box(ctx, o.s * 0.14, o.s * 0.06, o.s * 0.16, o.s * 0.16, '#ffe9a8');
  },
  lighthouse(ctx, o) {
    shape(ctx, '#e8e3d9', () => {
      ctx.moveTo(-o.s * 0.2, o.s * 0.5); ctx.lineTo(-o.s * 0.13, -o.s * 0.3);
      ctx.lineTo(o.s * 0.13, -o.s * 0.3); ctx.lineTo(o.s * 0.2, o.s * 0.5); ctx.closePath();
    });
    box(ctx, -o.s * 0.17, -o.s * 0.08, o.s * 0.34, o.s * 0.16, o.c);
    box(ctx, -o.s * 0.19, o.s * 0.24, o.s * 0.38, o.s * 0.16, o.c);
    circle(ctx, 0, -o.s * 0.42, o.s * 0.15, '#ffe9a8');
    triangle(ctx, -o.s * 0.2, -o.s * 0.5, o.s * 0.2, -o.s * 0.5, 0, -o.s * 0.68, o.c);
  },
  boat(ctx, o) {
    shape(ctx, o.c, () => {
      ctx.moveTo(-o.s * 0.5, o.s * 0.12); ctx.lineTo(o.s * 0.5, o.s * 0.12);
      ctx.lineTo(o.s * 0.34, o.s * 0.42); ctx.lineTo(-o.s * 0.34, o.s * 0.42); ctx.closePath();
    });
    ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, o.s * 0.12); ctx.lineTo(0, -o.s * 0.52); ctx.stroke();
    triangle(ctx, 0, -o.s * 0.52, 0, o.s * 0.05, o.s * 0.4, o.s * 0.05, '#ffffff');
    triangle(ctx, 0, -o.s * 0.44, 0, o.s * 0.05, -o.s * 0.3, o.s * 0.05, o.c2);
  },
  stall(ctx, o) {
    box(ctx, -o.s * 0.4, o.s * 0.02, o.s * 0.8, o.s * 0.44, '#a9714b');
    for (let i = 0; i < 4; i++) {
      box(ctx, -o.s * 0.46 + i * o.s * 0.23, -o.s * 0.42, o.s * 0.23, o.s * 0.2, i % 2 ? '#ffffff' : o.c);
    }
    circle(ctx, -o.s * 0.24, -o.s * 0.02, o.s * 0.11, o.c2);
    circle(ctx, 0, -o.s * 0.06, o.s * 0.12, '#f2c14e');
    circle(ctx, o.s * 0.24, -o.s * 0.02, o.s * 0.11, '#7fb069');
  },
  tree(ctx, o) {
    box(ctx, -o.s * 0.07, o.s * 0.05, o.s * 0.14, o.s * 0.44, '#6b4632');
    circle(ctx, 0, -o.s * 0.28, o.s * 0.36, o.c === '#f2c14e' ? '#5d9c59' : o.c);
    circle(ctx, -o.s * 0.28, -o.s * 0.05, o.s * 0.24, '#4a7c59');
    circle(ctx, o.s * 0.28, -o.s * 0.05, o.s * 0.24, '#4a7c59');
    circle(ctx, -o.s * 0.14, -o.s * 0.3, o.s * 0.07, '#ef6461');
    circle(ctx, o.s * 0.16, -o.s * 0.16, o.s * 0.07, '#ef6461');
  },
  pine(ctx, o) {
    box(ctx, -o.s * 0.06, o.s * 0.3, o.s * 0.12, o.s * 0.2, '#6b4632');
    triangle(ctx, -o.s * 0.4, o.s * 0.34, o.s * 0.4, o.s * 0.34, 0, -o.s * 0.1, '#2e6b4f');
    triangle(ctx, -o.s * 0.32, o.s * 0.02, o.s * 0.32, o.s * 0.02, 0, -o.s * 0.4, '#35795a');
    triangle(ctx, -o.s * 0.22, -o.s * 0.28, o.s * 0.22, -o.s * 0.28, 0, -o.s * 0.62, '#3f8a66');
    circle(ctx, 0, -o.s * 0.62, o.s * 0.07, o.c);
  },
  tent(ctx, o) {
    triangle(ctx, -o.s * 0.5, o.s * 0.44, o.s * 0.5, o.s * 0.44, 0, -o.s * 0.44, o.c);
    triangle(ctx, -o.s * 0.18, o.s * 0.44, o.s * 0.18, o.s * 0.44, 0, -o.s * 0.05, '#3a2c22');
    triangle(ctx, 0, -o.s * 0.44, o.s * 0.3, -o.s * 0.34, 0, -o.s * 0.24, o.c2);
  },
  cactus(ctx, o) {
    const green = '#3e8853';
    shape(ctx, green, () => ctx.roundRect(-o.s * 0.13, -o.s * 0.5, o.s * 0.26, o.s, o.s * 0.13));
    shape(ctx, green, () => ctx.roundRect(-o.s * 0.42, -o.s * 0.28, o.s * 0.18, o.s * 0.42, o.s * 0.09));
    shape(ctx, green, () => ctx.roundRect(o.s * 0.24, -o.s * 0.4, o.s * 0.18, o.s * 0.5, o.s * 0.09));
    circle(ctx, 0, -o.s * 0.56, o.s * 0.11, o.c);
  },
  camel(ctx, o) {
    ctx.fillStyle = '#c98d54'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, o.s * 0.44, o.s * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    circle(ctx, -o.s * 0.12, -o.s * 0.24, o.s * 0.17, '#c98d54');
    circle(ctx, o.s * 0.16, -o.s * 0.24, o.s * 0.17, '#c98d54');
    box(ctx, -o.s * 0.2, -o.s * 0.34, o.s * 0.4, o.s * 0.18, o.c);
    ctx.strokeStyle = '#a9714b'; ctx.lineWidth = o.s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(o.s * 0.38, -o.s * 0.08); ctx.lineTo(o.s * 0.58, -o.s * 0.42); ctx.stroke();
    circle(ctx, o.s * 0.62, -o.s * 0.46, o.s * 0.12, '#c98d54');
    ctx.lineWidth = o.s * 0.07;
    for (const dx of [-0.3, -0.16, 0.18, 0.32]) {
      ctx.beginPath(); ctx.moveTo(o.s * dx, o.s * 0.18); ctx.lineTo(o.s * dx, o.s * 0.52); ctx.stroke();
    }
  },
  dome(ctx, o) {
    box(ctx, -o.s * 0.42, o.s * 0.02, o.s * 0.84, o.s * 0.46, o.c2);
    shape(ctx, o.c, () => ctx.arc(0, o.s * 0.04, o.s * 0.44, Math.PI, 0));
    box(ctx, o.s * 0.05, -o.s * 0.52, o.s * 0.16, o.s * 0.34, '#22364f');
    box(ctx, -o.s * 0.1, o.s * 0.2, o.s * 0.2, o.s * 0.28, '#ffe9a8');
  },
  telescope(ctx, o) {
    ctx.save(); ctx.rotate(-0.6);
    shape(ctx, o.c, () => ctx.roundRect(-o.s * 0.5, -o.s * 0.13, o.s, o.s * 0.26, o.s * 0.1));
    box(ctx, o.s * 0.34, -o.s * 0.17, o.s * 0.16, o.s * 0.34, '#22364f');
    ctx.restore();
    ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const dx of [-0.3, 0, 0.3]) {
      ctx.beginPath(); ctx.moveTo(0, o.s * 0.08); ctx.lineTo(o.s * dx, o.s * 0.52); ctx.stroke();
    }
  },
  window(ctx, o) {
    box(ctx, -o.s * 0.34, -o.s * 0.44, o.s * 0.68, o.s * 0.88, '#8ecae6');
    ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 6;
    ctx.strokeRect(-o.s * 0.34, -o.s * 0.44, o.s * 0.68, o.s * 0.88);
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.44); ctx.lineTo(0, o.s * 0.44);
    ctx.moveTo(-o.s * 0.34, 0); ctx.lineTo(o.s * 0.34, 0); ctx.stroke();
    circle(ctx, -o.s * 0.16, -o.s * 0.22, o.s * 0.11, '#ffd166');
    triangle(ctx, -o.s * 0.44, -o.s * 0.44, -o.s * 0.2, -o.s * 0.44, -o.s * 0.44, o.s * 0.1, o.c);
    triangle(ctx, o.s * 0.44, -o.s * 0.44, o.s * 0.2, -o.s * 0.44, o.s * 0.44, o.s * 0.1, o.c);
  },
  clock(ctx, o) {
    circle(ctx, 0, 0, o.s * 0.44, '#ffffff');
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -o.s * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(o.s * 0.22, o.s * 0.1); ctx.stroke();
    circle(ctx, 0, 0, o.s * 0.06, o.c);
  },
  lamp(ctx, o) {
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.6); ctx.lineTo(0, -o.s * 0.2); ctx.stroke();
    shape(ctx, o.c, () => {
      ctx.moveTo(-o.s * 0.34, o.s * 0.12); ctx.lineTo(-o.s * 0.16, -o.s * 0.24);
      ctx.lineTo(o.s * 0.16, -o.s * 0.24); ctx.lineTo(o.s * 0.34, o.s * 0.12); ctx.closePath();
    });
    circle(ctx, 0, o.s * 0.2, o.s * 0.13, '#ffe9a8');
  },
  flag(ctx, o) {
    ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-o.s * 0.3, -o.s * 0.5); ctx.lineTo(-o.s * 0.3, o.s * 0.55); ctx.stroke();
    shape(ctx, o.c, () => {
      ctx.moveTo(-o.s * 0.3, -o.s * 0.5);
      ctx.quadraticCurveTo(o.s * 0.1, -o.s * 0.62, o.s * 0.44, -o.s * 0.42);
      ctx.quadraticCurveTo(o.s * 0.1, -o.s * 0.28, -o.s * 0.3, -o.s * 0.14);
      ctx.closePath();
    });
  },
  shelf(ctx, o) {
    box(ctx, -o.s * 0.46, -o.s * 0.4, o.s * 0.92, o.s * 0.09, '#8a5a3b');
    box(ctx, -o.s * 0.46, o.s * 0.08, o.s * 0.92, o.s * 0.09, '#8a5a3b');
    box(ctx, -o.s * 0.4, -o.s * 0.72, o.s * 0.16, o.s * 0.32, o.c);
    box(ctx, -o.s * 0.18, -o.s * 0.66, o.s * 0.16, o.s * 0.26, o.c2);
    circle(ctx, o.s * 0.18, -o.s * 0.52, o.s * 0.15, '#f2cc8f');
    box(ctx, -o.s * 0.34, -o.s * 0.2, o.s * 0.2, o.s * 0.28, o.c2);
    circle(ctx, o.s * 0.05, -o.s * 0.06, o.s * 0.14, o.c);
    box(ctx, o.s * 0.26, -o.s * 0.24, o.s * 0.15, o.s * 0.32, '#386641');
  },
  stove(ctx, o) {
    box(ctx, -o.s * 0.4, -o.s * 0.3, o.s * 0.8, o.s * 0.78, '#e8e3d9');
    box(ctx, -o.s * 0.28, -o.s * 0.08, o.s * 0.56, o.s * 0.4, '#22364f');
    circle(ctx, -o.s * 0.2, -o.s * 0.2, o.s * 0.07, o.c);
    circle(ctx, o.s * 0.2, -o.s * 0.2, o.s * 0.07, o.c);
    circle(ctx, 0, -o.s * 0.44, o.s * 0.2, o.c2);
  },
  table(ctx, o) {
    box(ctx, -o.s * 0.52, -o.s * 0.14, o.s * 1.04, o.s * 0.12, '#8a5a3b');
    box(ctx, -o.s * 0.44, -o.s * 0.02, o.s * 0.1, o.s * 0.52, '#6b4632');
    box(ctx, o.s * 0.34, -o.s * 0.02, o.s * 0.1, o.s * 0.52, '#6b4632');
    circle(ctx, -o.s * 0.2, -o.s * 0.28, o.s * 0.14, o.c);
    box(ctx, o.s * 0.08, -o.s * 0.42, o.s * 0.14, o.s * 0.28, o.c2);
  },
  chair(ctx, o) {
    box(ctx, -o.s * 0.3, -o.s * 0.52, o.s * 0.12, o.s * 0.62, o.c);
    box(ctx, -o.s * 0.3, -o.s * 0.52, o.s * 0.6, o.s * 0.12, o.c);
    box(ctx, -o.s * 0.3, -o.s * 0.2, o.s * 0.6, o.s * 0.12, o.c);
    box(ctx, -o.s * 0.34, o.s * 0.02, o.s * 0.72, o.s * 0.12, o.c2);
    box(ctx, -o.s * 0.3, o.s * 0.14, o.s * 0.1, o.s * 0.4, '#6b4632');
    box(ctx, o.s * 0.24, o.s * 0.14, o.s * 0.1, o.s * 0.4, '#6b4632');
  },
  kettle(ctx, o) {
    shape(ctx, o.c, () => ctx.roundRect(-o.s * 0.34, -o.s * 0.28, o.s * 0.68, o.s * 0.62, o.s * 0.16));
    triangle(ctx, o.s * 0.3, -o.s * 0.12, o.s * 0.58, -o.s * 0.34, o.s * 0.36, o.s * 0.12, o.c);
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -o.s * 0.3, o.s * 0.26, Math.PI, 0); ctx.stroke();
    circle(ctx, 0, -o.s * 0.36, o.s * 0.08, '#22364f');
  },
  lantern(ctx, o) {
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -o.s * 0.62); ctx.lineTo(0, -o.s * 0.34); ctx.stroke();
    shape(ctx, o.c, () => ctx.ellipse(0, 0, o.s * 0.32, o.s * 0.42, 0, 0, Math.PI * 2));
    ctx.strokeStyle = 'rgba(24,32,44,0.45)'; ctx.lineWidth = 3;
    for (const dx of [-0.18, 0, 0.18]) {
      ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(dx) * o.s + 2, o.s * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    }
    box(ctx, -o.s * 0.14, -o.s * 0.48, o.s * 0.28, o.s * 0.1, '#5b3a29');
    box(ctx, -o.s * 0.14, o.s * 0.4, o.s * 0.28, o.s * 0.1, '#5b3a29');
  },
  crate(ctx, o) {
    box(ctx, -o.s * 0.4, -o.s * 0.36, o.s * 0.8, o.s * 0.76, '#c98d54');
    ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-o.s * 0.4, -o.s * 0.36); ctx.lineTo(o.s * 0.4, o.s * 0.4);
    ctx.moveTo(o.s * 0.4, -o.s * 0.36); ctx.lineTo(-o.s * 0.4, o.s * 0.4);
    ctx.stroke();
    circle(ctx, -o.s * 0.18, -o.s * 0.46, o.s * 0.13, o.c);
    circle(ctx, o.s * 0.14, -o.s * 0.48, o.s * 0.13, o.c2);
  },
  barrel(ctx, o) {
    shape(ctx, '#a9714b', () => ctx.roundRect(-o.s * 0.34, -o.s * 0.44, o.s * 0.68, o.s * 0.88, o.s * 0.18));
    box(ctx, -o.s * 0.36, -o.s * 0.2, o.s * 0.72, o.s * 0.1, o.c);
    box(ctx, -o.s * 0.36, o.s * 0.18, o.s * 0.72, o.s * 0.1, o.c);
  },
  cat(ctx, o) {
    ctx.fillStyle = o.c; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, o.s * 0.18, o.s * 0.34, o.s * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    circle(ctx, 0, -o.s * 0.22, o.s * 0.27, o.c);
    triangle(ctx, -o.s * 0.24, -o.s * 0.38, -o.s * 0.06, -o.s * 0.42, -o.s * 0.2, -o.s * 0.62, o.c);
    triangle(ctx, o.s * 0.24, -o.s * 0.38, o.s * 0.06, -o.s * 0.42, o.s * 0.2, -o.s * 0.62, o.c);
    circle(ctx, -o.s * 0.1, -o.s * 0.24, o.s * 0.045, '#18202c');
    circle(ctx, o.s * 0.1, -o.s * 0.24, o.s * 0.045, '#18202c');
    ctx.strokeStyle = o.c; ctx.lineWidth = o.s * 0.11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(o.s * 0.3, o.s * 0.34);
    ctx.quadraticCurveTo(o.s * 0.62, o.s * 0.2, o.s * 0.52, -o.s * 0.18); ctx.stroke();
  },
  flower(ctx, o) {
    ctx.strokeStyle = '#3e7040'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, o.s * 0.5); ctx.quadraticCurveTo(o.s * 0.08, 0, 0, -o.s * 0.18); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      circle(ctx, Math.cos(a) * o.s * 0.2, -o.s * 0.3 + Math.sin(a) * o.s * 0.2, o.s * 0.16, o.c);
    }
    circle(ctx, 0, -o.s * 0.3, o.s * 0.14, '#ffd166');
  },
  mushroom(ctx, o) {
    shape(ctx, '#f3e5cf', () => ctx.roundRect(-o.s * 0.16, -o.s * 0.05, o.s * 0.32, o.s * 0.5, o.s * 0.1));
    shape(ctx, o.c, () => ctx.arc(0, -o.s * 0.02, o.s * 0.46, Math.PI, 0));
    circle(ctx, -o.s * 0.2, -o.s * 0.26, o.s * 0.09, '#ffffff');
    circle(ctx, o.s * 0.16, -o.s * 0.34, o.s * 0.07, '#ffffff');
    circle(ctx, o.s * 0.3, -o.s * 0.14, o.s * 0.06, '#ffffff');
  },
  snowman(ctx, o) {
    circle(ctx, 0, o.s * 0.26, o.s * 0.34, '#ffffff');
    circle(ctx, 0, -o.s * 0.26, o.s * 0.25, '#ffffff');
    box(ctx, -o.s * 0.26, -o.s * 0.58, o.s * 0.52, o.s * 0.08, '#22364f');
    box(ctx, -o.s * 0.16, -o.s * 0.82, o.s * 0.32, o.s * 0.26, '#22364f');
    triangle(ctx, 0, -o.s * 0.26, o.s * 0.3, -o.s * 0.2, 0, -o.s * 0.16, '#e4572e');
    box(ctx, -o.s * 0.24, -o.s * 0.06, o.s * 0.48, o.s * 0.13, o.c);
    circle(ctx, -o.s * 0.09, -o.s * 0.34, o.s * 0.04, '#18202c');
    circle(ctx, o.s * 0.09, -o.s * 0.34, o.s * 0.04, '#18202c');
  },
};

export function drawObject(ctx, o) {
  if (o.hidden) return;
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.shadow) {
    ctx.fillStyle = 'rgba(20,30,45,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, o.s * 0.52, o.s * 0.42, o.s * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(o.tilt || 0);
  ctx.scale(o.flip || 1, 1);
  const painter = PAINTERS[o.kind] || PAINTERS.crate;
  painter(ctx, o);
  patternOverlay(ctx, o);
  ctx.restore();
}

// Festoon bunting strung across the top of every postcard: two sagging
// strings of coloured pennants and glowing bulbs, identical both panels.
function drawBunting(ctx, theme) {
  const pennants = ['#e4572e', '#f2c14e', '#4ea5d9', '#7fb069', '#ef6461', '#9b5de5'];
  for (const [y0, sag] of [[2, 30], [20, 40]]) {
    ctx.strokeStyle = 'rgba(24,32,44,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, y0);
    ctx.quadraticCurveTo(SCENE_W / 2, y0 + sag * 2, SCENE_W + 6, y0);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9;
      const px = -6 + t * (SCENE_W + 12);
      const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
      ctx.fillStyle = pennants[(i + (y0 > 10 ? 3 : 0)) % pennants.length];
      ctx.beginPath();
      ctx.moveTo(px - 14, py);
      ctx.lineTo(px + 14, py);
      ctx.lineTo(px, py + 26);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(px + 28, py + 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Distant skyline of rooftops and towers with lit windows, behind the
// middle row, so the horizon reads as a place and not a flat band.
function drawSkyline(ctx, theme) {
  ctx.fillStyle = theme.silhouette;
  ctx.globalAlpha = 0.75;
  const blocks = [[-10, 250, 84, 96], [66, 286, 62, 60], [140, 232, 54, 114],
    [206, 278, 92, 68], [310, 244, 60, 102], [382, 288, 84, 58],
    [478, 238, 52, 108], [522, 282, 58, 64]];
  for (const [bx, by, bw, bh] of blocks) {
    ctx.fillRect(bx, by, bw, bh);
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.lineTo(bx + bw / 2, by - 30);
    ctx.lineTo(bx + bw + 5, by);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 34; i++) {
    const wx = 14 + ((i * 149) % 528);
    const wy = 262 + ((i * 83) % 66);
    ctx.globalAlpha = 0.55 + ((i * 37) % 45) / 100;
    ctx.fillRect(wx, wy, 9, 12);
  }
  ctx.globalAlpha = 1;
}

// Winding pale path, stepping stones and tufts across the front ground.
function drawGroundDetail(ctx, theme) {
  ctx.strokeStyle = theme.groundLine;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, 492);
  ctx.bezierCurveTo(150, 448, 330, 512, 580, 462);
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = theme.groundLine;
  for (let i = 0; i < 22; i++) {
    const gx = (i * 173) % SCENE_W;
    const gy = 362 + ((i * 97) % 138);
    ctx.beginPath();
    ctx.ellipse(gx, gy, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = theme.groundLine;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const gx = 18 + ((i * 211) % 524);
    const gy = 492 + ((i * 61) % 22);
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(gx + dx, gy);
      ctx.lineTo(gx + dx * 1.6, gy - 16);
      ctx.stroke();
    }
  }
}

export function drawScenePanel(ctx, themeName, objects, x, y) {
  const theme = THEMES[themeName];
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.roundRect(0, 0, SCENE_W, SCENE_H, 18);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.62, theme.skyBottom);
  sky.addColorStop(0.63, theme.ground);
  sky.addColorStop(1, theme.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // Layered backdrop, identical on both panels: skyline with lit
  // windows, rolling hills, ground path, then bunting overhead.
  drawSkyline(ctx, theme);
  ctx.fillStyle = theme.silhouette;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(0, 336);
  ctx.quadraticCurveTo(90, 268, 190, 328);
  ctx.quadraticCurveTo(300, 256, 410, 324);
  ctx.quadraticCurveTo(500, 276, SCENE_W, 328);
  ctx.lineTo(SCENE_W, 362); ctx.lineTo(0, 362);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = theme.groundLine;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 334); ctx.lineTo(SCENE_W, 334); ctx.stroke();
  drawGroundDetail(ctx, theme);
  drawBunting(ctx, theme);
  for (const o of objects) drawObject(ctx, o);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#f4ead5';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(x, y, SCENE_W, SCENE_H, 18);
  ctx.stroke();
  ctx.restore();
}
