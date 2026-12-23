import { registerAppLogo, registerAppTheme } from '@kinvolk/headlamp-plugin/lib';

const GREEN = '#3E8635';
const AMBER = '#F0AB00';
const RED = '#C9190B';

registerAppTheme({
  name: 'Console (OpenShift-Look)',
  base: 'light',
  primary: '#0066CC',
  secondary: '#004D99',
  text: { primary: '#151515' },
  link: { color: '#0066CC' },
  background: { default: '#F0F0F0', surface: '#FFFFFF', muted: '#E0E0E0' },
  sidebar: {
    background: '#212427',
    color: '#E0E0E0',
    selectedBackground: '#3C3F42',
    selectedColor: '#FFFFFF',
    actionBackground: '#3C3F42',
  },
  navbar: { background: '#151515', color: '#FFFFFF' },
  radius: 3,
  buttonTextTransform: 'none',
  fontFamily: ['Red Hat Text', 'Helvetica Neue', 'Arial', 'sans-serif'],
});

const ICON_BLUE = '#4394E5';
// Kreislauf-Symbol (zwei Pfeile im Kreis), Linien-Icon im 24x24-Raster
const CYCLE_PATHS = ['M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4', 'M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4'];

function CycleIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ICON_BLUE}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: '0 0 auto' }}
    >
      {CYCLE_PATHS.map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function ConsoleLogo({ logoType }: { logoType?: 'large' | 'small' }) {
  const large = logoType !== 'small';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: large ? 10 : 6,
        color: '#FFFFFF',
        fontWeight: 600,
        fontSize: large ? 18 : 14,
        whiteSpace: 'nowrap',
      }}
    >
      <CycleIcon size={large ? 26 : 20} />
      {large ? 'GitOps Lab Console' : 'GL'}
    </span>
  );
}

registerAppLogo(ConsoleLogo);

// ---------------------------------------------------------------------------
// Alles Weitere arbeitet ausserhalb von React (nur CSS und DOM), damit es die
// App nicht zum Absturz bringen kann. Jede Funktion faengt Fehler selbst ab.
// ---------------------------------------------------------------------------

// 1) Buttons in Dialogen (Ja/Nein): blau mit weisser Schrift
try {
  if (!document.getElementById('openshift-look-css')) {
    const style = document.createElement('style');
    style.id = 'openshift-look-css';
    style.textContent = `
      .MuiDialogActions-root .MuiButton-root {
        background-color: #0066CC !important;
        color: #FFFFFF !important;
        border-color: #0066CC !important;
      }
      .MuiDialogActions-root .MuiButton-root:hover {
        background-color: #004D99 !important;
      }
    `;
    document.head.appendChild(style);
  }
} catch (e) {
  console.warn('[openshift-look] CSS nicht gesetzt', e);
}

// 2) Runde Diagramme der Uebersicht nach Status einfaerben
type Kind = 'usage' | 'health';

function statusColor(kind: Kind, pct: number): string {
  if (kind === 'usage') return pct < 70 ? GREEN : pct < 90 ? AMBER : RED;
  return pct >= 100 ? GREEN : pct >= 90 ? AMBER : RED;
}

function rawColor(el: Element, prop: 'fill' | 'stroke'): string {
  const st = (el as SVGElement).style;
  const v = (st && st.getPropertyValue(prop)) || el.getAttribute(prop) || '';
  if (v) return v;
  try {
    return getComputedStyle(el).getPropertyValue(prop) || '';
  } catch (e) {
    return '';
  }
}

function isDark(color: string): boolean {
  const c = color.trim().toLowerCase();
  if (!c || c === 'none' || c === 'transparent' || c === 'currentcolor') return false;
  if (c === 'black') return true;
  let r: number, g: number, b: number;
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1];
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else {
    const rgb = c.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (!rgb) return false;
    r = +rgb[1];
    g = +rgb[2];
    b = +rgb[3];
  }
  return 0.299 * r + 0.587 * g + 0.114 * b < 60;
}

