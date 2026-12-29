import { Color, SphereGeometry } from 'three';
import { assembly, engravings, knurl, revolve, satin } from '../optics/primitives.js';

// z=0 and z=length are the two seating planes. The throat stays open and
// the ridges are inset so even a thin adapter fits its specified envelope.
export function createGenericAdapter(spec) {
  const { length, diameter, bodyMount, lensMount } = spec;
  const radius = diameter / 2;
  const name = spec.name || lensMount + ' → ' + bodyMount;
  const ring = assembly(name);
  const edge = Math.min(length * 0.045, radius * 0.014);
  const rim = Math.min(length * 0.19, 1.7);
  const throat = radius * 0.735;
  const shell = satin(spec.color ?? 0x202125, 0.52, 0.37);
  const steel = satin(0xa9acae, 0.87, 0.25);
  const black = satin(0x101114, 0.24, 0.6);

  ring(
    black,
    revolve([
      [length, throat + edge],
      [length - edge, throat],
      [edge, throat],
      [0, throat + edge],
    ])
  );
  ring(
    steel,
    revolve([
      [0, throat + edge],
      [0, radius * 0.92],
      [edge, radius * 0.93],
      [rim, radius * 0.93],
    ])
  );
  ring(
    steel,
    revolve([
      [length - rim, radius * 0.955],
      [length - edge, radius * 0.955],
      [length, radius * 0.94],
      [length, throat + edge],
    ])
  );
  ring(
    shell,
    revolve([
      [rim, radius * 0.92],
      [rim, radius - edge],
      [rim + edge, radius],
      [rim + 2 * edge, radius],
      [rim + 3 * edge, radius * 0.981],
      [length - rim - 3 * edge, radius * 0.981],
      [length - rim - 2 * edge, radius],
      [length - rim - edge, radius],
      [length - rim, radius - edge],
      [length - rim, radius * 0.94],
    ])
  );
  const face = radius * 0.981;
  // Keep the enamel index and letters clear of both the grip and the
  // front flange, including on slim rings where only an index will fit.
  const start = rim + 3.1 * edge;
  const finish = length - start;
  let labelStart = start;
  if (length >= 9) {
    const end = start + Math.min((finish - start) * 0.32, 5);
    labelStart = end + edge;
    ring(
      knurl(radius, end - start),
      revolve([
        [start, face + edge / 2],
        [end, face + edge / 2],
      ])
    );
    ring(
      black,
      revolve([
        [end, face + edge / 2],
        [end + edge, face],
      ])
    );
  }
  const labelZ = (finish + labelStart) / 2;
  const marker = Math.min(radius * 0.032, (finish - labelStart) * 0.27);
  ring(
    satin(0xd43422, 0.12, 0.35),
    new SphereGeometry(marker, 16, 8).scale(1, 0.44, 1).translate(0, face, labelZ)
  );
  if (typeof document !== 'undefined' && length >= 5) {
    const print = engravings();
    const height = Math.min(4.2, (finish - labelStart) * 0.78);
    const color = new Color(spec.color ?? 0x202125);
    const fill = color.g > 0.4 ? '#202023' : '#e9e8e3';
    const text = lensMount + ' → ' + bodyMount;
    for (const [angle, label] of [
      [-Math.PI / 2, text],
      [Math.PI / 2, name],
    ]) {
      print(
        ring,
        face + edge * 0.15,
        labelZ,
        angle,
        Math.min(1.65 * radius, 0.55 * height * label.length),
        height,
        label,
        { fill, font: '600' }
      );
    }
  }
  ring.finish();
  ring.group.userData.length = length;
  ring.group.userData.bottom = -radius;
  return ring.group;
}
