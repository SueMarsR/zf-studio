import { Color, MathUtils, SphereGeometry } from 'three';
import {
  assembly,
  coatedGlass,
  engravings,
  flutedRubber,
  knurl,
  revolve,
  satin,
} from '../optics/primitives.js';

// Parameter-only fallback. Keep the grip, inscriptions and front element
// in separate frames so a new zoom can move without rebuilding its meshes.
export function createGenericLens(spec) {
  const { length, diameter, stops, extension = 0 } = spec;
  const min = stops[0],
    max = stops[stops.length - 1];
  const variable = min !== max;
  const base = assembly(spec.name || spec.id);
  const lens = base.group;
  const zoom = variable ? assembly('zoomRing', lens) : base;
  const moves = variable && extension > 0;
  const sleeve = moves ? assembly('extensionTube', lens) : base;
  const front = moves ? assembly('frontCell', lens) : base;
  const R = diameter / 2;
  const rear = Math.min(34.5, R * 0.88);
  const barrel = R * 0.957;
  const glassRim = MathUtils.clamp((spec.filter || diameter * 0.8) / 2, R * 0.5, R * 0.92);
  const bevel = Math.min(0.48, R * 0.01, length * 0.007);
  const body = satin(spec.color ?? 0x222326, 0.4, 0.4);
  const steel = satin(0xb7b8b9, 0.84, 0.27);
  const dark = satin(0x0d0d10, 0.16, 0.52);
  const trim = satin(0x2a2b2e, 0.56, 0.31);
  const grip = flutedRubber();
  const print = typeof document === 'undefined' ? () => {} : engravings();
  const ink = new Color(spec.color ?? 0x222326).g > 0.4 ? '#232429' : '#eeefef';

  // Rear flange, alignment dot, knurled collar and model inscription.
  const flange = Math.min(2.3, 0.06 * length);
  base(
    steel,
    revolve([
      [0, 0],
      [0, rear - bevel],
      [bevel, rear],
      [flange, rear],
    ])
  );
  base(
    body,
    revolve([
      [flange, rear],
      [length * 0.093, barrel],
      [length * 0.29, barrel],
      [length * 0.32, R * 0.981],
      [length * 0.84, R * 0.981],
      [length * 0.85, barrel],
      [length * 0.85, R * 0.905],
    ])
  );
  const collar = Math.min(length * 0.064, 5);
  const begin = 0.098 * length;
  base(
    knurl(barrel, collar),
    revolve([
      [begin, barrel],
      [begin + bevel, barrel + bevel],
      [begin + collar - bevel, barrel + bevel],
      [begin + collar, barrel],
    ])
  );
  const marker = Math.min(R * 0.028, 0.023 * length);
  base(
    satin(0xedebe1, 0.08, 0.44),
    new SphereGeometry(marker, 16, 8).scale(1, 0.4, 1).translate(0, barrel, 0.264 * length)
  );
  const model = spec.name || spec.id;
  const height = Math.min(4.65, length * 0.068);
  print(
    base,
    barrel + bevel * 0.17,
    0.203 * length,
    0,
    Math.min(2 * barrel, model.length * height * 0.55),
    height,
    model,
    { font: '600', fill: ink }
  );

  // Prefiltered vertical flutes keep narrow ridges from flickering in motion.
  function gripRing(part, start, end) {
    const a = start * length,
      b = end * length;
    const surface = revolve([
      [a, R * 0.981],
      [a + bevel, R],
      [b - bevel, R],
      [b, R * 0.981],
    ]);
    const uv = surface.attributes.uv;
    const repeats = Math.round((2 * Math.PI * R) / 1.38);
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats);
    part(grip, surface);
    for (const z of [a - bevel, b]) {
      part(
        dark,
        revolve([
          [z, R * 0.981],
          [z + bevel * 0.5, R * 0.989],
          [z + bevel, R * 0.981],
        ])
      );
    }
  }
  const travel = Math.PI * 0.52;
  if (variable) {
    zoom(
      body,
      revolve([
        [length * 0.333, R * 0.981],
        [length * 0.34, R * 0.993],
        [length * 0.41, R * 0.993],
        [length * 0.414, R * 0.981],
      ])
    );
    const slot = Math.min(10, ((R * travel) / (stops.length - 1)) * 0.86);
    stops.forEach((value, i) =>
      print(
        zoom,
        R * 0.994,
        0.374 * length,
        (-travel * i) / (stops.length - 1),
        slot,
        Math.min(4.2, length * 0.063),
        String(value),
        { font: '600', fill: ink }
      )
    );
    gripRing(zoom, 0.42, 0.613);
    gripRing(base, 0.657, 0.817);
  } else {
    gripRing(base, 0.36, 0.77);
  }

  // A telescoping barrel grows from its rear edge. Scaling an untextured
  // cylinder leaves the filter thread and the front element undistorted.
  const tubeStart = length * 0.847,
    cellStart = length * 0.885;
  const tube = revolve([
    [0, R * 0.922],
    [cellStart - tubeStart, R * 0.922],
  ]);
  if (moves) sleeve.group.position.z = tubeStart;
  else tube.translate(0, 0, tubeStart);
  sleeve(trim, tube);
  const depth = Math.min(9.4, length * 0.095);
  const seat = length - depth * 0.35;
  const rim = R * 0.976;
  front(
    body,
    revolve([
      [cellStart, R * 0.916],
      [cellStart, rim - bevel],
      [cellStart + bevel, rim],
      [length - 3 * bevel, rim],
      [length - 2 * bevel, rim - bevel],
      [length - bevel, rim],
      [length, rim - bevel],
      [length, glassRim + bevel],
      [length - bevel, glassRim],
    ])
  );
  const aperture = parseFloat(String(spec.f).replace(/^f\//i, '')) || 2.8;
  const optic = glassRim * (aperture < 2 ? 0.795 : 0.73);
  const outer = glassRim * 0.85;
  front(
    dark,
    revolve([
      [length - bevel, glassRim],
      [seat, glassRim],
      [seat, outer],
      [length - depth, optic],
    ])
  );
  for (let i = 0; i < 4; i++) {
    const t = i / 4,
      z = seat - t * depth * 0.65,
      r = outer - t * (outer - optic);
    front(
      trim,
      revolve([
        [z, r],
        [z, r - (outer - optic) / 4],
        [z - depth * 0.16, r - (outer - optic) / 4],
      ])
    );
  }
  const letterHeight = Math.min(glassRim * 0.117, 4.4);
  const frontLabel = model.toUpperCase();
  print(
    front,
    glassRim * 0.924,
    seat + bevel * 0.12,
    0,
    Math.min(glassRim * 2.18, frontLabel.length * letterHeight * 0.65),
    letterHeight,
    frontLabel,
    { front: true, tracking: 0.16 }
  );
  if (spec.filter)
    print(
      front,
      glassRim * 0.924,
      seat + bevel * 0.12,
      Math.PI,
      letterHeight * 3.2,
      letterHeight,
      'Ø' + spec.filter,
      { front: true, flip: true }
    );
  const cap = Array.from({ length: 17 }, (_, i) => {
    const t = 1 - i / 16;
    return [length - depth + depth * 0.48 * (1 - t * t), optic * t];
  });
  front(
    coatedGlass(optic, aperture < 2 ? 0x889eee : 0x68bdab, MathUtils.clamp(0.7 / aperture, 0.24, 0.52)),
    revolve(cap)
  );

  for (const part of new Set([base, zoom, sleeve, front])) part.finish();
  lens.userData.bottom = -R;
  lens.userData.setFocal = (mm) => {
    const focal = MathUtils.clamp(Number(mm) || min, min, max);
    let extra = 0;
    if (variable) {
      let i = 0;
      while (i < stops.length - 2 && focal > stops[i + 1]) i++;
      const t = (focal - stops[i]) / (stops[i + 1] - stops[i]);
      const progress = (i + t) / (stops.length - 1);
      zoom.group.rotation.z = travel * progress;
      if (moves) {
        extra = extension * progress;
        sleeve.group.scale.z = 1 + extra / (cellStart - tubeStart);
        front.group.position.z = extra;
      }
    }
    lens.userData.focal = focal;
    lens.userData.length = length + extra;
    return lens.userData.length;
  };
  lens.userData.setFocal(min);
  return lens;
}
