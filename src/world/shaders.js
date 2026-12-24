import * as THREE from 'three'
export const wind = { value: 0 }, time = { value: 0 }, night = { value: 0 }
const HASH = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}'
export const HAZE = [new THREE.Color('#ffd9ea'), new THREE.Color('#5b3f9e')]
// 海：颜色一块一块的，岸边有泡沫圈
export function sea(rects, circles) {
  return new THREE.ShaderMaterial({
    uniforms: { t: time, n: night, R: { value: rects }, C: { value: circles } }, depthWrite: true,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t,n; uniform vec4 R[${rects.length}]; uniform vec3 C[${circles.length}]; ${HASH}
    float aa(float d){ float f=fwidth(d); return smoothstep(-f,f,d); }
    void main(){ float d=1e3; for(int i=0;i<${rects.length};i++){ vec2 q=abs(w.xy-R[i].xy)-R[i].zw+2.4; d=min(d,length(max(q,0.))+min(max(q.x,q.y),0.)-2.4); } for(int i=0;i<${circles.length};i++) d=min(d,length(w.xy-C[i].xy)-C[i].z);
      float far=length(w.xy-cameraPosition.xy);
      vec3 deep=mix(vec3(.18,.62,.98),vec3(.10,.09,.36),n), mid=mix(vec3(.27,.74,1.),vec3(.15,.14,.47),n), sh=mix(vec3(.45,.90,.96),vec3(.25,.28,.70),n), fo=mix(vec3(1.),vec3(.72,.70,1.),n);
      vec2 p=w.xy*.16; float a=ns(p+vec2(t*.10,t*.05))+ns(p*2.1-vec2(t*.07,-t*.09))*.5;
      vec3 c=mix(deep,mid,aa(a-.78)); float e=d+(ns(w.xy*.55+t*.18)-.5)*1.6; c=mix(c,sh,1.-aa(e-3.6));
      float r=e*.62-t*.22; float ring=abs(fract(r)-.5); float k=smoothstep(3.8,.3,d); c=mix(c,fo,(1.-aa(ring-.16*k))*step(d,3.9)*.85); c=mix(c,fo,1.-aa(e-.42));
      float g=ns(w.xy*1.3+vec2(t*.5,0.))*ns(w.xy*1.1-vec2(0.,t*.45)); c=mix(c,fo,aa(g-.66)*(1.-smoothstep(30.,80.,far))*.9);
      vec3 hz=mix(vec3(1.,.70,.83),vec3(.13,.07,.36),n); c=mix(c,hz,smoothstep(70.,250.,far)); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>

    }` })
}
export function sky() {
  return new THREE.ShaderMaterial({
    uniforms: { t: time, n: night }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float t,n; ${HASH}
    float aa(float v){ float f=fwidth(v); return smoothstep(-f,f,v); }
    void main(){ vec3 v=normalize(d); float h=v.z;
      vec3 day=mix(vec3(1.,.70,.83),mix(vec3(1.,.86,.62),vec3(.30,.72,1.),smoothstep(.10,.42,h)),smoothstep(0.,.12,h)); vec3 nit=mix(vec3(.13,.07,.36),vec3(.035,.02,.16),smoothstep(0.,.5,h)); vec3 c=mix(day,nit,n);
      vec3 s=normalize(vec3(-.28,1.,.20)); float a=acos(clamp(dot(v,s),-1.,1.)); float ray=atan(v.z-s.z,v.x-s.x);
      c=mix(c,mix(vec3(1.,.93,.72),vec3(.55,.42,.95),n),(1.-aa(a-.17))*.5*step(0.,sin(ray*9.+t*.25)+.25)); c=mix(c,mix(vec3(1.,.80,.25),vec3(1.,.96,.80),n),1.-aa(a-.105)); if(n>.01) c=mix(c,nit,n*(1.-aa(acos(clamp(dot(v,normalize(s+vec3(.05,0.,.035))),-1.,1.))-.088)));
      vec2 q=vec2(atan(v.x,v.y),h)*46.; vec2 i=floor(q); float r=h21(i); vec2 o=fract(q)-.5; float st=(1.-aa(length(o)-.09*r))*step(.86,r)*(.6+.4*sin(t*2.+r*60.)); c+=st*n*step(.02,h);
      gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>

    }` })
}
// 草：一根草三个三角形，风在顶点里算
export function grass(material) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uT = time; s.uniforms.uW = wind; s.uniforms.uH = grass.hero
    s.vertexShader = 'uniform float uT,uW; uniform vec3 uH; attribute float tip; varying float vTip;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition=vec4(transformed,1.); mvPosition=instanceMatrix*mvPosition; vec2 b=instanceMatrix[3].xy; float k=tip*tip*(.35+instanceMatrix[2].z*.4);
      float g=sin(uT*(1.6+uW*5.)+b.x*.55+b.y*.3)+.5*sin(uT*2.7+b.x*1.7-b.y); mvPosition.x+=k*(g*(.16+uW*.16)-uW*.55); mvPosition.y+=k*cos(uT*1.3+b.y)*.08;
      vec2 a=mvPosition.xy-uH.xy; float dd=length(a); mvPosition.xy+=normalize(a+1e-4)*k*1.3*smoothstep(1.3,.2,dd)*step(abs(uH.z),1.5); vTip=tip; mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`)
    s.fragmentShader = 'varying float vTip;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(.80,1.12,vTip);')
  }
  return material
}
grass.hero = { value: new THREE.Vector3(0, 0, 99) }
// 地面花纹：每一段一种，边缘按像素宽度抗锯齿，怎么拉近都利落
export function pattern(material, kind) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = 'varying vec3 vW; float aap(float v){float f=fwidth(v);return smoothstep(-f,f,v);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vW.xy; float m=0.; ${{ dots: 'vec2 q=mod(p+vec2(step(1.5,mod(p.y,3.))*.75,0.),1.5)-.75; m=1.-aap(length(q)-.2);', stripe: 'm=aap(abs(fract((p.x+p.y)*.28)-.5)-.25);', check: 'vec2 q=fract(p*.42)-.5; m=aap(q.x)*(1.-aap(q.y))+(1.-aap(q.x))*aap(q.y);', wave: 'm=aap(abs(fract(p.y*.42+sin(p.x*1.3)*.13)-.5)-.25);', plus: 'vec2 q=mod(p+vec2(step(1.7,mod(p.y,3.4))*.85,0.),1.7)-.85; q=abs(q); m=1.-aap(max(min(q.x,q.y)-.07,max(q.x,q.y)-.26));' }[kind] || ''} diffuseColor.rgb=mix(diffuseColor.rgb,min(vec3(1.),diffuseColor.rgb*1.05+.10),m*.6*step(-.02,vW.z));`)
  }
  material.customProgramCacheKey = () => 'pat' + kind; return material
}
