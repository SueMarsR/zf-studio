const symbols = {
  bag: '<rect x="2.5" y="6.75" width="19" height="14.5" rx="3"/><path d="M8 6.5V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1.5M8 14l2.65 2.7L16.5 11"/>',
  heart:
    '<path d="M12 21C9 18.35 2 13.4 2 8.15A5.35 5.35 0 0 1 12 5.75a5.35 5.35 0 0 1 10 2.4C22 13.4 15 18.35 12 21Z"/>',
  bookmark: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5V21l-7-4.8L5 21Z"/>',
  load: '<path d="M12 16V3M7 8l5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  aperture:
    '<circle cx="12" cy="12" r="10"/><path d="M14.7 2.4 8 14m13.6-4.4H8.9M18.9 19 12.4 8M9.3 21.6 16 10M2.4 14.4h12.7M5.1 5l6.5 11"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12L3 7m9 5 9-5M7.5 4.5l9 5"/>',
  compare:
    '<path d="M12 2v20M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4m8 0h4a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9a2.7 2.7 0 1 1 4 2.4c-1.1.6-1.4 1-1.4 2M12 17h.01"/>',
  camera:
    '<path d="M3 7h4l1.65-2.6h6.7L17 7h4a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 21 20H3a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 3 7Z"/><circle cx="12" cy="13" r="4"/>',
  ruler: '<path d="m2 15.7 13.7-13.7L22 8.3 8.3 22 2 15.7ZM6 12l2 2m1.5-5.5 2 2m1.5-5.5 2 2"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18m6-18v18"/>',
  reset: '<path d="M3 4v6h6M3.8 9A8.5 8.5 0 1 1 4 16"/>',
  expand:
    '<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1v-5"/>',
  shrink: '<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
  arrows: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M3 12h18"/>',
  rotate:
    '<path d="M4.8 16C1 14.5.8 11.5 3.5 9.5 7 6.9 17 6.9 20.5 9.5 24 12 22 16.3 13 17m2.5-3-3 3 3 2.8M12 3v8"/>',
  move: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3M9 19l3 3 3-3M5 9l-3 3 3 3"/>',
  mouse: '<rect x="5.2" y="2.3" width="13.6" height="19.4" rx="6.8"/><path d="M12 6.3v3.6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  check: '<path d="m5.2 12 4.5 4.5L19 7" stroke-width="2.7"/>',
  lens: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6.5"/><path d="M8.8 12A3.2 3.2 0 0 1 12 8.8"/>',
  sliders:
    '<path d="M4 6h3m4 0h9M4 12h10m4 0h2M4 18h4m4 0h8"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  save: '<path d="M12 3v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  target:
    '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
};
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">${symbols[name]}</svg>`;