// Karte = groesster Vorfahre, der genau ein grosses Diagramm enthaelt
function cardOf(svg: SVGSVGElement): HTMLElement | null {
  let card: HTMLElement | null = null;
  let el: HTMLElement | null = svg.parentElement;
  for (let i = 0; el && i < 8; i++, el = el.parentElement) {
    const big = Array.from(el.querySelectorAll('svg')).filter(s => s.getBoundingClientRect().width >= 60);
    if (big.length !== 1) break;
    card = el;
  }
  return card;
}

// Text aller Textknoten, durch Leerzeichen getrennt (textContent klebt "GB" und "58 %" zusammen)
function textOf(el: Element): string {
  const walker = document.createTreeWalker(el, 4);
  const parts: string[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) parts.push(n.nodeValue || '');
  return parts.join(' ');
}

function recolorCharts() {
  try {
    document.querySelectorAll('svg').forEach(svg => {
      const w = svg.getBoundingClientRect().width;
      if (w < 60 || w > 400) return;
      const card = cardOf(svg as SVGSVGElement);
      if (!card) return;
      const text = textOf(card);
      const m = text.match(/(\d+(?:[.,]\d+)?)\s*%/);
      if (!m) return;
      const kind: Kind = /CPU|[KMGT]i?B(?![a-z])/.test(text) ? 'usage' : 'health';
      const color = statusColor(kind, parseFloat(m[1].replace(',', '.')));
      svg.querySelectorAll('path, circle').forEach(shape => {
        const s = shape as SVGElement;
        const marked = s.getAttribute('data-ocp-status') !== null;
        for (const prop of ['fill', 'stroke'] as const) {
          const cur = rawColor(s, prop);
          if ((marked && s.getAttribute('data-ocp-prop') === prop) || isDark(cur)) {
            if (cur.trim().toLowerCase() !== color.toLowerCase()) s.style.setProperty(prop, color, 'important');
            s.setAttribute('data-ocp-status', color);
            s.setAttribute('data-ocp-prop', prop);
            break;
          }
        }
      });
    });
  } catch (e) {
    console.warn('[openshift-look] Diagramm-Faerbung uebersprungen', e);
  }
}

try {
  let timer: number | undefined;
  const schedule = () => {
    if (timer !== undefined) return;
    timer = window.setTimeout(() => {
      timer = undefined;
      recolorCharts();
    }, 300);
  };
  new MutationObserver(schedule).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['d', 'fill', 'stroke', 'style'],
  });
  schedule();
} catch (e) {
  console.warn('[openshift-look] Observer nicht gestartet', e);
}

// 3) Favicon (Browser-Tab): Kreislauf-Symbol auf dunklem Grund
try {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
    '<rect width="24" height="24" rx="5" fill="#151515"/>' +
    '<g transform="translate(3.6 3.6) scale(0.7)" fill="none" stroke="' + ICON_BLUE + '" stroke-width="2.4" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    CYCLE_PATHS.map(d => '<path d="' + d + '"/>').join('') +
    '</g></svg>';
  const href = 'data:image/svg+xml,' + encodeURIComponent(svg);
  const applyFavicon = () => {
    let changed = false;
    const links = document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]');
    links.forEach(l => {
      if (l.getAttribute('href') !== href) {
        l.setAttribute('href', href);
        l.setAttribute('type', 'image/svg+xml');
        l.removeAttribute('sizes');
        changed = true;
      }
    });
    if (links.length === 0) {
      const l = document.createElement('link');
      l.setAttribute('rel', 'icon');
      l.setAttribute('type', 'image/svg+xml');
      l.setAttribute('href', href);
      document.head.appendChild(l);
      changed = true;
    }
    return changed;
  };
  applyFavicon();
  // Falls die App das Icon spaeter wieder ersetzt, erneut setzen
  new MutationObserver(() => {
    applyFavicon();
  }).observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
} catch (e) {
  console.warn('[openshift-look] Favicon nicht gesetzt', e);
}
