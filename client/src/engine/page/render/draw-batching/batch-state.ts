// @ts-nocheck
/** состояние меша для рисования; все поля заведены сразу, чтобы у объектов была одна форма */
export class BatchState {
  constructor(fields) {
    this.on = true;
    this.up =
      this.mainMaterial =
      this.depthMaterial =
      this.liteMaterial =
      this.uO =
      this.sortRank =
      this.refl =
      this.near =
      this.z =
      this.lastShadowCascade =
      this.sky =
      this.isHidden =
      this.cut =
      this.reflectionDistance =
      this.bounds =
      this.drawEnd =
      this.isMaterialSwapped =
      this.alternateMaterial =
      this.blockStarts =
      this.center =
      this.blockDetails =
      this.groupPool =
      this.top =
      this.hasInstanceData =
      this.isInstanced =
      this.dead =
      this.lod =
      this.visibleDistance =
      this.snow =
      this.originUniform =
      this.live =
      this.prepassMesh =
      this.occlusionProbe =
      this.distantStart =
      this.compactRange =
      this.isMergedBatch =
      this.farMaterial =
      this.isGround =
      this.weakMaterial =
      this.needsFullShader =
      this.reflectionMaterial =
        undefined;
    this.lastVertexArray = this.previousVertexArray = null;
    this.lastProgramId = this.previousProgramId = -1;
    this.batchStart = this.batchEnd = 0;
    Object.assign(this, fields);
  }
}
