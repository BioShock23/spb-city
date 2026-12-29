import { AdditiveBlending, BufferGeometry, Camera, GLSL3, Points, RawShaderMaterial, Scene, WebGLRenderTarget } from 'three';
import * as THREE from 'three';
import { groundHeightAt } from '../../city/ground-height.js';
import { createLocalDetails } from '../../landmarks/local-details.js';
import { isInsideBuilding, isInsideLandmark } from '../../player/collision.js';
import { findClearSpot, player } from '../../player/placement.js';
import { createMaterial } from '../../render/materials.js';
import { addMesh, dropMesh, scene } from '../../render/mesh-registry.js';
import { createNewYearLights } from '../../render/new-year-lights.js';
import { createNightLights } from '../../render/night-lights/create-night-lights.js';
import { makeUniform, sharedUniforms } from '../../render/shared-uniforms.js';
import { streetLightsState } from '../../render/street-lights.js';
import { colorBufferType, isMobile, renderer } from '../../render/webgl-renderer.js';
import { shaderSources } from '../../shaders/index.js';
import { releaseAfterUpload } from '../../tiles/tile-assembly/kit.js';
import { isWeakAndLow, tileStreamingState } from '../../tiles/tile-streaming.js';
import { hudState } from '../../ui/hud.js';

/** карта света фонарей и витрин на земле */
export function setUpLampMap() {
  streetLightsState.lampMapTarget = new WebGLRenderTarget(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048, {
    depthBuffer: false,
    type: colorBufferType,
  });
  sharedUniforms.uLamp.value = streetLightsState.lampMapTarget.texture;
  streetLightsState.lampMapScene = new Scene();
  streetLightsState.lampMapCamera = new Camera();
  streetLightsState.lampMapPoints = new Points(
    new BufferGeometry(),
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader:
        'precision highp float;in vec3 position;in float w;out float v;flat out vec3 r;void main(){v=position.z;float a=mod(w,8.)-3.14159;r=vec3(cos(a),sin(a),floor(w/8.)*.125);gl_Position=vec4(position.xy,0,1);gl_PointSize=(v<-8.5?92.:v<-.5?30.:v>.5&&v<2.?80.:74.)*' +
        (isMobile ? 1 : 2) +
        '.;}',
      fragmentShader:
        'precision highp float;in float v;flat in vec3 r;out vec4 O;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;float a=.25/(1.+d*d*24.)-.01+1.*exp(-d*d*36.);if(v<-8.5){a=max(1.-d*d,0.);O=vec4(vec3(1.,.72,.43)*.15*r.z*a*a,1);return;}if(v<-.5){float k=floor(-v-.5);a=pow(max(1.-d,0.),k>6.5?1.5:2.3);if(r.z>0.){/* витрина: светлый прямоугольник на тротуаре, края мягче с расстоянием */c*=30.;float n=dot(c,r.xy)+1.6,t=abs(c.x*r.y-c.y*r.x),e=.25+max(n,0.)*.12;a=a*.4+2.4*smoothstep(r.z+e,r.z-e,t)*smoothstep(-1.2,0.,n)*smoothstep(4.6,1.4,n);}O=vec4((k<.5?vec3(1.,.72,.42)*.34:k<1.5?vec3(.1,.9,.3)*.4:k<2.5?vec3(1.,.12,.4)*.3:k<3.5?vec3(.15,.6,1.)*.26:k<4.5?vec3(1.,.4,.08)*.3:k<5.5?vec3(.55,.2,1.)*.3:k<6.5?vec3(.1,.9,.7)*.25:vec3(1.,.7,.4)*.55)*a,1);return;}O=vec4((v>.5&&v<2.?vec3(1.,.83,.6):vec3(1.,.6,.29))*max(a,0.)*.9*(v>2.?v-2.:1.),1);}',
      blending: AdditiveBlending,
      depthTest: false,
      transparent: true,
    }),
  );
  streetLightsState.lampMapScene.add(streetLightsState.lampMapPoints);
}

/** ночные огни */
export function setUpNightLights() {
  streetLightsState.nightLights = createNightLights({
    C: tileStreamingState.city,
    G: sharedUniforms,
    sh: createMaterial,
    scene,
    renderer,
    wet: streetLightsState.isWaterOnMask,
    weak: isMobile && (() => isWeakAndLow()),
  });
}

/** мелкие детали у памятников */
export function setUpLocalDetails() {
  hudState.localDetailsHud = createLocalDetails({
    T: THREE,
    add: addMesh,
    drop: dropMesh,
    S: shaderSources,
    u: makeUniform,
    pl: player,
    ground: groundHeightAt,
    once: releaseAfterUpload,
  });
}

/** новогодние огни */
export function setUpNewYearLights() {
  streetLightsState.newYearLights = createNewYearLights({
    C: tileStreamingState.city,
    G: sharedUniforms,
    sh: createMaterial,
    scene,
    add: addMesh,
    inB: isInsideBuilding,
    inSol: isInsideLandmark,
    free: findClearSpot,
    S: shaderSources,
    u: makeUniform,
    trs: () => tileStreamingState.treeField,
  });
}
