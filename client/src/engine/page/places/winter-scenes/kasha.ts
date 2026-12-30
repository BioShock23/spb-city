// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  createThoughtSign,
  ellipseRing,
  linearColor,
  mirrorHandPose,
  poseWithHands,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { TWO_PI_WINTER, addWinterProp, headingFromOffset } from './kit.ts';
import { addCapWithHair } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const kashaScene: Scene = {
  id: 'kasha',
  title: 'Каша из снега и соли',
  words: ['соль', 'лужа', 'каша', 'реагент', 'сапоги', 'слякоть'],
  win: 1,
  x: 2161,
  y: -2036,
  yaw: 10,
  aimOffset: -0.8,
  see: 200,
  near: 45,
  r: 26,
  size: 12,
  clear: 6,
  dist: 7,
  pitch: -2,
  note: 'Метро «Лиговский проспект». Глубина по щиколотку, если щиколотка жирафа',
  build(scene) {
    const slush = linearColor('#9c8468', 0.12);
    const slushLight = linearColor('#c4ae90', 0.06);
    const saltWhite = linearColor('#eceae2');
    scene.mesh({}, (painter) => {
      const puddleRing = (y: number, ringScale: number) => {
        const ring = [];
        for (let i = 0; i < 26; i++) {
          const angle = (i / 26) * TWO_PI_WINTER;
          const wobble = (1 + 0.07 * Math.sin(i * 2.3) + 0.05 * Math.sin(i * 5.1)) * ringScale;
          ring.push([Math.cos(angle) * 3.5 * wobble, y, Math.sin(angle) * 1.6 * wobble]);
        }
        return ring;
      };
      painter.loft([puddleRing(0.02, 1.12), puddleRing(0.13, 1.07), puddleRing(0.09, 0.97)], saltWhite);
      painter.loft([puddleRing(0.085, 0.02), puddleRing(0.095, 0.99)], slush);
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.4;
        const spread = 0.25 + (0.7 * ((i * 7) % 16)) / 16;
        painter.cylinder(
          Math.cos(angle) * 3.1 * spread,
          0.1,
          Math.sin(angle) * 1.35 * spread,
          [
            [0.2, 0],
            [0.16, 0.05],
            [0, 0.07],
          ],
          i % 3 ? slushLight : saltWhite,
          6,
        );
      }
      painter.box(-3.7, 0, -1.7, 0.08, 2.2, 0.08, linearColor('#6d7378'));
      painter.box(-2.9, 0, -1.7, 0.08, 2.2, 0.08, linearColor('#6d7378'));
    });
    addSignPanel(
      scene,
      {
        x: -3.3,
        y: 1.25,
        z: -1.64,
      },
      2.1,
      1.05,
      `\u0413\u041B\u0423\u0411\u0418\u041D\u0410
\u043F\u043E \u0449\u0438\u043A\u043E\u043B\u043E\u0442\u043A\u0443`,
      {
        background: '#17408c',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    scene.solid(-3.3, -1.7, 0.6);
    const walkerOutfit = {
      height: 1.95,
      top: '#d23a30',
      coat: 2,
      pants: '#23262e',
      glove: '#17181b',
      solid: false,
      beard: 1,
    };
    const addHeadwear = (painter: PropShape) => addCapWithHair(painter, '#8a5a30');
    const bootedWalker = scene.man({
      ...walkerOutfit,
      shoes: '#17181a',
    });
    const barefootWalker = scene.man({
      ...walkerOutfit,
      pants: '#e9e6dc',
      skin: '#d8a888',
      shoes: '#d8a888',
    });
    for (const walker of [bootedWalker, barefootWalker]) {
      scene.mesh(
        {
          man: walker,
          hold: 'head',
          y: -1.7,
        },
        addHeadwear,
      );
    }
    scene.mesh(
      {
        man: barefootWalker,
        hold: 'hip',
      },
      (painter) =>
        painter.loft(
          [ellipseRing(-0.62, 0, 0, 0.235, 0.2, 12), ellipseRing(-0.2, 0, 0, 0.215, 0.175, 12), ellipseRing(0.05, 0, 0, 0.2, 0.16, 12)],
          saltWhite,
          1,
        ),
    );
    const lostBoots = addWinterProp(scene, (painter) => {
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.14,
          0,
          0,
          [
            [0.1, 0],
            [0.1, 0.42],
            [0.12, 0.44],
            [0.08, 0.44],
          ],
          linearColor('#17181a'),
          8,
          1,
          1.1,
        );
        painter.box(side * 0.14, 0, 0.12, 0.17, 0.13, 0.32, linearColor('#17181a'), 0.8, 0.8);
      }
    });
    const splashes = [0, 1, 2, 3, 4].map((unused) =>
      addWinterProp(scene, (painter) => addSphereShape(painter, 0, 0, 0, 0.1, slushLight, 6)),
    );
    const neighbor = scene.man({
      x: 4.9,
      z: -0.9,
      isFemale: 1,
      height: 1.75,
      top: '#2f7a8a',
      coat: 2,
      hat: 'beanie',
      hatc: '#f2be2c',
      glove: '#c4121a',
      rightHandPose: 1,
    });
    const stick = addWinterProp(scene, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.02, 0],
          [0.02, 1.3],
        ],
        linearColor('#a8763f'),
        5,
      ),
    );
    const shallowBubble = createThoughtSign(scene, 'Тут мелко!', 1.9);
    const bootsBubble = createThoughtSign(
      scene,
      `\u0421\u0430\u043F\u043E\u0433\u0438
\u043D\u0435 \u0432\u0438\u0434\u0435\u043B\u0438?`,
      2,
    );
    const bubbleFade = (t: number, start: number, end: number) => smoothStepPose(t, start, start + 0.3) * (1 - smoothStepPose(t, end, end + 0.3));
    return {
      loop: 1,
      tick(sceneTime: number) {
        const cycle = Math.max(0, sceneTime) % 15;
        const walkerX =
          lerp(-5.4, -2.6, clampUnit(cycle / 2)) +
          (cycle > 2 ? lerp(0, 5.4, clampUnit((cycle - 2) / 7.2)) : 0) +
          (cycle > 9.2 ? lerp(0, 1.3, clampUnit((cycle - 9.2) / 1.6)) : 0);
        const sinking = smoothStepPose(cycle, 2, 3.6);
        const climbing = smoothStepPose(cycle, 7.6, 9.4);
        const depth = -1.38 * sinking * (1 - climbing);
        const hasLostBoots = cycle > 5.6;
        const isDeep = depth < -1;
        const isWalking = cycle < 10.8;
        const stridePose = makeWalkPose(((walkerX + 5.4) / walkCycleLength) * 1.15, 0.85);
        const wadePose = {
          ...stridePose,
          leftArm: [lerp(stridePose.leftArm[0], 140, sinking * (1 - climbing)), 20, 0],
          rightArm: [lerp(stridePose.rightArm[0], 140, sinking * (1 - climbing)), 20, 0],
        };
        const standPose = poseWithHands(
          {
            ...namedPoses.relax,
            head: [34, 0, 0],
          },
          handPoses.shrugHand,
          mirrorHandPose(handPoses.shrugHand),
        );
        (hasLostBoots ? barefootWalker : bootedWalker)
          .at(walkerX, 0.15, isWalking ? headingFromOffset(1, 0) : lerp(-90, -6, smoothStepPose(cycle, 10.8, 11.2)), depth)
          .pose(isWalking ? wadePose : standPose);
        (hasLostBoots ? bootedWalker : barefootWalker).at(0, 0, 0, -40).pose(namedPoses.relax);
        shallowBubble.show(walkerX, 2.35, 0.2, sceneTime < 0 ? 0 : bubbleFade(cycle, 0.3, 2.3));
        bootsBubble.show(walkerX, 2.35, 0.2, bubbleFade(cycle, 11.2, 14.4));
        lostBoots.set(
          cycle > 6.4
            ? {
                x: -0.6,
                y: 0.06 + 0.05 * Math.sin(cycle * 3) - 0.5 * (1 - smoothStepPose(cycle, 6.4, 7)),
                z: 0.5,
                a: 20,
                roll: 16 + 6 * Math.sin(cycle * 2),
              }
            : HIDDEN_PLACE,
        );
        splashes.forEach((splash, i) => {
          const progress = (cycle * 1.3 + i * 0.2) % 1;
          splash.set(
            isDeep
              ? {
                  x: walkerX - 0.35 + i * 0.17,
                  y: 0.1 + 0.1 * progress,
                  z: 0.55 + 0.12 * Math.sin(i * 4),
                  scale: 0.4 + progress,
                }
              : HIDDEN_PLACE,
          );
        });
        neighbor.at(4.9, -0.9, cycle < 11.2 ? headingFromOffset(walkerX - 4.9, 1.05) : 60).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [cycle > 2 && cycle < 9 ? 18 : 0, 0, 0],
            },
            makeHandPose('R', [-0.24, 1.17 + (cycle < 2 ? 0 : 0.05 * Math.sin(cycle * 3)), 0.4], [0, 1, 0]),
            cycle > 10.5 ? mirrorHandPose(handPoses.handOnCheek) : null,
          ),
        );
        setBoneToHand(stick, neighbor, 'R', {
          y: -1.05,
        });
      },
    };
  },
};
