/**
 * 🌲 A picture of the world outside that has depth and moves: what is near slides over what is far as the phone tilts, trees and
 * grass sway in the wind, and water runs and glints here and there. How near, how windy and how wet every place is, the picture's -depth says (tools/outdoors.py).
 */
import { programOf } from './gl.ts';
import { tilt } from './tilt-depth.ts';

const VERTEX = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0,1);}`;
const FRAGMENT = `precision highp float;varying vec2 v;uniform sampler2D picture,map;uniform vec2 lean;uniform float t;
void main(){vec2 p=v;
for(int i=0;i<4;i++)p=v+lean*(texture2D(map,p).r-.5);
vec3 m=texture2D(map,p).rgb;
float wind=sqrt(max(0.,m.g-.02))*(.6+.4*sin(t*.4+v.x*3.));
p.x+=wind*(sin(t*1.6+v.x*22.+v.y*9.)+.4*sin(t*3.1+v.x*70.+v.y*40.))*.003;
p+=m.b*vec2(sin(v.y*260.-t*2.2),sin(v.x*90.+v.y*210.+t*1.7))*.0016;
vec2 wave=v*vec2(70.,190.),spot=fract(wave)-.5;
vec3 any=fract(sin(dot(floor(wave),vec2(12.99,78.23)))*vec3(43758.5,22578.1,19642.3));
float glint=step(.7,any.x)*smoothstep(.45,0.,length(spot+(any.yz-.5)*.5))*pow(max(0.,sin(t*(1.+any.y)+any.z*6.28)),6.);
gl_FragColor=vec4(texture2D(picture,p).rgb+m.b*glint*.35,1);}`;
/** How far the nearest and the furthest slide, in shares of the picture. */
const SLIDE = 0.03;
/** This phone was too slow for it once: it is not tried again. */
let slow = false;

/** Sets the picture `img` in motion on a canvas over it. Where there is no 3D, or it is slow, the picture stays as it is. */
export async function live(img: HTMLImageElement, map: string, gone: AbortSignal) {
  if (slow) return;
  const depth = new Image();
  depth.src = map;
  await Promise.all([img.decode(), depth.decode()]);
  if (gone.aborted) return;
  const canvas = document.createElement('canvas'),
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: true, // without a graphics chip the processor would paint it, all the time
    });
  if (!gl) return;
  // phones allow only a few of these: it is given back at once
  const stop = () => {
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  const program = programOf(gl, VERTEX, FRAGMENT);
  if (!program) return stop();
  const at = (name: string) => gl.getUniformLocation(program, name);
  [img, depth].forEach((source, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  });
  gl.uniform1i(at('map'), 1);
  // one triangle that covers it all
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // no more pixels than are seen, nor than the picture has
  const seen = Math.min(1, (img.clientHeight * Math.min(devicePixelRatio, 2)) / img.naturalHeight);
  canvas.width = img.naturalWidth * seen;
  canvas.height = img.naturalHeight * seen;
  gl.viewport(0, 0, canvas.width, canvas.height);
  canvas.className = img.className;
  img.after(canvas);
  gone.addEventListener('abort', stop);
  const [lean, t] = [at('lean'), at('t')];
  let [x, y, last, late] = [0, 0, 0, 0];
  const frame = (ms: number) => {
    if (!canvas.isConnected) return;
    const now = ms / 1000,
      { top, bottom } = canvas.getBoundingClientRect();
    // half as often as the screen can, and not at all when it is scrolled away
    if (now - last > 0.028 && bottom >= 0 && top <= innerHeight) {
      // it follows the hand softly, and is never quite still
      x += (tilt.x + 0.35 * Math.sin(now * 0.45) - x) * 0.08;
      y += (tilt.y + 0.2 * Math.sin(now * 0.31) - y) * 0.08;
      gl.uniform2f(lean, x * SLIDE, y * SLIDE * 0.5);
      gl.uniform1f(t, now % 3600);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // a weak graphics chip holds up the whole page: then the picture is enough
      late = Math.max(0, late + (now - last > 0.08 ? 1 : -1));
      last = now;
      if (late > 24 || gl.isContextLost()) {
        slow = late > 24;
        return void canvas.animate({ opacity: 0 }, 600).finished.then(stop, () => {});
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
