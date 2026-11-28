// Renders each gallery shader once (t = 14 s) into src/assets/gallery/<id>.jpg, and fails loudly
// if any shader does not compile. Run: node scripts/gallery-thumbs.mjs
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

// gallery-shaders.ts has no imports, so Node can load it with its built-in type stripping
const S = await import(new URL('../src/bg/gallery-shaders.ts', import.meta.url).href);
const cat = readFileSync('src/core/bg-gallery.ts', 'utf8');
const items = [...cat.matchAll(/id: '([\w-]+)'[^\n]*?sh\(S\.(SH_\w+)/g)].map(([, id, name]) => ({ id, shader: S[name] }));
console.log(items.length, 'shaders');
mkdirSync('src/assets/gallery', { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<canvas id="c" width="480" height="300"></canvas>');
let bad = 0;
for (const it of items) {
  const r = await page.evaluate(({ src }) => {
    const c = document.getElementById('c');
    const gl = c.getContext('webgl2', { preserveDrawingBuffer: true });
    const vs = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
    const fs = '#version 300 es\nprecision highp float;\nuniform float iTime; uniform vec3 iResolution; uniform vec4 iMouse;\nout vec4 oc;\n' + src + '\nvoid main(){ mainImage(oc, gl_FragCoord.xy); oc.a = 1.; }';
    const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    try {
      const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(gl.getUniformLocation(pr, 'iTime'), 14); gl.uniform3f(gl.getUniformLocation(pr, 'iResolution'), c.width, c.height, 1);
      gl.uniform4f(gl.getUniformLocation(pr, 'iMouse'), c.width * 0.62, c.height * 0.45, 0, 0);
      gl.viewport(0, 0, c.width, c.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
      return { url: c.toDataURL('image/jpeg', 0.8) };
    } catch (e) { return { err: String(e.message || e) }; }
  }, { src: it.shader });
  if (r.err) { bad++; console.error('✗', it.id, r.err.slice(0, 600)); continue; }
  writeFileSync(`src/assets/gallery/${it.id}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log('✓', it.id);
}
await browser.close();
if (bad) process.exit(1);
