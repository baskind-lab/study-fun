/** 🧸 Takes the picture of a piece of clay (clay.ts), lit by the cabin's lamp: the squishies (squishy-models.ts). */
import { programOf } from '../src/cabin/gl.ts';
import { type Piece, SIZE, mesh, solids } from './clay.ts';
import { type Pose, place } from './poses.ts';

const VERTEX = `attribute vec3 p,n,c;attribute float o;uniform mat4 m;uniform float zoom;varying vec3 N,C,P;varying float O;
void main(){vec4 w=m*vec4(p,1.);N=mat3(m)*n;C=c;P=p;O=o;
gl_Position=vec4(w.xy*zoom,-w.z*.3,1.-w.z*.16);}`;
// the same lamp as the rest of the cabin: warm, from the upper left; a soft skin, a shine, and a glow around the edge
const FRAGMENT = `precision highp float;varying vec3 N,C,P;varying float O;uniform float gloss;
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
return mix(mix(mix(hash(i),hash(i+e.yxx),f.x),mix(hash(i+e.xyx),hash(i+e.yyx),f.x),f.y),
mix(mix(hash(i+e.xxy),hash(i+e.yxy),f.x),mix(hash(i+e.xyy),hash(i+e.yyy),f.x),f.y),f.z);}
void main(){vec3 n=normalize(N),l=normalize(vec3(-.5,.68,.62)),col=C;float a;
vec3 q=P*26.;a=noise(q);
n=normalize(n-(vec3(noise(q+vec3(.3,0,0)),noise(q+vec3(0,.3,0)),noise(q+vec3(0,0,.3)))-a)*(1.-gloss)*.7);
col*=.86+.28*a*(1.-gloss);
float d=dot(n,l),lit=max(0.,(d+.25)/1.25);
vec3 light=mix(vec3(.3,.19,.13),vec3(.5,.52,.6),n.y*.5+.5)*O+vec3(1.5,1.3,1.02)*lit*mix(.45,1.,O)+vec3(.3,.15,.05)*max(0.,-d)*O;
float h=max(0.,dot(n,normalize(l+vec3(0,0,1))));
col=col*light+vec3(1.,.93,.8)*(pow(h,mix(18.,140.,gloss))*mix(.14,1.3,gloss))*O;
col+=(C*.7+.12)*pow(1.-max(0.,n.z),3.)*.55*O;
gl_FragColor=vec4(pow(col/(1.+col*.22),vec3(.4545)),1);}`;

export function photograph(canvas: HTMLCanvasElement, piece: Piece, zoom: number, pose: Pose) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true })!,
    program = programOf(gl, VERTEX, FRAGMENT)!,
    { corners, faces } = mesh(piece, solids(piece.lumps)),
    at = (name: string) => gl.getUniformLocation(program, name);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  let from = 0;
  for (const [name, size] of Object.entries({ p: 3, n: 3, c: 3, o: 1 })) {
    const where = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, size, gl.FLOAT, false, SIZE * 4, from * 4);
    from += size;
  }
  gl.uniformMatrix4fv(at('m'), false, place(pose, [0, 0, 0]));
  gl.uniform1f(at('zoom'), zoom);
  gl.uniform1f(at('gloss'), piece.gloss ?? 0.25);
  gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
}
