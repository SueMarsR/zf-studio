// Shared mechanical details for the native NIKKOR family. Each factory
// supplies its barrel profile, markings and moving parts in millimetres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  PI,
  TAU,
  rad,
  satin,
  revolve,
  powderFinish,
  knurl,
  flutedRubber,
  engravings,
  coatedGlass,
  assembly,
} from './primitives.js';

export function nikkor(spec, { travel = 0, fineGrooves = false, bottom = -spec.diameter / 2 } = {}) {
  const { id, length, stops } = spec;
  const min = stops[0],
    max = stops[stops.length - 1];
  const base = assembly('NIKKOR Z ' + id);
  const lens = base.group;
  const zoom = min === max ? null : assembly('zoomRing', lens);
  const front = travel ? assembly('extendingBarrel', lens) : base;
  const sleeve = travel ? assembly('middleBarrel', lens) : null;
  const body = satin(0x232427, 0.33, 0.48, { normalMap: powderFinish() });
  const tube = satin(0x191a1c, 0.49, 0.39);
  const grip = satin(0x17181b, 0.03, 0.62);
  const fineGrip = fineGrooves ? flutedRubber() : null;
  const edge = satin(0x2d2e31, 0.55, 0.32);
  const dark = satin(0x090a0c, 0.12, 0.65);
  const silver = satin(0xbdbebf, 0.89, 0.28);
  const white = satin(0xeceae4, 0.13, 0.34);
  const print = typeof document === 'undefined' ? () => {} : engravings();
  function turn(batch, material, ...args) {
    const shell = revolve(...args);
    if (material === body) {
      const uv = shell.getAttribute('uv'),
        p = shell.getAttribute('position');
      const repeat = Math.round((TAU * args[0][0][1]) / 27);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * repeat, p.getZ(i) / 27);
    }
    batch(material, shell);
  }
  function band(batch, mat, a, b, r, bevel = 0.24) {
    const d = Math.min(bevel, (b - a) * 0.42);
    turn(batch, mat, [
      [a, r - d],
      [a + d, r],
      [b - d, r],
      [b, r - d],
    ]);
  }
  function rib(batch, a, b, r, count, depth, rEnd = r) {
    const d = Math.min(0.65, depth);
    if (fineGrip) {
      const profile = [
        [a, r - depth],
        [a + d, r],
      ];
      if (r !== rEnd) {
        // The front grip flares gently out from the narrower button collar.
        for (let i = 1; i < 7; i++) {
          const t = i / 7;
          profile.push([a + d + (b - a - 2 * d) * t, r + (rEnd - r) * t * t * (1.55 - 0.55 * t)]);
        }
      }
      profile.push([b - d, rEnd], [b, rEnd - depth]);
      const shell = revolve(profile);
      const uv = shell.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * count);
      batch(fineGrip, shell);
      return;
    }
    turn(
      batch,
      grip,
      [
        [a, r - depth - 0.18],
        [a + 0.16, r - depth, depth * 0.38],
        [a + d, r - depth, depth],
        [b - d, rEnd - depth, depth],
        [b - 0.16, rEnd - depth, depth * 0.38],
        [b, rEnd - depth - 0.18],
      ],
      count
    );
  }
  function control(a, b, r) {
    band(base, dark, a - 0.25, b + 0.25, r - 0.65);
    band(base, edge, a, a + 0.65, r - 0.15);
    band(base, edge, b - 0.65, b, r - 0.15);
    turn(base, knurl(r, b - a - 1), [
      [a + 0.49, r],
      [b - 0.49, r],
    ]);
  }
  function radial(batch, mat, g, angle, z, r) {
    g.rotateY(PI / 2).rotateZ(angle + PI / 2);
    g.translate(-Math.sin(angle) * r, Math.cos(angle) * r, z);
    batch(mat, g);
  }
  function dot(batch, z, r, size = 0.65, angle = 0) {
    radial(batch, white, new THREE.SphereGeometry(size, 16, 8).scale(1, 1, 0.48), angle, z, r);
  }
  function pushButton(z, r, angle, label = true, size = 1) {
    const button = (mat, geometry) =>
      radial(base, mat, geometry.scale(size, size, size), angle, z, r - 0.09);
    button(
      edge,
      revolve([
        [-0.7, 7.5],
        [0.1, 7.25],
        [0.98, 5.93],
        [1.04, 5.77],
        [1.04, 5],
      ])
    );
    button(
      dark,
      revolve([
        [1, 5.2],
        [1, 4.2],
      ])
    );
    button(
      grip,
      revolve([
        [0.9, 4.35],
        [1.32, 4.35],
        [1.69, 4],
        [1.73, 0],
      ])
    );
    if (label)
      print(base, r + 0.07, z, angle + 9 / r, 7.5, 2.85, 'L-Fn', { sideways: true, font: '600' });
  }
  function switchAt(z, r, angle, limits = false) {
    const part = (mat, x, y, d, w, h, b, bevel) =>
      radial(base, mat, new RoundedBoxGeometry(w, h, b, 2, bevel).translate(x, y, d), angle, z, r);
    part(dark, 0, 0, 0, 13.5, 6, 0.55, 0.46);
    part(body, -1.1, 0, 0.35, 10.4, 5.32, 0.59, 0.37);
    part(tube, -1.1, 0, 1.05, 2.65, 5.28, 1.85, 0.39);
    part(white, -1.1, 0, 2.0, 0.5, 3.78, 0.15, 0.06);
    print(
      base,
      r + 0.08,
      z,
      angle + 4.88 / r,
      limits ? 17 : 13.7,
      limits ? 2.86 : 3.4,
      limits ? 'FULL   ∞–6m' : 'A       M',
      { sideways: true, font: '500' }
    );
    print(
      base,
      r + 0.08,
      z,
      angle + 3.34 / r,
      13.6,
      0.68,
      (ctx, w, h) => {
        ctx.fillRect(-w * 0.48, -h * 0.4, w * 0.4, h * 0.25);
        ctx.fillRect(w * 0.08, -h * 0.4, w * 0.4, h * 0.25);
        ctx.fillRect(-w * 0.08, -h * 0.4, w * 0.02, h * 0.83);
        ctx.fillRect(w * 0.06, -h * 0.4, w * 0.02, h * 0.83);
      },
      { sideways: true }
    );
  }
  function badge(z, r, a) {
    print(base, r + 0.075, z, a + 4 / r, 11, 3.1, 'NIKKOR', { sideways: true, font: '600' });
    print(
      base,
      r + 0.08,
      z,
      a - 1.3 / r,
      10.5,
      9.5,
      (ctx, w, h) => {
        const fade = ctx.createLinearGradient(0, -h * 0.46, 0, h * 0.48);
        fade.addColorStop(0, '#eeeeec');
        fade.addColorStop(0.57, '#b4b6bb');
        fade.addColorStop(1, '#797b80');
        ctx.fillStyle = fade;
        ctx.scale(1.46, 0.9);
        ctx.font = 'italic 600 ' + h * 1.18 + 'px Arial, sans-serif';
        ctx.strokeStyle = '#090909';
        ctx.lineWidth = 5;
        ctx.strokeText('S', 0, h * 0.065, w * 0.63);
        ctx.fillText('S', 0, h * 0.065, w * 0.63);
      },
      { sideways: true }
    );
  }
  let turnRing;
  function zoomScale(z, r, slope, degrees, { width = 8.6, height = 4.25, mark = false } = {}) {
    if (!zoom || degrees.length !== stops.length) throw new Error('Invalid zoom scale: ' + id);
    const positions = degrees.map(rad);
    for (let i = 0; i < stops.length; i++) {
      print(zoom, r + 0.1, z, -positions[i], width, height, String(stops[i]), {
        slope,
        font: '500',
      });
    }
    if (mark) print(zoom, r + 0.12, z, -positions[1] * 0.48, 3.05, 3.6, '⌐', { slope });
    turnRing = (mm) => {
      let i = 0;
      while (i < stops.length - 2 && mm > stops[i + 1]) i++;
      const t = (mm - stops[i]) / (stops[i + 1] - stops[i]);
      zoom.group.rotation.z = THREE.MathUtils.lerp(positions[i], positions[i + 1], t);
    };
  }

  function mount({ innerEnd, collarEnd = 21.6, limiter = false, code, label }) {
    // Stainless Z mount, seal, enamel registration dot and rear barrel.
    // A recessed inner tube closes the hairline gaps between moving sections.
    turn(base, dark, [
      [0, 0],
      [0, 23.6],
      [3, 23.6],
      [3.1, 34.07],
      [innerEnd, 34.07],
    ]);
    turn(base, silver, [
      [-1.3, 23],
      [-0.18, 26.42],
      [0.28, 26.66],
      [2, 26.66],
      [2.19, 26.45],
      [2.23, 26.12],
    ]);
    band(base, tube, 1.12, 1.32, 26.72, 0.055);
    turn(base, dark, [
      [2.2, 26],
      [2.27, 34.2],
      [2.9, 34.8],
      [4.7, 34.85],
    ]);
    band(base, body, 3.9, collarEnd, 35.15, 0.5);
    dot(base, limiter ? 6.4 : 6.9, 35.17, limiter ? 1.18 : 1.28);
    switchAt(12.4, 35.15, rad(limiter ? -70 : -71));
    if (limiter) switchAt(12.4, 35.15, rad(-110), true);
    if (code && label) {
      print(base, 35.21, 16.36, 0, 13.3, 3.66, 'NIKKOR', { font: '600' });
      print(base, 35.21, 11.17, 0, 26.6, 5.06, code, { font: '500' });
      print(base, 35.23, 12.72, rad(88), 16.1, 6.12, 'Nikon', {
        font: 'italic 900',
        sideways: true,
        flip: true,
      });
      print(base, 35.24, 12, PI, 26, 2.6, label, {
        fill: '#a1a1a2',
      });
    }
  }

  // Bayonet tabs, filter thread, stepped retaining ring and front element.
  function frontElement({
    radius,
    optic,
    lipDepth,
    tint,
    pupil,
    outer = spec.filter / 2 - 0.13,
    seatDepth = 4.5,
    threads = 5,
    steps = 7,
    sag = 4.96,
    engrave,
  }) {
    const thread = spec.filter / 2;
    const lip = length - lipDepth;
    turn(front, tube, [
      [lip, radius - 0.7],
      [length - 0.37, radius - 0.7],
      [length - 0.37, radius - 0.44],
    ]);
    for (let i = 0; i < 3; i++) {
      turn(
        front,
        edge,
        [
          [lip + 0.42, radius - 0.85],
          [lip + 0.53, radius],
          [length - 1.83, radius],
          [length - 1.67, radius - 0.75],
        ],
        0,
        ((i + 0.21) * TAU) / 3,
        1.17
      );
    }
    turn(front, body, [
      [length - 1.54, radius - 0.64],
      [length - 1.35, radius],
      [length - 0.3, radius],
      [length, radius - 0.33],
      [length, thread + 0.44],
      [length - 0.32, thread],
    ]);
    const seat = length - seatDepth;
    turn(front, dark, [
      [length - 0.3, thread + 0.04],
      [seat, thread + 0.04],
      [seat, outer],
      [seat - 0.95, outer],
      [length - 9.21, optic - 0.1],
    ]);
    for (let i = 0; i < threads; i++) {
      const z = length - 0.64 - i * 0.75;
      turn(front, tube, [
        [z, thread + 0.13],
        [z - 0.29, thread - 0.22],
        [z - 0.58, thread + 0.13],
      ]);
    }
    for (let i = 0; i < steps; i++) {
      const r = outer - ((outer - optic) * i) / steps;
      const z = seat - 0.07 - i * 0.48;
      const width = (outer - optic) / steps;
      turn(front, i % 2 ? body : tube, [
        [z + 0.135, r],
        [z + 0.12, r - width + 0.11],
        [z + 0.02, r - width],
        [z - 0.43, r - width],
      ]);
    }
    engrave?.(seat);
    const rimZ = seat - 0.07 - steps * 0.48;
    turn(front, dark, [
      [rimZ + 0.06, optic + 0.07],
      [rimZ - 1.36, optic],
      [rimZ - 1.36, optic - 0.72],
    ]);
    const glass = coatedGlass(optic, tint, pupil);
    const cap = [];
    for (let j = 20; j >= 0; j--) {
      const t = j / 20;
      cap.push([rimZ - 1.34 + (1 - t * t) * sag, optic * t]);
    }
    turn(front, glass, cap);
  }
  function finish() {
    base.finish();
    if (zoom) zoom.finish();
    if (sleeve) sleeve.finish();
    if (front !== base) front.finish();
    lens.userData.bottom = bottom;
    lens.userData.setFocal = (mm) => {
      const focal = THREE.MathUtils.clamp(Number(mm) || min, min, max);
      turnRing?.(focal);
      let extra = 0;
      if (sleeve) {
        extra = (travel * Math.log(focal / min)) / Math.log(max / min);
        sleeve.group.position.z = extra * 0.54;
        front.group.position.z = extra;
      }
      lens.userData.focal = focal;
      lens.userData.length = length + extra;
      return lens.userData.length;
    };
    lens.userData.setFocal(min);
    return lens;
  }
  return {
    base,
    zoom,
    sleeve,
    front,
    body,
    tube,
    dark,
    edge,
    mount,
    control,
    pushButton,
    badge,
    print,
    turn,
    band,
    rib,
    radial,
    dot,
    zoomScale,
    frontElement,
    finish,
  };
}
