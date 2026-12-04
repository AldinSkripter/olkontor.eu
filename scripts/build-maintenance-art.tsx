/**
 * Erzeugt public/brand/maintenance-art.svg (Fass-Illustration als eigenständige SVG-Datei mit eingebetteter Animation).
 * Wird von der Wartungsseite per <img> geladen – ohne Next.js-Laufzeit und ohne Netzwerkabruf der Seite.
 * Aufruf: npx tsx scripts/build-maintenance-art.tsx
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFileSync } from 'node:fs';
import { HeroArt } from '../src/components/site/HeroArt';

const markup = renderToStaticMarkup(createElement(HeroArt));
const style =
  '<style>@keyframes drip{0%,12%{transform:translateY(-14px) scale(.6);opacity:0}26%{opacity:1}70%{transform:translateY(42px) scale(1);opacity:1}80%,100%{transform:translateY(54px) scale(.2);opacity:0}}' +
  '@keyframes ripple{0%{transform:scale(.5);opacity:.8}100%{transform:scale(1.6);opacity:0}}' +
  '.anim-drip{animation:drip 3.6s ease-in infinite;transform-box:fill-box;transform-origin:center}' +
  '.anim-ripple{animation:ripple 3.6s ease-out infinite;transform-box:fill-box;transform-origin:center}' +
  '@media (prefers-reduced-motion:reduce){.anim-drip,.anim-ripple{animation:none}}</style>';
const svg = markup.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/<defs>/, `${style}<defs>`);
writeFileSync('public/brand/maintenance-art.svg', svg);
console.log('public/brand/maintenance-art.svg erzeugt (' + svg.length + ' Bytes)');
