// @ts-nocheck
import { BufferGeometry } from 'three';

{
  const geometryProto = BufferGeometry.prototype;
  const originalDispose = geometryProto.dispose;
  Object.defineProperty(geometryProto, '_maxInstanceCount', {
    get() {
      return this.mxI_;
    },
    set(count) {
      this.mxI_ = count;
    },
    configurable: true,
  });
  geometryProto.dispose = function () {
    originalDispose.call(this);
    if (this.mxI_ !== undefined) {
      this.mxI_ = undefined;
    }
  };
}
