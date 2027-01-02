var k=Object.defineProperty;var h=(r,n)=>k(r,"name",{value:n,configurable:!0});import*as f from"/app/vendor/cache-28c06f7d91d0689677f5-three-luckbox.mjs";import{quality as O}from"./quality.js";const P=h(r=>Math.min(1,Math.max(0,r)),"c01"),w=h((r,n,e)=>{const a=P((e-r)/(n-r));return a*a*(3-2*a)},"smooth"),_=h((r,n)=>{if(!r?.length)return 0;if(n<=r[0][0])return r[0][1];for(let e=1;e<r.length;e++)if(n<=r[e][0]){const[a,i]=r[e-1],[t,l]=r[e];return i+(l-i)*(t>a?(n-a)/(t-a):1)}return r.at(-1)[1]},"line");export const SPILL=3;const V=`
varying vec2 vLane;
uniform vec3 uCol, uSpill, uLampA, uLampB;
uniform vec3 uSpin;
uniform float uWin;
uniform sampler2D uReel;
uniform float uLT, uFill, uDim, uPow, uHead, uPhase, uFlash, uFree, uOnly, uStep;
float reach(float at) { return smoothstep(at - .03, at + .05, uFill); }
`,U=`
vec3 room(vec3 v) { return vec3(.05) + vec3(1., .98, .95) * (.62 * smoothstep(.15, .95, v.y * .75 + v.z * .55) + .42 * pow(max(0., sin(v.x * 7. + v.y * 3.)), 6.) * smoothstep(-.2, .6, v.y)); }
vec3 cutStone(vec3 normal) {
  vec2 cell = vLane * 4.; float kind = floor(cell.x), grp = floor(cell.y); vec2 q = (fract(cell) * 2. - 1.) / .98;
  vec3 P = -vViewPosition, dx = dFdx(P), dy = dFdy(P), N = normalize(normal), V = normalize(vViewPosition);
  vec2 ux = dFdx(cell) * 2., uy = dFdy(cell) * 2.; float det = ux.x * uy.y - ux.y * uy.x; det = abs(det) < 1e-9 ? 1e-9 : det;
  vec3 T = (dx * uy.y - dy * ux.y) / det, B = (dy * ux.x - dx * uy.x) / det;
  float ar = clamp(length(T) / max(length(B), 1e-6), 1., 4.);
  vec3 e1 = normalize(T - N * dot(N, T)), e2 = normalize(B - N * dot(N, B) - e1 * dot(e1, B));
  bool white = kind < .5 || kind > 2.5, round_ = kind < .5 || (kind > 1.5 && kind < 2.5);
  float ior = white ? 2.1 : 1.6, crit = sqrt(1. - 1. / (ior * ior));
  vec3 r = refract(-V, N, 1. / ior), d = vec3(dot(r, e1), dot(r, e2), dot(r, N)), p = vec3(q.x * ar, q.y, 0.);
  if (round_) ar = 1.;
  float lit = mix(uDim, 1., smoothstep(grp, grp + .9, uFill)), thr = 1., len = 0., got = 0., inner = 0.;
  for (int b = 0; b < BOUNCES; b++) {
    float t = 1e3; vec3 n = vec3(0., 0., 1.); bool up = false;
    if (d.z > 1e-4) { t = max(0., -p.z / d.z); up = true; }
    for (int i = 0; i < 16; i++) {
      vec3 m; float o;
      if (round_) { float a = float(i) * .7854 + (i > 7 ? .3927 : 0.); m = i > 7 ? vec3(cos(a) * .87, sin(a) * .87, -.493) : vec3(cos(a) * .66, sin(a) * .66, -.751); o = i > 7 ? .87 : .640; }
      else if (i > 11) { m = vec3(i > 13 ? -.60 : .60, (i & 1) == 0 ? .60 : -.60, -.53); o = .60 * (ar + .52); }
      else { int tier = i / 4, s = i & 3; vec2 sc = tier == 0 ? vec2(.883, .469) : tier == 1 ? vec2(.766, .643) : vec2(.616, .788); float w = tier == 0 ? .883 : tier == 1 ? .735 : .640;
        m = s < 2 ? vec3(0., s == 0 ? sc.x : -sc.x, -sc.y) : vec3(s == 2 ? sc.x : -sc.x, 0., -sc.y); o = s < 2 ? w : w + sc.x * (ar - 1.); }
      float v = dot(m, d); if (v < 1e-4) continue;
      float s = max(0., (o - dot(m, p)) / v); if (s < t) { t = s; n = m; up = false; }
    }
    p += d * t; len += t;
    if (up) {
      vec3 e = refract(d, vec3(0., 0., -1.), ior);
      if (dot(e, e) > .1) { vec3 v = e1 * e.x + e2 * e.y + N * e.z; got += thr * dot(room(v), vec3(.333)); thr = 0.; break; }
      d.z = -d.z; p.z = -1e-3; continue;
    }
    float c = dot(n, d); inner += thr * exp(-len * .22) * smoothstep(crit, 1., c) * .9;
    if (c > crit) thr *= .30;
    d = reflect(d, n); p += d * 1e-3;
  }
  got += thr * .06;
  vec3 tint = white ? mix(vec3(1.), uCol, .30) : uCol, deep = (white ? vec3(1.) : tint) * exp(-len * (white ? .10 : .22) * (1. - min(tint, vec3(1.))));
  float glow = uPow / (1. + .30 * uPow) * lit;
  vec3 body = deep * (white ? 1. : 1.6) * (got * (white ? .95 : .80) + (inner + .05) * glow * (white ? .75 : 1.25));
  float f = .05 + .95 * pow(1. - max(0., dot(N, V)), 5.);
  return body + room(reflect(-V, N)) * f * (white ? .7 : .5) + tint * pow(max(0., got - .45), 2.) * glow * (white ? 1.6 : .9);
}
`,A={LB_Cut:"{ vec3 s = cutStone(normal); totalEmissiveRadiance = uOnly > .5 ? max(vec3(0.), s - .42) * .55 : s; }",LB_Pip:`{
    float n = floor(vLane.x * 8. + .02), on = uStep < -.5 ? .42 * mix(uDim, 1., smoothstep(0., .9, uFill)) : step(n, uStep + .5), fresh = abs(n - uStep) < .5 ? uFlash : 0.;
    float lens = .55 + .55 * pow(max(0., dot(normalize(vViewPosition), normal)), 1.3);
    float cut = vLane.y < .2 ? 1. : .02 + 1.25 * pow(max(0., (vLane.y * 4. - 1.) / 2.5), 1.8);      // lamps cut as a mark: each facet has its own share of the light
    if (vLane.y > .2) diffuseColor.rgb *= .06 + .50 * cut;   // and dark glass when it is off
    totalEmissiveRadiance = mix(uCol, vec3(1.), .10) * lens * cut * (on * uPow * (.95 + .9 * fresh) + .035); }`,LB_Lane:`{
    float at = floor(vLane.y * 4.) + vLane.x, lit = reach(at);
    totalEmissiveRadiance = uCol * (uPow * mix(uDim, 1., lit) + lit * uHead * exp(-max(0., uFill - at) * 7.)); }`,LB_Bulb:`{
    float g = floor(vLane.y * 4.), lit = smoothstep(g, g + .9, uFill), c = mod(floor(vLane.x * 256. + .5) - uPhase, 3.);
    float on = mix(smoothstep(1.5, .9, c) + smoothstep(2.5, 3., c), 1., uFlash);
    float lens = .45 + .75 * pow(max(0., dot(normalize(vViewPosition), normal)), 1.4);
    totalEmissiveRadiance = uCol * lens * mix(uDim, 1., max(lit, .55)) * uPow * mix(.10, 1.25, on); }`,LB_Jewel:`{
    float g = floor(vLane.y * 4.), lit = smoothstep(g, g + .9, uFill), b = vLane.x, f = dot(normalize(vViewPosition), normal);
    float glint = pow(.5 + .5 * sin(6.2832 * (b * 7.3 + f * 2.6 + uLT * .06)), 5.);
    vec3 deep = pow(uCol, vec3(1.7));                       // colour gathers in a thick stone
    float p = uPow / (1. + .28 * uPow);
    totalEmissiveRadiance = mix(deep, uCol, b * .45) * (p * mix(uDim, 1., lit) * b * (.42 + 1.05 * glint) + .02) + vec3(1., .97, .9) * pow(glint, 3.) * b * b * .20 * p; }`,LB_Sym:`{
    float run = vReel < -.5 ? uSpin.x : vReel < .5 ? uSpin.y : uSpin.z;
    vec3 c = vec3(0.);                                       // the badges on the belt, smeared while it runs
    for (int i = -8; i < 9; i++) c += texture2D(uReel, vec2(vLane.x, vLane.y + .1 + float(i) * .0040 * run)).rgb / 17.;
    float edge = pow(max(0., dot(normalize(vViewPosition), normal)), .6);
    totalEmissiveRadiance = c * edge * mix(1., .8, run) * (1. + uWin * (.12 + .75 * uFlash));
    if (uOnly > .5) totalEmissiveRadiance *= .05 + .55 * uWin * uFlash; }`,LB_Lamp:"{ totalEmissiveRadiance = (vLane.x < uFree ? uLampB : uLampA) * (1.1 + .5 * uFlash); }"},z={idle:[[0,2.4]],charge:[[0,2.4],[1.06,7],[1.6,5],[2.7,17]],burst:[[0,24],[1.15,12]],open_idle:[[0,6]]};function g(r,n,e){if(r==="open")return n<=e?g("charge",n):g("charge",e)+g("burst",n-e);const a=z[r]??z.idle;let i=0;for(let t=0;t<a.length;t++){const[l,o]=a[t],[c,v]=a[t+1]??[1/0,a[t][1]];if(n<=l)break;const m=Math.min(n,c),s=c===1/0?o:o+(v-o)*((m-l)/(c-l));i+=(m-l)*(o+s)/2}return i}h(g,"run");const q=[3,4,5],H=[1,0,2],E=Math.PI*2/5;let I;export const loadBelt=h(()=>I??=new f.TextureLoader().loadAsync(new URL("./media/v1/prizes/reels-2.webp",import.meta.url).href).then(r=>(r.colorSpace=f.SRGBColorSpace,r.wrapT=f.RepeatWrapping,r.anisotropy=8,r)),"loadBelt");function W(r,n,e,a){const i=e.beats?.[r],t=H[r]*E;if(i===void 0||e.tease||n<0)return{a:t,spin:0};const l=e.events?.dial??.14,o=q[r]*Math.PI*2+n*E;if(i>=0&&a<i){const v=P((a-l)/(i-l)),m=.16;return{a:t+(o-t)*(v<m?v*v/(2*m):v-m/2)/(1-m/2),spin:w(0,.12,v)}}const c=i<0?9:a-i;return{a:o+.11*Math.exp(-c*15)*Math.sin(c*42),spin:0}}h(W,"reel");export class Lights{static{h(this,"Lights")}constructor(n,e,a){this.info=n,this.reels=n.lights.reels?[1,2,3].map(l=>a.getObjectByName("Reel_"+l)).filter(Boolean):null,this.order=Object.keys(n.luck).sort((l,o)=>n.luck[l].x-n.luck[o].x);const i=n.lights;this.own=new f.Color(i.Lane??i.Bulb??i.Pip??i.Cut??i.Jewel??"#ffdf9e"),i.Bulb&&this.own.set(i.Bulb),this.chase=!!i.chase,this.pips=!!i.Pip,this.calm=i.calm??1,this.color=new f.Color;const t=h(l=>({value:l}),"v");this.u={uCol:t(new f.Color),uSpill:t(new f.Vector3),uLampA:t(new f.Color("#ff2414")),uLampB:t(new f.Color("#2bff6e")),uSpin:t(new f.Vector3),uWin:t(0),uReel:t(null),uLT:t(0),uFill:t(-.05),uDim:t(1),uPow:t(1),uHead:t(0),uPhase:t(0),uFlash:t(0),uFree:t(0),uOnly:t(0),uStep:t(-1)};for(const[l,o]of Object.entries(e))this.#e(l,o)}#e(n,e){const a=A[n],i=!a&&n!=="LB_Price"&&e.emissiveMap&&!e.emissiveMap.userData.own,t=e.onBeforeCompile;a&&(e.aoMap=e.roughnessMap=e.metalnessMap=null,e.metalness=0,e.roughness=.35);const l=(a?n:i?"spill":"dark")+" "+(e.customProgramCacheKey?.()??"");e.onBeforeCompile=(o,c)=>{t?.call(e,o,c),Object.assign(o.uniforms,this.u),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
varying vec2 vLane;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vLane = vec2(uv.x, 1. - uv.y);`),n==="LB_Sym"&&(o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
varying float vReel;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vReel = (modelMatrix * vec4(0., 0., 0., 1.)).x * 2.;`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
varying float vReel;`)),o.fragmentShader=o.fragmentShader.replace("#include <common>",()=>`#include <common>
`+V).replace("void main() {",()=>(n==="LB_Cut"?U.replace("BOUNCES",O.lite?"3":"5"):"")+"void main() {").replace("#include <emissivemap_fragment>",()=>a??(i?"totalEmissiveRadiance = dot(texture2D(emissiveMap, vEmissiveMapUv).rgb, uSpill) * uCol * diffuseColor.rgb;":"#include <emissivemap_fragment>")).replace("#include <opaque_fragment>",()=>"if (uOnly > .5) outgoingLight = "+(a?"totalEmissiveRadiance":"vec3(0.)")+`;
#include <opaque_fragment>`)},e.customProgramCacheKey=()=>l,e.needsUpdate=!0}#t(n,e,a){const i=this.order.indexOf(a),t=n.beats;if(i<0||!t||n.tease)return{i:-1,from:-1,since:9,up:!1,n:0};const l=t[0]-.13,o=t.filter(s=>s<=e).length;if(this.reels)return{i:o>2?i:-1,from:o>3?i:-1,since:o&&t[o-1]>=0?e-t[o-1]:9,up:o===3,n:o};if(e<l)return{i:-1,from:-1,since:9,up:!1,n:0};const c=Math.min(o,i),v=o===0?-1:Math.min(o-1,i),m=o===0?l:t[o-1];return{i:c,from:v,since:m<0?9:e-m,up:c>v&&o>0,n:o}}update({name:n,clip:e,lt:a,t:i,burst:t,surge:l=0,roll:o,steps:c,scale:v=1}){const m=this.info.luck,s=this.u,C=h(p=>p<0?this.own:new f.Color(m[this.order[p]].color),"col"),u=this.#t(e,a,o?.tier),B=w(0,u.n?.028:.16,u.since);this.color.copy(C(u.from)).lerp(C(u.i),B);const x=e.fill?_(e.fill,a):0,y=w(0,.1,x),b=u.n&&u.since<3?Math.exp(-u.since*6.5)*(u.up?1:this.reels&&u.n<3?.5:.32):0;if(this.reels){const p=o?this.order.length-1-this.order.indexOf(o.tier):-1;this.reels.forEach((T,F)=>{const R=W(F,p,e,a);T.rotation.x=R.a,s.uSpin.value.setComponent(F,R.spin)}),s.uWin.value=u.i>=0?.35+.65*(u.i/4):0}this.pulse=b,this.step=u,this.light=u.i<0?1:m[this.order[u.i]].light;const M=.5+.5*Math.sin(i*1.7);let d;if(t>=0){const p=Math.min(1.5,.42+.55*(o?.light??1));d=p*(1.05+.12*M)+(.5+1.1*p)*Math.exp(-t*3.2)+1.9*l,this.pips&&(d=Math.max(.8,d))}else u.i>=0&&u.since<9?d=(u.n?.62+.2*u.i:1.15-.62*B)+1.5*b:d=f.MathUtils.lerp(.82+.2*M,1.15,y);s.uPow.value=d*v,s.uStep.value=u.i,s.uDim.value=1-.86*y,s.uFill.value=x>0?x:-.05,s.uHead.value=2.6*y*(1-w(2.9,3.05,x)),s.uPhase.value=c%3,s.uFlash.value=Math.max(b,t>=0?Math.exp(-t*(l?6:2.4)):0,Math.min(1,1.3*l)),s.uFree.value=e.free?_(e.free,a):0,s.uLT.value=i,s.uCol.value.copy(this.color);const N=this.chase?.42+.58*s.uFlash.value:1,L=SPILL*.36*N*s.uPow.value,S=h(p=>s.uDim.value+(1-s.uDim.value)*P(x-p),"lit"),D=this.pips&&u.i>=0?(u.i+1)/5:1;s.uSpill.value.set(L*S(0),L*S(1),L*S(2)).multiplyScalar(D)}static steps(n,e,a,i,t){const l=n.open?.events?.burst??n.charge.duration;let o=0;for(let c=0;c<a;c++)o+=g(e[c],t(e[c]),l);return o+g(e[a],i,l)}}
//# sourceMappingURL=lights.js.map
