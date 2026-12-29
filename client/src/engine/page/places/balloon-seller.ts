// @ts-nocheck
import { smoothStepPose } from '../people/pose-math.ts';
import { loopTime } from './scene-kit.ts';
import { DUMSKAYA_YAW, dumskayaPoint, dumskayaScenes, isPlayerWithin } from './dumskaya.ts';
import { animateBuyers } from './balloon-seller/buyers.ts';
import { createBalloonCast, createSpeeches } from './balloon-seller/cast.ts';
import { animatePassingGirls } from './balloon-seller/passing-girls.ts';
import { animateRaid } from './balloon-seller/raid.ts';
import { animateBunch, animateSellers } from './balloon-seller/sellers.ts';
import { showSpeeches } from './balloon-seller/speeches.ts';

export { createBalloon } from './balloon-seller/balloon-models.ts';

/** сценка продавцов гелиевых шаров на Думской, с облавой */
const addBalloonScene = (sceneId: string, along: number, across: number, hasPoliceRaid: number, title: string, noteText: string, phrases: string[]) =>
  dumskayaScenes.push({
    id: sceneId,
    title,
    words: ['думская', 'шарик', 'шары', 'гелий', 'баллон', 'воздушные шары'],
    ...dumskayaPoint(along, across),
    yaw: DUMSKAYA_YAW,
    cameraView: [0.4, 6.4, 0, -0.6, 2],
    clear: 4.4,
    see: 180,
    near: 34,
    r: 15,
    size: 26,
    len: 34,
    loop: hasPoliceRaid ? 0 : 1,
    hidden: hasPoliceRaid ? 0 : 1,
    note: noteText,
    build(scene) {
      const cast = createBalloonCast(scene, hasPoliceRaid);
      const speeches = createSpeeches(scene, phrases);
      const moment = { hasPoliceRaid, cycleTime: 0, alarm: 0, isRaid: false };
      let sceneTime = 0;
      return {
        reset() {
          sceneTime = 0;
        },
        tick(time: number, dt) {
          if (hasPoliceRaid) {
            sceneTime = loopTime(time, 38);
          } else {
            if (time < 0 && !isPlayerWithin(scene, 90) && sceneTime > 0) {
              return;
            }
            sceneTime += dt || 0;
          }
          const cycleTime = hasPoliceRaid ? Math.max(0, sceneTime) : sceneTime % 22;
          moment.cycleTime = cycleTime;
          moment.alarm = hasPoliceRaid ? smoothStepPose(cycleTime, 22.4, 22.9) : 0;
          moment.isRaid = hasPoliceRaid && cycleTime > 23;
          animateSellers(cast, moment);
          animateBunch(cast.bunchBone, moment);
          animateBuyers(cast, moment);
          animatePassingGirls(cast, moment);
          showSpeeches(scene, speeches, cast, moment);
          if (hasPoliceRaid) {
            animateRaid(cast, moment);
          }
        },
      };
    },
  });

addBalloonScene('sharik', -78, 1.3, 1, 'Шарик будешь?', 'Гелия хватило на всех. Голоса вернутся к утру, ноги чуть позже.', [
  `\u0428\u0430\u0440\u0438\u043A \u0431\u0443\u0434\u0435\u0448\u044C?
\u0413\u0435\u043B\u0438\u0439, \u0447\u0438\u0441\u0442\u044B\u0439!`,
  'Девушки, шарик?',
  `\u041D\u0435\u0442, \u0441\u043F\u0430\u0441\u0438\u0431\u043E.
\u041D\u0430\u043C \u0437\u0430\u0432\u0442\u0440\u0430 \u0436\u0438\u0442\u044C`,
  `\u041F\u0438-\u043F\u0438-\u043F\u0438!
\u042F \u0442\u0435\u043F\u0435\u0440\u044C \u0447\u0430\u0439\u043D\u0438\u043A`,
  `\u0423 \u043C\u0435\u043D\u044F \u0431\u044B\u043B \u0431\u0430\u0441.
\u0411\u044B\u043B \u0436\u0435?`,
  'Атас, бобик!',
  `\u0413\u0440\u0430\u0436\u0434\u0430\u043D\u0435, \u0447\u044C\u0438
\u0448\u0430\u0440\u0438\u043A\u0438 \u0443\u043B\u0435\u0442\u0435\u043B\u0438?`,
  `\u041D\u043E\u0433\u0438 \u0443\u0448\u043B\u0438
\u0431\u0435\u0437 \u043C\u0435\u043D\u044F`,
]);

addBalloonScene('sharik2', 76, 1.3, 0, 'Шарики у стены', 'Шарик предлагают каждому. Соглашаются почему-то одни парни.', [
  `\u0411\u0435\u0440\u0438 \u0448\u0430\u0440\u0438\u043A,
\u043F\u0435\u0440\u0432\u044B\u0439 \u0432 \u0434\u043E\u043B\u0433`,
  'Девчонки, шарик?',
  `\u041C\u044B \u0434\u044B\u0448\u0438\u043C
\u0432\u043E\u0437\u0434\u0443\u0445\u043E\u043C`,
  'Я комарик',
  `\u041C\u0430\u043C\u0430 \u043D\u0435 \u0443\u0437\u043D\u0430\u0435\u0442
\u043F\u043E \u0433\u043E\u043B\u043E\u0441\u0443`,
]);
