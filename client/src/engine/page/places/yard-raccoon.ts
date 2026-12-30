import { framedPictureDataPacked } from './yard-raccoon.data.ts';
import type { Scene } from './scene-engine.ts';

const framedPictureData = framedPictureDataPacked;

const pictureDegree = Math.PI / 180;

/** bad: не загрузилась */
let framedPictureImage: (HTMLImageElement & { bad?: number }) | null = null;

const loadFramedPicture = () => {
  if (!framedPictureImage) {
    framedPictureImage = new Image();
    framedPictureImage.onerror = () => {
      framedPictureImage!.bad = 1;
    };
    framedPictureImage.src = framedPictureData;
  }
  return framedPictureImage.bad || (framedPictureImage.complete && framedPictureImage.naturalWidth > 0);
};

/** места: енот на Типанова и картина на кирпичной стене */
export const yardPlaces: Scene[] = [
  {
    id: 'enot',
    title: 'Енот на Типанова',
    words: 'енот полоскун типанова 22 парадная звери',
    x: 1407.5,
    y: -9717.9,
    yaw: 0,
    see: 90,
    near: 40,
    r: 13,
    size: 4,
    clear: 2.4,
    from: [1407, -9714, 174, -9],
    note: 'В этом доме живёт енот. Моет в миске всё подряд, даже чистое. Подойди вплотную: встанет на задние лапы и посмотрит',
    build(scene) {
      const [bowlX, bowlZ] = scene.at(1407.5, -9718.3);
      scene.mesh(
        {
          x: bowlX,
          y: 0.18,
          z: bowlZ,
          a: -7,
        },
        (painter) => {
          painter.box(0, 0, 0.08, 0.62, 0.012, 0.72, [0.16, 0.035, 0.03, 0.06]);
          for (const side of [-1, 1]) {
            painter.box(0, 0.012, 0.08 + side * 0.3, 0.62, 0.002, 0.05, [0.5, 0.42, 0.3, 0.06]);
          }
          const bowlProfile = [
            [0, 0.085],
            [0.012, 0.105],
            [0.05, 0.125],
            [0.062, 0.128],
            [0.06, 0.118],
            [0.02, 0.098],
          ];
          painter.cylinder(
            0,
            0.012,
            0.255,
            bowlProfile.map(([profileY, profileRadius]) => [profileRadius, profileY]),
            [0.12, 0.24, 0.34, 0.1],
            18,
          );
          painter.cylinder(
            0,
            0.05,
            0.255,
            [
              [0.114, 0],
              [0.0005, 0.001],
            ],
            [0.1, 0.16, 0.18, 0.3],
            18,
          );
        },
      );
      scene.solid(bowlX, bowlZ + 0.05, 0.3);
      return {};
    },
  },
  {
    id: 'dom57',
    hidden: 1,
    title: '',
    x: 6096.56,
    y: 3723.29,
    yaw: 180,
    see: 150,
    r: 0,
    size: 4,
    refl: 1,
    clear: 2.6,
    dist: 9.5,
    build(scene) {
      scene.hold = loadFramedPicture;
      const pictureTexture = scene.paintTexture(512, 384, (ctx, width, height) => {
        if (framedPictureImage && !framedPictureImage.bad) {
          ctx.drawImage(framedPictureImage, 0, 0, width, height);
        }
        framedPictureImage = null;
      });
      const frameY = 2.3;
      const brickTexture = scene.paintTexture(500, 430, (ctx, width: number, height: number) => {
        const brickHeight = 15.000375009375235;
        ctx.fillStyle = '#96877c';
        ctx.fillRect(0, 0, width, height);
        for (let row = 0; row * brickHeight < height; row++) {
          for (let column = -1; column * 50 < width + 50; column++) {
            const noise = Math.abs(Math.sin(column * 127.1 + row * 311.7) * 43758.5) % 1;
            const shade = 0.86 + 0.22 * noise;
            ctx.fillStyle = `rgb(${(133 * shade) | 0},${(97 * shade) | 0},${(82 * shade) | 0})`;
            ctx.fillRect((column + (row & 1) * 0.5) * 50 + 1, row * brickHeight + 1, 48, brickHeight - 2);
          }
        }
      });
      scene.panel(
        {
          x: 0,
          y: 1.36,
          z: 0.075,
          color: [1, 1, 1],
        },
        2.5,
        2.15,
        brickTexture,
      );
      const frameColor = [0.03, 0.028, 0.026, 0.1];
      scene.mesh(
        {
          x: 0,
          y: frameY,
          z: 0.075,
        },
        (painter) => {
          for (const side of [-1, 1]) {
            painter.box(side * 1.02, -0.79, 0.025, 0.05, 1.58, 0.05, frameColor);
            painter.box(0, side * 0.765 - 0.025, 0.025, 2.09, 0.05, 0.05, frameColor);
          }
          painter.box(0, 0.86, 0.14, 1.1, 0.04, 0.05, frameColor);
          for (const side of [-1, 1]) {
            painter.box(side * 0.4, 0.86, 0.07, 0.025, 0.025, 0.14, frameColor);
          }
          painter.box(0, 0.838, 0.15, 1.04, 0.022, 0.04, [1, 0.86, 0.62, 0.7]);
        },
      );
      scene.panel(
        {
          x: 0,
          y: frameY - 0.75,
          z: 0.09,
          color: [0.74, 0.74, 0.74],
        },
        2,
        1.5,
        pictureTexture,
      );
      return {};
    },
  },
];
