import { accessoryOptionIds } from '../../accessories.ts';
import { buildPersonMesh } from '../../body.ts';
import { bodyColorSlot } from '../../mesh-builder.ts';
import type { BodyOptions } from '../../body/outfit.ts';
import type { SkinMeshBuilder } from '../../mesh-builder.ts';

/** часть чужой модели: номер вещи и какие вершины взять */
interface OptionalPart {
  b: number;
  keepsVertex: (colorSlot: number, material: number, height: number) => boolean;
}

/** добавляет к общей модели вершины другой одежды, они видны только с её признаком */
const addOptionalPart = (combined: SkinMeshBuilder, options: BodyOptions, part: OptionalPart) => {
  const model = buildPersonMesh(options, 0);
  const baseVertexCount = combined.positions.length / 3;
  const keptVertices: boolean[] = [];
  for (let i = 0; i < model.positions.length / 3; i++) {
    keptVertices.push(part.keepsVertex(model.paint[i * 4], model.paint[i * 4 + 1], model.positions[i * 3 + 1]));
  }
  const remap = new Map<number, number>();
  for (let i = 0; i < model.indices.length; i += 3) {
    if (keptVertices[model.indices[i]] && keptVertices[model.indices[i + 1]] && keptVertices[model.indices[i + 2]]) {
      for (let k = 0; k < 3; k++) {
        const oldIndex = model.indices[i + k];
        let newIndex = remap.get(oldIndex);
        if (newIndex === undefined) {
          combined.optionId = part.b;
          newIndex = combined.addVertex(
            model.positions.slice(oldIndex * 3, oldIndex * 3 + 3),
            model.normals.slice(oldIndex * 3, oldIndex * 3 + 3),
            model.paint[oldIndex * 4],
            model.paint[oldIndex * 4 + 1],
            model.paint[oldIndex * 4 + 2],
            model.b.slice(oldIndex * 3, oldIndex * 3 + 3),
          );
          remap.set(oldIndex, newIndex);
        }
        combined.indices.push(newIndex);
      }
    }
  }
};

/** одна модель на всех: со всеми вещами сразу, лишние прячет шейдер. Вблизи (level 0) ещё и крупные вещи */
export function buildCombinedPerson(level: number) {
  const partOptions: BodyOptions = {
    opts: 1,
    wear: 'zip',
    hat: 'none',
    style: 'short',
    pack: 1,
    bag: 1,
    umbrella: 1,
    phone: 1,
    stick: 1,
    scarf: 1,
    camera: 1,
    phones: 1,
    ...(level
      ? {}
      : {
          box: 1,
          cart: 1,
          pram: 1,
          dog: 1,
        }),
  };
  const combined = buildPersonMesh(partOptions, 0);
  addOptionalPart(
    combined,
    {
      hat: 'beanie',
      wear: 'tee',
    },
    {
      b: accessoryOptionIds.hat,
      keepsVertex: (material: number) => material == bodyColorSlot.hat,
    },
  );
  addOptionalPart(
    combined,
    {
      isFemale: 1,
      long: 1,
      wear: 'tee',
    },
    {
      b: accessoryOptionIds.longh,
      keepsVertex: (material: number) => material == bodyColorSlot.hair,
    },
  );
  addOptionalPart(
    combined,
    {
      wear: 'coat',
      coat: 1,
    },
    {
      b: accessoryOptionIds.coat,
      keepsVertex: (material: number, unusedBone: number, height: number) => material == bodyColorSlot.top && height < 1.06,
    },
  );
  combined.optionId = 0;
  return combined;
}
