import next from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';
export default [...next,...typescript,{rules:{'@next/next/no-img-element':'off'}},{ignores:['.next/**','next-env.d.ts','test-results/**']}];
