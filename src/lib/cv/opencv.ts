// OpenCV exports a CommonJS Promise. Namespace interop can rebind its then method.
export async function loadOpenCV() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ready: Promise<typeof import('@techstark/opencv-js')> = require('@techstark/opencv-js');
  return ready;
}
