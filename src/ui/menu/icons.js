const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>';
const CLOUD = '<path d="M7.500 15.500a4 4 0 0 1 .3-8 5 5 0 0 1 9.500 1.300 3.400 3.400 0 0 1-.3 6.700z"/>';
const FLAKE = '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>';
const MOON = '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>';
const ICONS = {
  '[data-m=walk]': '<circle cx="13" cy="4.500" r="1.800"/><path d="M8 11.500l3-3 2.500.5 1.500 3 3 1M12 9l-1 5.500 3 2.500 1 4.500M10.500 15.500L9 18l-3 3"/>',
  '[data-m=boat]': '<path d="M3 13h18l-3 5H6zM6 13l2-5h6l3 5M3 21c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 3-1 1.500 1 3 1"/>',
  '[data-m=car]': '<path d="M3 16v-4l2.500-1L8 6.500h8l2.500 4.500 2.500 1v4zM5.500 11h13"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/>',
  '[data-m=skate]': '<path d="M3 19c3 1.500 15 1.500 18 0M17 3l-5 14M17 3l1.500-.5M8 8.500l3 1.500 3-1M9 10l-1 4 2 4"/><circle cx="8.500" cy="5.500" r="1.700"/>',
  '[data-m=fly]': '<path d="M2.500 10c3-3 6.500-2.500 9.500 2 3-4.500 6.500-5 9.500-2M12 12v3M7 19l5-3 5 3"/>',
  '[data-m=roof]': '<path d="M3 12l9-7 9 7M6 10v10h12V10M10 20v-5h4v5"/>',
  '[data-m=wing]': '<path d="M3 9c3-6 15-6 18 0-3-1.500-15-1.500-18 0zM3.500 9.500L11 17M20.500 9.500L13 17M9 8l2.500 9M15 8l-2.500 9"/><circle cx="12" cy="19" r="1.800"/>',
  '[data-t=dawn]': '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 3v6M9.500 5.500L12 3l2.500 2.500M4 12l1.500 1M20 12l-1.500 1"/>',
  '[data-t=day]': SUN,
  '[data-t=dusk]': '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 3v6M9.500 6.500L12 9l2.500-2.500M4 12l1.500 1M20 12l-1.500 1"/>',
  '[data-t=white]': '<path d="M3 15h18M6 19h12M7.500 15a4.500 4.500 0 0 1 9 0M18 3.500a3 3 0 1 0 3 4 3.500 3.500 0 0 1-3-4z"/>',
  '[data-t=night]': MOON,
  '[data-t=autumn]': '<path d="M5 19L16 8M6 18C3 10 9 4 20 4c0 11-6 17-14 14zM11 13V8.500M11 13h4.500"/>',
  '[data-t=winter]': '<path d="M9 8v13M3.400 11.300l11.200 6.500M14.600 11.300L3.400 17.800M18 3a3.500 3.500 0 1 0 3.500 4.800A4 4 0 0 1 18 3z"/>',
  '[data-t=frost]': FLAKE,
  '[data-w=clear]': SUN,
  '[data-w=cloud]': `<g transform="translate(0 1)">${CLOUD}</g>`,
  '#brain': `<g transform="translate(0 -2)">${CLOUD}</g><path d="M8.500 17l-1 3M12.500 17l-1 3M16.500 17l-1 3"/>`,
  '[data-w=storm]': `<g transform="translate(0 -2)">${CLOUD}</g><path d="M13 14.500L10.500 18h3L11 21.500"/>`,
  '[data-w=fog]': '<path d="M4 7h12M8 11h12M3 15h14M8 19h10"/>',
  '[data-w=snow]': `<g transform="translate(0 -2)">${CLOUD}</g><path d="M8 17.500v.1M12 19.500v.1M16 17.500v.1M10 21.500v.1M14.500 21.500v.1" stroke-width="2.400"/>`,
  '[data-w=aurora]': '<path d="M4 17c0-6 3-4 4-10M9 18c0-7 3-5 4-13M14 18c0-7 3-5 5-12M3 21h18"/>',
  '#bfl': '<path d="M6 12V7l6-4 6 4v5M3 16c1.500 0 1.500-1.500 3-1.500S7.500 16 9 16s1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500M3 20.500c1.500 0 1.500-1.500 3-1.500s1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500"/>',
  '#bfind': '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  '#bbr': '<path d="M2 18h20M5 18v-4M19 18v-4M5 14l5-7M19 14l-5-7M7 11.200V14M17 11.200V14"/>',
  '#bsail': '<path d="M12 3v14M12 4c5 2 7 6 7 10h-7zM12 6c-4 2-6 5-6.500 8H12M3.500 17h17L18 21H6z"/>',
  '#bfw': '<path d="M12 12v9M12 9V3M9.500 10L5 6.500M14.500 10L19 6.500M9 13l-5 1M15 13l5 1"/>',
  '#bconv': '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>',
  '#btour': '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>',
  '#bkino': '<path d="M3 10h18v10H3zM3 10l1-4.500L20.500 3l.5 3.500L3 10zM8.500 5l2 3.500M14 4l2 3.500"/>',
  '#bph': '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
  '#bmap': '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
};

const icon = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`)}")`;
export const iconRules = Object.entries(ICONS).map(([target, body]) => `#menu ${target}::before{--icon:${icon(body)}}`).join('');
