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

const topDownQuadVertex =
  'precision highp float;in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}';

/** карта сверху: высоты и освещённость для отражённого света */
export class TopDownAmbientMap {
  constructor(renderer, uniforms, pass, drawScene, isLite) {
    Object.assign(this, {
      R: renderer,
      G: uniforms,
      pass,
      draw: drawScene,
    });
    const size = (this.n = isLite ? 256 : 512);
    this.S = 2048;
    this.f = -1000000000;
    this.x = 1000000000;
    this.y = 0;
    this.k = 0;
    const depthTarget = (this.H = new WebGLRenderTarget(size, size, {
      depthBuffer: true,
      format: RedFormat,
      type: UnsignedByteType,
    }));
    depthTarget.depthTexture = new DepthTexture(size, size, UnsignedIntType);
    this.A = new WebGLRenderTarget(size, size, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
    });
    this.B = new WebGLRenderTarget(size, size, {
      depthBuffer: false,
    });
    this.cam = new OrthographicCamera(-this.S / 2, this.S / 2, this.S / 2, -this.S / 2, 1, 430);
    this.cam.up.set(0, 0, -1);
    const makeMaterial = (fragment, materialUniforms) =>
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
          value: this.A.texture,
        },
        uD: {
          value: new Vector2(1 / this.S, 1 / this.S),
        },
      },
    );
    uniforms.uCt.value = this.B.texture;
  }
  step(frame, x, z, lightKey) {
    const uniforms = this.G;
    const renderer = this.R;
    const moved = Math.max(Math.abs(x - this.x), Math.abs(z - this.y));
    const elapsed = frame - this.f;
    if (frame < this.f) {
      this.f = -1000000000;
    }
    const needsRender = moved > 260 || (this.k != lightKey && elapsed > 25);
    if (!needsRender && elapsed < 50) {
      return false;
    }
    this.f = frame;
    if (needsRender) {
      const snapStep = (this.S / this.n) * 2;
      this.k = lightKey;
      const hasShifted = moved > 1;
      if (hasShifted) {
        this.x = Math.round(x / snapStep) * snapStep;
        this.y = Math.round(z / snapStep) * snapStep;
      }
      const camera = this.cam;
      camera.position.set(this.x, 420, -this.y);
      camera.lookAt(this.x, 0, -this.y);
      camera.updateMatrixWorld();
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      camera.updateProjectionMatrix();
      uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      uniforms.uCtO.value.set(this.x - this.S / 2, -this.y - this.S / 2, this.S, hasShifted ? 0 : 1);
      renderer.setRenderTarget(this.H);
      renderer.setClearColor(16777215, 1);
      renderer.clear();
      this.draw('d', camera, 2);
    } else {
      uniforms.uCtO.value.w = 1;
    }
    this.pass(this.a, this.A);
    this.pass(this.b, this.B);
    return true;
  }
}
