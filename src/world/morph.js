import * as THREE from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'
import { rnd } from '../kit.js'
// 一群小圆点从一个形状飞成另一个形状。全在顶点着色器里算，几万个点也不吃 CPU
export class Morph extends THREE.Points {
  constructor(n, size = 0.16) {
    const g = new THREE.BufferGeometry()
    for (const [k, s] of [['position', 3], ['to', 3], ['color', 3], ['to2', 3], ['rnd4', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s))
    for (let i = 0; i < n * 4; i++) g.attributes.rnd4.array[i] = Math.random()
    super(g, new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 }, sz: { value: size }, px: { value: 800 }, t: { value: 0 }, sp: { value: 1 } }, transparent: false,
      vertexShader: `attribute vec3 to,color,to2; attribute vec4 rnd4; uniform float k,sz,px,t,sp; varying vec3 c; varying float v;
      void main(){ float d=rnd4.x*.45; float a=clamp((k-d)/.55,0.,1.); a=a*a*(3.-2.*a); vec3 p=mix(position,to,a); float m=sin(a*3.14159);
        float w=rnd4.y*6.283+t*(1.5+rnd4.z*2.); p+=vec3(cos(w),sin(w),.6+rnd4.w*1.7)*m*sp*(1.+rnd4.z*1.6); c=mix(color,to2,a); v=1.-smoothstep(.93,1.,k)*step(rnd4.w,2.);
        vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(1.5,sz*(.6+rnd4.z*.8)*v*px/-q.z); }`,
      fragmentShader: 'varying vec3 c; varying float v; void main(){ if(v<.01) discard; vec2 p=gl_PointCoord-.5; float r=length(p); if(r>.5) discard; float l=.86+.22*dot(normalize(vec3(p.x,-p.y,.42)),normalize(vec3(-.5,.6,.7))); gl_FragColor=vec4(c*l,1.);\n#include <colorspace_fragment>\n}',
    }))
    this.n = n; this.frustumCulled = false; this.visible = false; this.k = 1
  }
  // from/to：函数 (i, 写入数组) => 颜色
  fill(from, to) {
    const a = this.geometry.attributes, p = [0, 0, 0]
    for (let i = 0; i < this.n; i++) { let c = from(i, p); a.position.setXYZ(i, ...p); a.color.setXYZ(i, c.r, c.g, c.b); c = to(i, p) || c; a.to.setXYZ(i, ...p); a.to2.setXYZ(i, c.r, c.g, c.b) }
    for (const k of ['position', 'to', 'color', 'to2']) a[k].needsUpdate = true
  }
  play(dur = 1.6, spread = 1) { this.k = 0; this.dur = dur; this.visible = true; this.material.uniforms.sp.value = spread }
  update(dt, h) { if (!this.visible) return; this.k += dt / this.dur; const u = this.material.uniforms; u.k.value = Math.min(1, this.k); u.t.value += dt; u.px.value = h; if (this.k >= 1) this.visible = false }
}
// 在一组网格的表面上随机取点（按面积分配）
export function surface(root) {
  root.updateWorldMatrix(true, true); const L = [], v = new THREE.Vector3(); let sum = 0
  root.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position || o.isInstancedMesh) return; o.geometry.computeBoundingSphere(); const s = o.getWorldScale(v), a = o.geometry.boundingSphere.radius ** 2 * s.x * s.y + 1e-6; L.push({ o, a }); sum += a })
  for (const l of L) l.s = new MeshSurfaceSampler(l.o).build()
  return (i, p) => { let r = rnd(sum), l = L[0]; for (l of L) if ((r -= l.a) < 0) break; l.s.sample(v); v.applyMatrix4(l.o.matrixWorld); p[0] = v.x; p[1] = v.y; p[2] = v.z; return l.o.material.color }
}
