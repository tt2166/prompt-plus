import { art, el } from '../core/dom.js';
import { BASE, CLOUDS, HEIGHT, lightAt, mix, MOON, SPARKLE, SPARKLES, STARS, TOP, WIDTH } from './moments.js';
import { paintedMasks } from './paint.js';
import { paintedScene, type PaintedScene } from './painted.js';

const HORIZON = 'M0 174.500Q150 171.500 300 174.500V200H0Z';
const ROOF = 'M106.200 143.200L131.200 120.800Q132.100 120 133.300 120H176.200Q177.400 120 178.300 120.800L200 143.200Q201.600 145.400 199.200 146H107Q104.600 145.400 106.200 143.200Z';
const GABLE = 'M112.400 146.400L133 128.400L153.600 146.400Z';
const DOOR = 'M144.300 176.700V154A2 2 0 0 1 146.300 152H156.900A2 2 0 0 1 158.900 154V176.700Z';
const PANES = '<rect x="120" y="152" width="16.500" height="15.400" rx="1"/><rect x="168.500" y="152" width="16.500" height="15.400" rx="1"/>';
const MULLIONS = 'M128.250 152V167.400M120 159.700H136.500M176.750 152V167.400M168.500 159.700H185';
const BUSHES = '<circle cx="103.500" cy="166" r="9.500"/><circle cx="92" cy="168.500" r="7.500"/><rect x="85" y="166" width="28" height="12" rx="5"/><circle cx="202.500" cy="165.500" r="9"/><circle cx="212.500" cy="168.500" r="6.500"/><rect x="194" y="166" width="25" height="12" rx="5"/>';
const CLOUD = '<g clip-path="url(#ppDayCloudBase)"><rect x="-34" y="6" width="68" height="12" rx="6"/><circle cx="-24" cy="8" r="9"/><circle cx="-3" cy="2" r="18"/><circle cx="18" cy="5" r="10.500"/><circle cx="27" cy="9" r="7"/></g>';
export interface LightScene {
  readonly el: HTMLElement;
  paint(position: number): void;
}

interface VectorScene {
  readonly el: SVGSVGElement;
  paint(position: number): void;
}

