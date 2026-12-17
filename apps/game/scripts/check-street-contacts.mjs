#!/usr/bin/env node
/** Run with node --experimental-strip-types scripts/check-street-contacts.mjs.
 * Use the same optional Playwright installation as benchmark-saigon.mjs.
 * Execute the production GLSL against a 24-bit depth buffer, including the
 * screen edges. Test numbers only. No fixtures are added to the game. */
import assert from "node:assert/strict";
import { contactVisibilityGLSL } from "../src/features/testbus/openworld/world/contactVisibility.ts";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: process.argv.includes("--software")
    ? ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : process.argv.includes("--egl") ? ["--use-gl=angle", "--use-angle=gl-egl", "--ignore-gpu-blocklist"] : [],
});
try {
  const page = await browser.newPage();
  const results = await page.evaluate(kernel => {
    const canvas = document.createElement("canvas");
    const w = canvas.width = 128, h = canvas.height = 96;
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
    if (!gl) throw new Error("WebGL 2 required");
    const program = gl.createProgram();
    function add(type, text) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, "#version 300 es\n" + text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    add(gl.VERTEX_SHADER, `
      out vec2 vUv;
      void main() {
        vUv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
        gl_Position = vec4(2. * vUv - 1., 0., 1.);
      }
    `);
    add(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform highp sampler2D tDepth;
      uniform vec2 uClip, uPixel;
      uniform float uAoStrength, uIndoors;
      in vec2 vUv;
      out vec4 shade;
      ${kernel}
      void main() {
        shade = vec4(contactVisibility(uIndoors < 0.5), contactVisibility(false), 1., 1.);
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    const near = .05, far = 1400;
    gl.uniform2f(gl.getUniformLocation(program, "uClip"), near, far);
    gl.uniform2f(gl.getUniformLocation(program, "uPixel"), 1 / w, 1 / h);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const depths = new Uint32Array(w * h), pixels = new Uint8Array(w * h * 4);
    const project = metres => (far - near * far / metres) / (far - near);
    function sample(m, dx, dy, step = 0, reverse = false, indoors = false, strength = .36) {
      const delta = project(m) - project(m - step);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const plane = project(m) + dx * (x - w / 2) + dy * (y - h / 2);
        const z = plane - ((x >= w / 2) !== reverse ? delta : 0);
        if (z <= 0 || z >= 1) throw new Error("Test plane outside frustum");
        depths[x + y * w] = Math.round(z * 0xffffffff);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, depths);
      gl.uniform1f(gl.getUniformLocation(program, "uIndoors"), Number(indoors));
      gl.uniform1f(gl.getUniformLocation(program, "uAoStrength"), strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      if (gl.getError() || gl.isContextLost()) throw new Error("Contact depth probe failed");
      let shaded = 0, distant = 0, legacy = 0, changed = 0;
      for (let i = 0; i < depths.length; i++) {
        const [value, old] = [pixels[4 * i], pixels[4 * i + 1]];
        if (value !== old) changed++;
        if (old < 255) legacy++;
        if (value < 255) {
          shaded++;
          const x = reverse ? w - 1 - i % w : i % w;
          if (x >= w / 2 || x < w / 2 - 22) distant++;
        }
      }
      return { shaded, distant, legacy, changed };
    }
    const vendor = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: vendor ? gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      planes: [[4, 3e-5, 0], [6, -6e-5, 4e-5], [12, 1e-5, -1.5e-5], [35, 0, 7e-6]].map(p => sample(...p)),
      contacts: [false, true].map(flip => sample(6, 0, 0, .4, flip)),
      indoor: sample(6, 0, 2e-5, .4, false, true),
      disabled: sample(6, 0, 2e-5, .4, false, false, 0),
      skyline: sample(160, 0, 0, .4),
      separated: sample(8, 0, 0, 6),
    };
  }, contactVisibilityGLSL);
  console.log(JSON.stringify(results));
  for (const plane of results.planes) {
    assert(plane.legacy > 0, "Control must exercise the sloping surface");
    assert.equal(plane.shaded, 0, "A single plane must not occlude itself");
  }
  for (const contact of results.contacts) {
    assert(contact.shaded > 300, "Keep nearby contacts on either side");
    assert.equal(contact.distant, 0, "Keep the foreground and distant background intact");
  }
  const [left, right] = results.contacts.map(c => c.shaded);
  assert(Math.abs(left - right) < .05 * Math.max(left, right), "Avoid a bias for either face of the step");
  assert.equal(results.indoor.changed, 0);
  assert(results.indoor.shaded > 0);
  for (const sample of [results.disabled, results.skyline, results.separated]) assert.equal(sample.shaded, 0);
} finally {
  await browser.close();
}
