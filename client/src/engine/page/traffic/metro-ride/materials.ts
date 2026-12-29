// @ts-nocheck
import { metroFragment, metroVertexHighp } from '../metro-shaders.ts';
import { threeClasses } from '../metro-station.ts';

const reflectiveMaterialIds = [1, 2, 3, 14, 15];

const withDefines = (variant: string, pass) =>
  variant &&
  `#define ${variant}
${
  pass
    ? `#define P${pass}
`
    : ''
}`;

/** переставляет треугольники: сначала материалы первого прохода, потом остальные */
const splitIndicesByPass = ({ indices, positions }) => {
  const firstIndices = [];
  const restIndices = [];
  for (let i = 0; i < indices.length; i += 3) {
    (reflectiveMaterialIds.includes(positions[indices[i] * 4 + 3]) ? firstIndices : restIndices).push(
      indices[i],
      indices[i + 1],
      indices[i + 2],
    );
  }
  return { firstIndices, restIndices };
};

const buildGeometry = (builder, isSplitByPass) => {
  const geometry = new threeClasses.BufferGeometry();
  for (const [attributeName, numbers, itemSize] of [
    ['aP', builder.positions, 4],
    ['aN', builder.normals, 3],
    ['aK', builder.colors, 4],
    ['aT', builder.uvs, 2],
  ]) {
    geometry.setAttribute(attributeName, new threeClasses.BufferAttribute(new Float32Array(numbers), itemSize));
  }
  geometry.setIndex(builder.indices);
  if (isSplitByPass) {
    const { firstIndices, restIndices } = splitIndicesByPass(builder);
    geometry.setIndex(firstIndices.concat(restIndices));
    geometry.addGroup(0, firstIndices.length, 0);
    geometry.addGroup(firstIndices.length, restIndices.length, 1);
  }
  return geometry;
};

export const createMaterial = (materialVariant: string, vertexSource, fragmentSource, materialPass, materialUniforms) => {
  const rawMaterial = new threeClasses.RawShaderMaterial({
    glslVersion: threeClasses.GLSL3,
    vertexShader: vertexSource,
    fragmentShader: withDefines(materialVariant, materialPass) + fragmentSource,
    side: threeClasses.DoubleSide,
    uniforms: materialUniforms,
  });
  rawMaterial.k_ = materialPass;
  rawMaterial.f_ = fragmentSource;
  return rawMaterial;
};

/** материалы и меши метро; на слабых машинах шейдер делится на варианты под землёй и снаружи */
export const createMetroMaterials = ({ context, metro, stage }) => {
  let shaderVariant = '';
  const variantMaterials = new Set();

  const syncShaderVariant = () => {
    const wantedVariant = context.slow ? (metro.out ? 'OG' : 'UG') : '';
    if (wantedVariant != shaderVariant) {
      shaderVariant = wantedVariant;
      for (const material of variantMaterials) {
        material.fragmentShader = withDefines(wantedVariant, material.k_) + material.f_;
        material.needsUpdate = true;
      }
    }
  };

  const makeVariantMaterial = (...materialArguments) => {
    const variantMaterial = createMaterial(shaderVariant, ...materialArguments);
    variantMaterials.add(variantMaterial);
    return variantMaterial;
  };

  const addMesh = (builder, extraUniforms) => {
    const geometry = buildGeometry(builder, context.slow);
    const meshUniforms = {
      ...stage.uniforms,
      ...extraUniforms,
    };
    const mesh = new threeClasses.Mesh(
      geometry,
      context.slow
        ? [
            makeVariantMaterial(metroVertexHighp, metroFragment, 1, meshUniforms),
            makeVariantMaterial(metroVertexHighp, metroFragment, 2, meshUniforms),
          ]
        : makeVariantMaterial(metroVertexHighp, metroFragment, 0, meshUniforms),
    );
    mesh.un = meshUniforms;
    mesh.frustumCulled = false;
    stage.scene.add(mesh);
    return mesh;
  };

  const removeMesh = (mesh) => {
    stage.scene.remove(mesh);
    mesh.geometry.dispose();
    for (const oldMaterial of [mesh.material].flat()) {
      variantMaterials.delete(oldMaterial);
      oldMaterial.dispose();
    }
  };

  return { syncShaderVariant, makeVariantMaterial, addMesh, removeMesh };
};
