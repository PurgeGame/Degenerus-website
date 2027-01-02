var r=Object.defineProperty;var a=(s,t)=>r(s,"name",{value:t,configurable:!0});import*as u from"/app/vendor/cache-28c06f7d91d0689677f5-three-luckbox.mjs";const x=`#include <common>

uniform mat4 uBoxInv;
uniform vec4 uBoxMouth;                                     // half width, half depth, rim height, lid thickness
uniform vec4 uBoxLid;                                       // hinge y and z, then which way the lid's outside faces
uniform float uBoxNear;
uniform float uBoxCut;                                      // the top of a cut deck covers the tub from the back up to here
vec3 toBox( vec3 v ) { return ( uBoxInv * vec4( ( v - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ), 1. ) ).xyz; }
float boxLight( vec3 lamp, vec3 at ) {
  vec3 L = toBox( lamp ), P = toBox( at );
  if ( uBoxMouth.x < 0. ) { float e = dot( P - L, P - L ); return e / ( e + 4. * uBoxNear ); }                 // the box is gone
  if ( abs( L.x ) > uBoxMouth.x || abs( L.z ) > uBoxMouth.y || L.y < 0. || L.y > uBoxMouth.z ) return 1.;    // some other lamp
  // where the ray leaves the tub. Anything below the rim can only be lit if it is inside
  float t = P.y > uBoxMouth.z ? ( uBoxMouth.z - L.y ) / ( P.y - L.y ) : 1.;
  vec2 m = mix( L.xz, P.xz, t ), q = vec2( abs( m.x ) - uBoxMouth.x, max( m.y - uBoxMouth.y, uBoxCut - m.y ) );
  float soft = .045 + .40 * ( 1. - t );                     // the whole tub glows, so edges blur with distance
  float lit = 1. - smoothstep( .10 - soft, .10 + soft, max( q.x, q.y ) );
  lit *= 1. - smoothstep( 0., .10, dot( P.yz - uBoxLid.xy, uBoxLid.zw ) - uBoxMouth.w );
  float d = dot( P - L, P - L );
  return lit * d / ( d + uBoxNear );                        // a wide glow, not a hot spot, for things that fly past it
}
`,l=/getPointLightInfo\(\s*pointLight\s*,\s*geometryPosition\s*,\s*directLight\s*\);/;export class BoxLight{static{a(this,"BoxLight")}constructor({rim:t,hw:o,front:i,hy:e,hz:h},n){this.hw=o,this.uniforms={uBoxInv:{value:new u.Matrix4},uBoxMouth:{value:new u.Vector4(o,i,t,n)},uBoxLid:{value:new u.Vector4(e,h,1,0)},uBoxCut:{value:-i}}}stand(t){this.uniforms.uBoxMouth.value.x=t?this.hw:-1}setLid(t){const o=this.uniforms.uBoxLid.value;o.z=Math.cos(t),o.w=Math.sin(t)}setCut(t){this.uniforms.uBoxCut.value=Math.max(-this.uniforms.uBoxMouth.value.y,t)}follow(t){this.uniforms.uBoxInv.value.copy(t.matrixWorld).invert()}shade(t,o=0){const i={...this.uniforms,uBoxNear:{value:o}};return t.onBeforeCompile=e=>{Object.assign(e.uniforms,i),e.fragmentShader=e.fragmentShader.replace("#include <common>",()=>x).replace("#include <lights_fragment_begin>",()=>u.ShaderChunk.lights_fragment_begin.replace(l,h=>h+" directLight.color *= boxLight( pointLight.position, geometryPosition );"))},t.customProgramCacheKey=()=>"box-light",t}}
//# sourceMappingURL=box-light.js.map
