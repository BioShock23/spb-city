import { metroFragment, metroVertexHighp } from '../metro-shaders.ts';
import { threeClasses } from '../metro-station.ts';
import type { Mesh, RawShaderMaterial } from 'three';
import type { UniformMap } from '../../render/three-internals.ts';
import type { MetroContext, MetroPlace } from '../metro-ride.ts';
import type { StationMeshBuilder } from '../metro-station/station-mesh-builder.ts';
import type { MetroMesh, MetroStage, PlacementUniforms } from './stage.ts';

/** материал метро: проход и исходный шейдер нужны, чтобы сменить вариант */
interface MetroMaterial extends RawShaderMaterial {
  k_: number;
  f_: string;
}

type VariantArguments = [vertexSource: string, fragmentSource: string, materialPass: number, materialUniforms: UniformMap];

interface MaterialParts {
  context: MetroContext;
  metro: MetroPlace;
  stage: MetroStage;
}

export type MetroMaterials = ReturnType<typeof createMetroMaterials>;

const reflectiveMaterialIds = [1, 2, 3, 14, 15];

const withDefines = (variant: string, pass: number) =>
  variant &&
  `#define ${variant}
${
  pass
    ? `#define P${pass}
`
    : ''
}`;

/** переставляет треугольники: сначала материалы первого прохода, потом остальные */
const splitIndicesByPass = ({ indices, positions }: StationMeshBuilder) => {
  const firstIndices: number[] = [];
  const restIndices: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    (reflectiveMaterialIds.includes(positions[indices[i] * 4 + 3]) ? firstIndices : restIndices).push(
      indices[i],
      indices[i + 1],
      indices[i + 2],
    );
  }
  return { firstIndices, restIndices };
};

const buildGeometry = (builder: StationMeshBuilder, isSplitByPass: unknown) => {
  const geometry = new threeClasses.BufferGeometry();
  for (const [attributeName, numbers, itemSize] of [
    ['aP', builder.positions, 4],
    ['aN', builder.normals, 3],
    ['aK', builder.colors, 4],
    ['aT', builder.uvs, 2],
  ] as [string, number[], number][]) {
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

export const createMaterial = (materialVariant: string, vertexSource: string, fragmentSource: string, materialPass: number, materialUniforms: UniformMap) => {
  const rawMaterial = new threeClasses.RawShaderMaterial({
    glslVersion: threeClasses.GLSL3,
    vertexShader: vertexSource,
    fragmentShader: withDefines(materialVariant, materialPass) + fragmentSource,
    side: threeClasses.DoubleSide,
    uniforms: materialUniforms,
  }) as MetroMaterial;
  rawMaterial.k_ = materialPass;
  rawMaterial.f_ = fragmentSource;
  return rawMaterial;
};

/** материалы и меши метро; на слабых машинах шейдер делится на варианты под землёй и снаружи */
export const createMetroMaterials = ({ context, metro, stage }: MaterialParts) => {
  let shaderVariant = '';
  const variantMaterials = new Set<MetroMaterial>();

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

  const makeVariantMaterial = (...materialArguments: VariantArguments) => {
    const variantMaterial = createMaterial(shaderVariant, ...materialArguments);
    variantMaterials.add(variantMaterial);
    return variantMaterial;
  };

  const addMesh = (builder: StationMeshBuilder, extraUniforms: PlacementUniforms) => {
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
    ) as Mesh as MetroMesh;
    mesh.un = meshUniforms;
    mesh.frustumCulled = false;
    stage.scene.add(mesh);
    return mesh;
  };

  const removeMesh = (mesh: MetroMesh) => {
    stage.scene.remove(mesh);
    mesh.geometry.dispose();
    for (const oldMaterial of [mesh.material].flat() as MetroMaterial[]) {
      variantMaterials.delete(oldMaterial);
      oldMaterial.dispose();
    }
  };

  return { syncShaderVariant, makeVariantMaterial, addMesh, removeMesh };
};
