import next from '@next/eslint-plugin-next';
import hooks from 'eslint-plugin-react-hooks';
import ts from 'typescript-eslint';
import js from '@eslint/js';

export default [
  {ignores:['.next/**','next-env.d.ts','test-results/**']},
  js.configs.recommended,
  ...ts.configs.recommended,
  hooks.configs.flat.recommended,
  next.configs['core-web-vitals'],
  {rules:{'@next/next/no-img-element':'off'}},
  {files:['scripts/*.mjs'],languageOptions:{globals:{
    process:'readonly',console:'readonly',URL:'readonly',fetch:'readonly',AbortSignal:'readonly',
    Buffer:'readonly',Response:'readonly'
  }}}
];
