attribute vec3 tint;
attribute vec4 traits;
uniform vec3 uOrigin;
varying vec3 vPos;
varying vec3 vNorm;
varying vec3 vColour;
varying vec2 vSt;
varying vec4 vFx;
#include <fog_pars_vertex>
void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    mat3 m=mat3(instanceMatrix);
    n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
  #endif
  vec4 world=modelMatrix*p;
  vPos=world.xyz-uOrigin;
  vNorm=normalize(mat3(modelMatrix)*n);
  vColour=pow(tint,vec3(2.2));
  vSt=uv;
  vFx=traits*vec4(1.,1./255.,1./255.,1./64.);
  vec4 mvPosition=viewMatrix*world;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}
