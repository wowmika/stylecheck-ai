import { cpSync } from 'node:fs';

// Serve the exact installed SIMD and non-SIMD runtimes from the app origin.
cpSync('node_modules/@mediapipe/tasks-vision/wasm','public/pose-wasm',{recursive:true});
