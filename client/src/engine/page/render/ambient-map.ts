import {
  DepthTexture,
  GLSL3,
  LinearMipmapLinearFilter,
  OrthographicCamera,
  RawShaderMaterial,
  RedFormat,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  WebGLRenderTarget,
} from 'three';
import type { Camera, WebGLRenderer } from 'three';
import type { ScreenPass } from './exposure.ts';
import type { SharedUniforms } from './shared-uniforms.ts';
import type { UniformMap } from './three-internals.ts';
import type { PassCamera } from './draw-pass.ts';

const topDownQuadVertex =
  'precision highp float;in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}';

/** карта сверху: высоты и освещённость для отражённого света */
/** Рисует город одним проходом: 'm' основной, 'd' глубина для теней, 'r' отражение. */
export type DrawScene = (pass: string, camera: PassCamera, cascadeIndex?: number) => void;

export class TopDownAmbientMap {
  declare renderer: WebGLRenderer;
  declare sharedUniforms: SharedUniforms;
  declare pass: ScreenPass;
  declare draw: DrawScene;
  declare mapSize: number;
  declare worldSize: number;
  declare lastStepFrame: number;
  declare x: number;
  declare y: number;
  declare lastLightKey: number;
  declare heightTarget: WebGLRenderTarget;
  declare rawTarget: WebGLRenderTarget;
  declare blurredTarget: WebGLRenderTarget;
  declare camera: OrthographicCamera;
  declare a: RawShaderMaterial;
  declare b: RawShaderMaterial;

  constructor(renderer: WebGLRenderer, uniforms: SharedUniforms, pass: ScreenPass, drawScene: DrawScene, isLite: boolean) {
    Object.assign(this, {
      renderer,
      sharedUniforms: uniforms,
      pass,
      draw: drawScene,
    });
    const size = (this.mapSize = isLite ? 256 : 512);
    this.worldSize = 2048;
    this.lastStepFrame = -1000000000;
    this.x = 1000000000;
    this.y = 0;
    this.lastLightKey = 0;
    const depthTarget = (this.heightTarget = new WebGLRenderTarget(size, size, {
      depthBuffer: true,
      format: RedFormat,
      type: UnsignedByteType,
    }));
    depthTarget.depthTexture = new DepthTexture(size, size, UnsignedIntType);
    this.rawTarget = new WebGLRenderTarget(size, size, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
    });
    this.blurredTarget = new WebGLRenderTarget(size, size, {
      depthBuffer: false,
    });
    this.camera = new OrthographicCamera(-this.worldSize / 2, this.worldSize / 2, this.worldSize / 2, -this.worldSize / 2, 1, 430);
    this.camera.up.set(0, 0, -1);
    const makeMaterial = (fragment: string, materialUniforms: UniformMap) =>
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: topDownQuadVertex,
        fragmentShader: fragment,
        uniforms: materialUniforms,
        depthTest: false,
        depthWrite: false,
      });
    this.a = makeMaterial(
      `precision highp float;precision highp sampler2DShadow;in vec2 vU;out vec4 O;uniform sampler2D tH;uniform sampler2DShadow uS2;uniform mat4 uM2;uniform vec4 uCtO;
float t(vec2 p,float y){vec3 q=(uM2*vec4(p.x,y,p.y,1)).xyz;return max(abs(q.x-.5),abs(q.y-.5))<.49?texture(uS2,q):-1.;}
void main(){float y=419.-429.*texture(tH,vec2(vU.x,1.-vU.y)).r;y=max(y,0.);vec2 p=uCtO.xy+vU*uCtO.z;float l=t(p,1.5),h=t(p,10.);if(l<0.){if(uCtO.w>.5)discard;l=.5;h=.6;}float o=y<3.5?1.:0.;O=vec4(min(y/64.,1.),o,l*o,h*o);}`,
      {
        tH: {
          value: depthTarget.depthTexture,
        },
        uS2: uniforms.uS2,
        uM2: uniforms.uM2,
        uCtO: uniforms.uCtO,
      },
    );
    this.b = makeMaterial(
      'precision highp float;in vec2 vU;out vec4 O;uniform sampler2D tA;uniform vec2 uD;void main(){float r=0.,g=0.;vec3 b=vec3(.0002);for(int i=0;i<8;i++){float t=float(i)*2.4,s=sqrt((float(i)+.5)/8.);vec2 o=vec2(cos(t),sin(t))*s;r+=textureLod(tA,vU+o*10.*uD,uD.x*2048.*.75).r;g+=textureLod(tA,vU+o*42.*uD,uD.x*2048.*1.25+1.5).r;b+=textureLod(tA,vU+o*16.*uD,uD.x*2048.+1.).gba;}O=vec4(r/8.,g/8.,b.yz/b.x);}',
      {
        tA: {
          value: this.rawTarget.texture,
        },
        uD: {
          value: new Vector2(1 / this.worldSize, 1 / this.worldSize),
        },
      },
    );
    uniforms.uCt.value = this.blurredTarget.texture;
  }
  step(frame: number, x: number, z: number, lightKey: number) {
    const uniforms = this.sharedUniforms;
    const renderer = this.renderer;
    const moved = Math.max(Math.abs(x - this.x), Math.abs(z - this.y));
    const elapsed = frame - this.lastStepFrame;
    if (frame < this.lastStepFrame) {
      this.lastStepFrame = -1000000000;
    }
    const needsRender = moved > 260 || (this.lastLightKey != lightKey && elapsed > 25);
    if (!needsRender && elapsed < 50) {
      return false;
    }
    this.lastStepFrame = frame;
    if (needsRender) {
      const snapStep = (this.worldSize / this.mapSize) * 2;
      this.lastLightKey = lightKey;
      const hasShifted = moved > 1;
      if (hasShifted) {
        this.x = Math.round(x / snapStep) * snapStep;
        this.y = Math.round(z / snapStep) * snapStep;
      }
      const camera = this.camera;
      camera.position.set(this.x, 420, -this.y);
      camera.lookAt(this.x, 0, -this.y);
      camera.updateMatrixWorld();
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      camera.updateProjectionMatrix();
      uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      uniforms.uCtO.value.set(this.x - this.worldSize / 2, -this.y - this.worldSize / 2, this.worldSize, hasShifted ? 0 : 1);
      renderer.setRenderTarget(this.heightTarget);
      renderer.setClearColor(16777215, 1);
      renderer.clear();
      this.draw('d', camera, 2);
    } else {
      uniforms.uCtO.value.w = 1;
    }
    this.pass(this.a, this.rawTarget);
    this.pass(this.b, this.blurredTarget);
    return true;
  }
}