function vectorScene(): VectorScene {
  const markup = [
    '<defs>',
    '<linearGradient id="ppDaySky" x1="0" y1="0" x2="0" y2="1"><stop data-part="sky0" offset="0"/><stop data-part="sky1" offset=".5"/><stop data-part="sky2" offset=".88"/></linearGradient>',
    '<linearGradient id="ppDayGround" x1="0" y1="0" x2="0" y2="1"><stop data-part="ground0" offset="0"/><stop data-part="ground1" offset="1"/></linearGradient>',
    '<linearGradient id="ppDayWall" gradientUnits="userSpaceOnUse" x1="111" y1="0" x2="195" y2="0"><stop data-part="wall0" offset="0"/><stop data-part="wall1" offset="1"/></linearGradient>',
    '<radialGradient id="ppDaySun" cx=".5" cy=".42" r=".6"><stop data-part="sun0" offset="0"/><stop data-part="sun1" offset="1"/></radialGradient>',
    '<radialGradient id="ppDayHalo"><stop data-part="halo0" offset="0" stop-opacity=".7"/><stop data-part="halo1" offset="1" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="ppDayMoon"><stop offset="0" stop-color="#ffe98f" stop-opacity=".5"/><stop offset="1" stop-color="#ffe98f" stop-opacity="0"/></radialGradient>',
    `<clipPath id="ppDayLand"><path d="${HORIZON}"/></clipPath>`,
    '<clipPath id="ppDayCloudBase"><rect x="-40" y="-30" width="80" height="46" rx="2.400"/></clipPath>',
    '<filter id="ppDaySoft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.800"/></filter>',
    '<filter id="ppDayGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 .5 0 0 0 0 .48 0 0 0 0 .46 0 0 0 .22 -.06"/></filter>',
    '</defs>',
    `<rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" fill="url(#ppDaySky)"/>`,
    `<g data-part="stars"><g fill="#fff6d8" opacity=".75">${STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><g fill="#ffe9a0">${SPARKLES.map(([x, y, k]) => `<path d="${SPARKLE}" transform="translate(${x} ${y}) scale(${k})"/>`).join('')}</g></g>`,
    `<g data-part="moon" transform="translate(${MOON[0]} ${MOON[1]})"><circle r="34" fill="url(#ppDayMoon)"/><path d="M-1 -15A15 15 0 1 0 13 9.500A12 12 0 0 1 -1 -15Z" fill="#ffe58a"/></g>`,
    '<circle data-part="halo" fill="url(#ppDayHalo)"/><circle data-part="sun" fill="url(#ppDaySun)"/>',
    CLOUDS.map(([name]) => `<g data-part="${name}">${CLOUD}</g>`).join(''),
    `<g data-part="bushes">${BUSHES}</g>`,
    `<path d="${HORIZON}" fill="url(#ppDayGround)"/>`,
    '<g clip-path="url(#ppDayLand)"><path data-part="sheen" d="M0 174.500Q150 171.500 300 174.500V180Q150 175 0 188Z" fill="#ffffff"/><polygon data-part="cast" filter="url(#ppDaySoft)"/></g>',
    '<g data-part="chimney"><rect x="170" y="114" width="10.600" height="10"/><rect x="167.600" y="110.600" width="15.400" height="5" rx="1.600"/></g>',
    '<rect x="111" y="145" width="84" height="31.700" fill="url(#ppDayWall)"/>',
    `<path data-part="roof" d="${ROOF}"/><path data-part="gable" d="${GABLE}"/>`,
    `<g data-part="glow" fill="#ffe27a" filter="url(#ppDaySoft)">${PANES}</g><g data-part="windows">${PANES}</g><path data-part="mullions" d="${MULLIONS}" fill="none" stroke-width="1.400"/>`,
    `<path data-part="door" d="${DOOR}"/><circle data-part="knob" cx="147.800" cy="165.200" r=".850"/>`,
    `<rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" filter="url(#ppDayGrain)" style="mix-blend-mode:soft-light"/>`,
  ].join('');
  const root = art(markup, 'pp-light__picture', `0 ${TOP} ${WIDTH} ${HEIGHT - TOP}`);
  root.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const parts = new Map<string, SVGElement>();
  for (const node of root.querySelectorAll<SVGElement>('[data-part]')) parts.set(node.dataset['part'] ?? '', node);
  const set = (name: string, attributes: Readonly<Record<string, string | number>>): void => {
    const node = parts.get(name);
    if (node) for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  };

  return {
    el: root,
    paint(position: number): void {
      const light = lightAt(position);
      if (!light) return;
      const { now, progress, cast, wall } = light;
      set('sky0', { 'stop-color': now.sky[0] });
      set('sky1', { 'stop-color': now.sky[1] });
      set('sky2', { 'stop-color': now.sky[2] });
      set('ground0', { 'stop-color': now.ground[0] });
      set('ground1', { 'stop-color': now.ground[1] });
      set('sun0', { 'stop-color': mix(now.sunColour, '#ffffff', 0.45) });
      set('sun1', { 'stop-color': now.sunColour });
      set('halo0', { 'stop-color': now.sunColour });
      set('halo1', { 'stop-color': now.sunColour });
      set('sun', { cx: now.sun[0].toFixed(1), cy: now.sun[1].toFixed(1), r: now.sun[2].toFixed(1) });
      set('halo', { cx: now.sun[0].toFixed(1), cy: now.sun[1].toFixed(1), r: (now.sun[2] * 2.3).toFixed(1) });
      set('stars', { opacity: now.stars.toFixed(3) });
      set('moon', { opacity: now.moon.toFixed(3) });
      for (const [name, start, travel, y, scale] of CLOUDS) {
        set(name, { fill: now.cloud, opacity: now.cloudOpacity.toFixed(3), transform: `translate(${(start + progress * travel).toFixed(1)} ${y}) scale(${scale})` });
      }
      set('bushes', { fill: now.bush });
      set('sheen', { opacity: (0.1 * (1 - now.stars)).toFixed(3) });
      const [left, right, base] = BASE;
      const corners: ReadonlyArray<readonly [number, number]> = [[left, base - 4], [right, base - 4], [right + cast.reach, base + cast.drop], [left + cast.reach, base + cast.drop]];
      set('cast', { points: corners.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: cast.colour, opacity: cast.strength.toFixed(3) });
      set('wall0', { 'stop-color': wall.left });
      set('wall1', { 'stop-color': wall.right });
      set('gable', { fill: wall.gable });
      set('roof', { fill: now.roof });
      set('chimney', { fill: mix(now.roof, '#000000', 0.06) });
      set('door', { fill: now.door });
      set('knob', { fill: mix(now.door, '#000000', 0.35) });
      set('windows', { fill: mix(now.pane, '#ffe066', now.windows) });
      set('mullions', { stroke: mix(now.wall, '#ffffff', 0.06) });
      set('glow', { opacity: (now.windows * 0.7).toFixed(3) });
    },
  };
}

export function lightScene(): LightScene {
  const vector = vectorScene();
  const root = el('div', 'pp-light', undefined, [vector.el]);
  let painted: PaintedScene | null = null;
  let position = 0;
  let shown: number | null = null;
  void paintedMasks().then((masks) => {
    painted = masks ? paintedScene(masks) : null;
    if (!painted) return;
    painted.paint(position);
    root.replaceChildren(painted.el);
    root.dataset['state'] = 'painted';
  });
  return {
    el: root,
    paint(next: number): void {
      if (next === shown) return;
      shown = position = next;
      (painted ?? vector).paint(next);
    },
  };
}

export function warmArt(): Promise<void> {
  return paintedMasks().then(() => undefined);
}
