import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  ...nextVitals,
  globalIgnores(['.next/**', 'next-env.d.ts', 'public/**', 'marketing/**', 'content/**', 'app/**/code/**', 'app/**/quiz/**']),
  {
    rules: {
      'react/no-unescaped-entities': 'off',
      'react/jsx-no-comment-textnodes': 'off',
      // eslint-config-next 16 turns on the React Compiler rules, which this app does not use yet:
      // about 650 existing findings. Turn them on one at a time as the code is migrated.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/static-components': 'off',
    },
  },
]);
