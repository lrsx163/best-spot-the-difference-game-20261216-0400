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
  ctx.lineWidth = 6;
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

// Stripes/spots stay inside a round mask hugging the object, so the
// pattern reads as painted ON the object, never as bars over the sky.
function patternOverlay(ctx, o) {
  if (o.pattern === 'stripes') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, o.s * 0.04, o.s * 0.42, o.s * 0.34, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = -3; i < 4; i++) ctx.fillRect(i * o.s * 0.24, -o.s * 0.6, o.s * 0.1, o.s * 1.2);
    ctx.restore();
  } else if (o.pattern === 'spots') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, o.s * 0.02, o.s * 0.44, o.s * 0.38, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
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
    // Puffy silhouette: white humps filled seam-free, then only the
    // outer arcs and flat base are inked.
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy, r] of [[-0.28, 0.08, 0.24], [0, -0.08, 0.33], [0.3, 0.08, 0.23]]) {
      ctx.beginPath(); ctx.arc(o.s * dx, o.s * dy, o.s * r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(-o.s * 0.48, 0, o.s * 0.96, o.s * 0.26);
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-o.s * 0.28, o.s * 0.08, o.s * 0.24, Math.PI * 0.55, Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -o.s * 0.08, o.s * 0.33, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.beginPath(); ctx.arc(o.s * 0.3, o.s * 0.08, o.s * 0.23, Math.PI * 1.5, Math.PI * 0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-o.s * 0.48, o.s * 0.26); ctx.lineTo(o.s * 0.48, o.s * 0.26); ctx.stroke();
  },
  bird(ctx, o) {
    // A plump songbird: round body, raised wing, beak and tail, so it
    // holds its own beside the sun and clouds instead of vanishing.
    triangle(ctx, -o.s * 0.3, o.s * 0.1, -o.s * 0.58, o.s * 0.34, -o.s * 0.18, o.s * 0.3, o.c2);
    shape(ctx, o.c, () => ctx.ellipse(0, o.s * 0.08, o.s * 0.36, o.s * 0.28, -0.25, 0, Math.PI * 2));
    shape(ctx, o.c2, () => ctx.ellipse(-o.s * 0.04, o.s * 0.02, o.s * 0.2, o.s * 0.13, -0.5, 0, Math.PI * 2));
    circle(ctx, o.s * 0.3, -o.s * 0.16, o.s * 0.19, o.c);
    triangle(ctx, o.s * 0.46, -o.s * 0.2, o.s * 0.66, -o.s * 0.12, o.s * 0.45, -o.s * 0.06, '#f2a007');
    circle(ctx, o.s * 0.34, -o.s * 0.2, o.s * 0.045, '#18202c');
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
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-o.s * 0.06, o.s * 0.28); ctx.lineTo(-o.s * 0.11, o.s * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.s * 0.06, o.s * 0.28); ctx.lineTo(o.s * 0.11, o.s * 0.42); ctx.stroke();
    box(ctx, -o.s * 0.13, o.s * 0.42, o.s * 0.26, o.s * 0.2, '#8a5a3b');
  },
  house(ctx, o) {
    box(ctx, o.s * 0.18, -o.s * 0.52, o.s * 0.14, o.s * 0.3, '#8a5a3b');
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
    // Market stall: striped scalloped awning on two posts, counter
    // piled with big round produce in the dealt colours.
    box(ctx, -o.s * 0.44, -o.s * 0.2, o.s * 0.09, o.s * 0.66, '#6b4632');
    box(ctx, o.s * 0.35, -o.s * 0.2, o.s * 0.09, o.s * 0.66, '#6b4632');
    box(ctx, -o.s * 0.42, o.s * 0.08, o.s * 0.84, o.s * 0.38, '#a9714b');
    for (let i = 0; i < 4; i++) {
      box(ctx, -o.s * 0.48 + i * o.s * 0.24, -o.s * 0.46, o.s * 0.24, o.s * 0.22, i % 2 ? '#ffffff' : o.c);
      shape(ctx, i % 2 ? '#ffffff' : o.c,
        () => ctx.arc(-o.s * 0.36 + i * o.s * 0.24, -o.s * 0.24, o.s * 0.12, 0, Math.PI));
    }
    circle(ctx, -o.s * 0.26, -o.s * 0.02, o.s * 0.13, o.c2);
    circle(ctx, 0, -o.s * 0.06, o.s * 0.14, '#f2c14e');
    circle(ctx, o.s * 0.26, -o.s * 0.02, o.s * 0.13, '#7fb069');
  },
  tree(ctx, o) {
    // Canopy is always layered greens; the dealt colour shows as big
    // fruit, so a RECOLORED tree swaps its fruit colour, never turns blue.
    box(ctx, -o.s * 0.07, o.s * 0.05, o.s * 0.14, o.s * 0.44, '#6b4632');
    circle(ctx, -o.s * 0.28, -o.s * 0.05, o.s * 0.25, '#3e7040');
    circle(ctx, o.s * 0.28, -o.s * 0.05, o.s * 0.25, '#3e7040');
    circle(ctx, 0, -o.s * 0.3, o.s * 0.37, '#57a04b');
    circle(ctx, -o.s * 0.16, -o.s * 0.32, o.s * 0.09, o.c);
    circle(ctx, o.s * 0.18, -o.s * 0.18, o.s * 0.09, o.c);
    circle(ctx, 0, -o.s * 0.08, o.s * 0.09, o.c);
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
    triangle(ctx, -o.s * 0.045, -o.s * 0.15, o.s * 0.045, -o.s * 0.15, 0, -o.s * 0.09, '#ef6461');
    ctx.strokeStyle = 'rgba(24,32,44,0.55)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * o.s * 0.12, -o.s * 0.13);
      ctx.lineTo(side * o.s * 0.3, -o.s * 0.16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(side * o.s * 0.12, -o.s * 0.09);
      ctx.lineTo(side * o.s * 0.3, -o.s * 0.05); ctx.stroke();
    }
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

// One rich postcard: sky gradient with two soft glow discs, two
// layered hill silhouettes, ground with a pale winding path and big
// soft meadow patches, then the fifteen big objects. The backdrop is
// identical on both panels and low-contrast, so it makes the place
// feel complete without ever competing with a difference.
export function drawScenePanel(ctx, themeName, objects, x, y) {
  const theme = THEMES[themeName];
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.roundRect(0, 0, SCENE_W, SCENE_H, 18);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, 360);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.arc(96, 84, 86, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(478, 150, 64, 0, Math.PI * 2); ctx.fill();
  // Far hills, then nearer hills, both in the theme silhouette.
  ctx.fillStyle = theme.silhouette;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.quadraticCurveTo(110, 258, 240, 330);
  ctx.quadraticCurveTo(360, 252, 470, 322);
  ctx.quadraticCurveTo(530, 286, SCENE_W, 330);
  ctx.lineTo(SCENE_W, 362); ctx.lineTo(0, 362);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.38;
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.quadraticCurveTo(150, 306, 290, 350);
  ctx.quadraticCurveTo(430, 304, SCENE_W, 352);
  ctx.lineTo(SCENE_W, 362); ctx.lineTo(0, 362);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, 360, SCENE_W, SCENE_H - 360);
  // Pale path sweeping through the front row + soft meadow patches.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 492);
  ctx.quadraticCurveTo(200, 452, 380, 486);
  ctx.quadraticCurveTo(480, 504, SCENE_W, 492);
  ctx.lineTo(SCENE_W, SCENE_H); ctx.lineTo(0, SCENE_H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  for (const [px, py, pr] of [[90, 402, 74], [300, 418, 92], [492, 398, 70]]) {
    ctx.beginPath(); ctx.ellipse(px, py, pr, 17, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = theme.groundLine;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 360); ctx.lineTo(SCENE_W, 360); ctx.stroke();
  for (const o of objects) drawObject(ctx, o);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#f4ead5';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(x, y, SCENE_W, SCENE_H, 18);
  ctx.stroke();
  ctx.restore();
}
