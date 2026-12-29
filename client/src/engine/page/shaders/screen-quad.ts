import { skyFragment } from './sky.ts';

export const skyVertex =
  'in vec3 position;out vec3 vD;uniform mat4 uIVP;void main(){vec4 a=uIVP*vec4(position.xy,1,1),b=uIVP*vec4(position.xy,-1,1);vD=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(position.xy,1,1);gl_Position.z=.9999999;}';

export const skyFragmentExport = skyFragment;
