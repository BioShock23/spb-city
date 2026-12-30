import { BufferGeometry } from 'three';

/** Число экземпляров three держит на геометрии; мы прячем его в своё поле и чистим вместе с ней. */
type PatchedGeometry = BufferGeometry & { mxI_?: number };

{
  const geometryProto = BufferGeometry.prototype as PatchedGeometry;
  const originalDispose = geometryProto.dispose;
  Object.defineProperty(geometryProto, '_maxInstanceCount', {
    get(this: PatchedGeometry) {
      return this.mxI_;
    },
    set(this: PatchedGeometry, count: number) {
      this.mxI_ = count;
    },
    configurable: true,
  });
  geometryProto.dispose = function (this: PatchedGeometry) {
    originalDispose.call(this);
    if (this.mxI_ !== undefined) {
      this.mxI_ = undefined;
    }
  };
}
