import { GLSL3, HalfFloatType, NearestFilter, RawShaderMaterial, Vector4, WebGLRenderTarget } from 'three';
import type { Material, Texture } from 'three';

const exposureVertex =
  'precision highp float;in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}';

/** плавная подстройка экспозиции по яркости кадра */
/** Рисует прямоугольник во весь экран данным материалом в данную цель. */
export type ScreenPass = (material: Material, target: WebGLRenderTarget | null) => void;

export class ExposureAdapter {
  /** рисует материалом во весь экран */
  declare pass: ScreenPass;
  declare r: WebGLRenderTarget[];
  declare targetIndex: number;
  declare material: RawShaderMaterial;

  constructor(pass: ScreenPass) {
    this.pass = pass;
    const targetOptions = {
      type: HalfFloatType,
      depthBuffer: false,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
    };
    this.r = [0, 1].map(() => new WebGLRenderTarget(1, 1, targetOptions));
    this.targetIndex = 0;
    this.material = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: exposureVertex,
      fragmentShader:
        'precision highp float;out vec4 O;uniform sampler2D tC,tP;uniform vec4 uK;void main(){float s=0.,w=0.;for(int y=0;y<6;y++)for(int x=0;x<6;x++){vec2 u=(vec2(x,y)+.5)/6.;vec3 c=min(texture(tC,u).rgb,vec3(12.));if(!(c.r+c.g+c.b<99.))continue;float k=u.y>.72?.45:1.;k*=1.-.4*abs(u.x*2.-1.);s+=log2(dot(c,vec3(.25,.6,.15))*uK.x+.004)*k;w+=k;}float e=clamp(pow(uK.y/exp2(s/w),.45),.62,2.3),p=texture(tP,vec2(.5)).r;O=vec4(p>.05&&p<9.?mix(p,e,uK.z):e,0,0,1);}',
      uniforms: {
        tC: {
          value: null,
        },
        tP: {
          value: null,
        },
        uK: {
          value: new Vector4(),
        },
      },
      depthTest: false,
      depthWrite: false,
    });
  }
  get texture() {
    return this.r[this.targetIndex].texture;
  }
  step(sceneTexture: Texture, keyA: number, keyB: number, dt: number, isInstant: boolean) {
    const uniforms = this.material.uniforms;
    uniforms.tC.value = sceneTexture;
    uniforms.tP.value = this.texture;
    uniforms.uK.value.set(keyA, keyB, isInstant ? 1 : 1 - Math.exp(-dt * 1.6), 0);
    this.targetIndex ^= 1;
    this.pass(this.material, this.r[this.targetIndex]);
  }
}
