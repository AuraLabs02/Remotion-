import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Fonts are bundled locally so renders never depend on the network.
const variable = [
  {family: 'Roboto', file: 'Roboto-latin-var.woff2'},
  {family: 'Inter', file: 'Inter-latin-var.woff2'},
  {family: 'JetBrains Mono', file: 'JetBrainsMono-latin-var.woff2'},
];

// Chakra Petch matches the squared, chamfered lettering of the Cloud Codes banner.
const chakra = ['500', '600', '700'];

export const fontsReady = Promise.all([
  ...variable.map((f) =>
    loadFont({family: f.family, url: staticFile(`fonts/${f.file}`), weight: '100 900', format: 'woff2'}),
  ),
  ...chakra.map((w) =>
    loadFont({family: 'Chakra Petch', url: staticFile(`fonts/ChakraPetch-${w}-latin.woff2`), weight: w, format: 'woff2'}),
  ),
]);
