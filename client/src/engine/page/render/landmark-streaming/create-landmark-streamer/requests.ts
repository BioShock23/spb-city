import { boundingCircle, groundDistanceToBox } from './nearness.ts';
import type { LandmarkEntry, LandmarkStreamer, LodDistances } from '../create-landmark-streamer.ts';
import type { Nearness } from './nearness.ts';
import type { FirstLandmarkRequest } from '../../../boot/startup/landmark-worker.ts';

/** решает, какие памятники просить у воркера следующими */
/** Что просят у потока: списки районов, один район, подробные виды памятников или первый показ. Пустая просьба: всё сначала. */
export type LandmarkRequest =
  | { [key: string]: never }
  | { preview: number }
  | { box: number }
  | { far: number; no: number }
  | { src: number; more: number[][]; nearCircle: number[] | null };

/** false: поток занят, просьбу надо повторить */
export type RequestLandmarks = (request: LandmarkRequest, firstRequest?: FirstLandmarkRequest) => boolean | number | undefined;

interface LandmarkRequestParts {
  streamer: LandmarkStreamer;
  entries: LandmarkEntry[];
  nearness: Nearness;
  requestData: RequestLandmarks;
  mayInterrupt: () => boolean;
  farLodDistances: number[];
  lodDistances: LodDistances;
  isBigDevice: boolean;
}

/** Памятник и как срочно он нужен. */
type Candidate = [score: number, entry: LandmarkEntry];

export function createLandmarkRequests({
  streamer,
  entries,
  nearness,
  requestData,
  mayInterrupt,
  farLodDistances,
  lodDistances,
  isBigDevice,
}: LandmarkRequestParts) {
  const { aim, distanceTo, behindPenalty, isRectNear, soonDistance, trackVelocity } = nearness;
  let requestedAt = -1000000000;
  const missingNearby = () => {
    const missing: LandmarkEntry[] = [];
    const requested = streamer.run && new Set(streamer.run);
    for (const entry of entries) {
      if (entry.g[0] === undefined && (!entry.asked || (requested && requested.has(entry) && !entry.z[0])) && soonDistance(entry) < 150) {
        missing.push(entry);
      }
    }
    return missing;
  };
  /** отменяет текущий запрос: что не успело прийти, можно просить снова */
  const cancelRun = () => {
    for (const entry of streamer.run!) {
      if (!entry.z[0] || !entry.z[1]) {
        entry.asked = 0;
      }
    }
    streamer.run = null;
  };
  const expireRequest = () => {
    const now = performance.now();
    trackVelocity(now);
    if (!(aim.point || !streamer.run || streamer.isUrgent || now - requestedAt < 1200 || !missingNearby().length || !mayInterrupt())) {
      requestedAt = now;
      cancelRun();
    }
  };
  const fail = () => {
    streamer.fails++;
    streamer.fly = streamer.run = null;
    if (!streamer.lastF && !streamer.last) {
      streamer.far = null;
    } else if (streamer.last) {
      for (const entryId of streamer.last) {
        entries[entryId].asked = 0;
      }
    } else {
      streamer.far!.push(streamer.lastF!);
    }
  };
  const requestFarBoxes = () => {
    if (
      requestData({
        box: 1,
      })
    ) {
      streamer.far = [];
    }
  };
  const requestFar = (farIndex: number) => {
    if (
      requestData({
        far: streamer.far![farIndex][0],
        no: entries.length,
      })
    ) {
      streamer.fly = streamer.lastF = streamer.far!.splice(farIndex, 1)[0];
      streamer.last = null;
    }
  };
  const findCandidates = (urgent: LandmarkEntry[]) => {
    const reach = isBigDevice ? 1 / 0 : lodDistances()[2] + 550;
    const candidates: Candidate[] = [];
    for (const entry of entries) {
      if (!entry.asked) {
        const distance = distanceTo(entry);
        if (distance < reach) {
          candidates.push([distance + behindPenalty(entry), entry]);
        }
      }
    }
    candidates.sort((a, b) => a[0] - b[0]);
    if (!candidates.length) {
      return candidates;
    }
    if (aim.point) {
      const aimed = candidates.filter((candidate) => groundDistanceToBox(candidate[1].b, aim.point![0], aim.point![1]) < aim.point![2]);
      if (aimed.length) {
        candidates.splice(0, candidates.length, ...aimed);
      }
    } else if (urgent.length) {
      candidates.splice(0, candidates.length, ...urgent.map((entry) => [soonDistance(entry), entry] as Candidate).sort((a, b) => a[0] - b[0]));
    }
    return candidates;
  };
  const takeBatch = (candidates: Candidate[]) => {
    const batch: LandmarkEntry[] = [];
    let vertexCount = 0;
    for (const [, entry] of candidates) {
      if (
        entry.src == candidates[0][1].src &&
        (!vertexCount || vertexCount + entry.vertexCount < (isBigDevice ? (candidates[0][0] < 700 ? 6000000 : 12000000) : 2200000))
      ) {
        batch.push(entry);
        vertexCount += entry.vertexCount;
      }
    }
    return batch;
  };
  const requestBatch = (batch: LandmarkEntry[], isUrgent: boolean) => {
    if (
      requestData({
        src: batch[0].src,
        more: batch.map((entry) => [entry.index, entry.y]),
        nearCircle: batch[0].src ? null : boundingCircle(batch),
      })
    ) {
      for (const entry of batch) {
        entry.asked = 1;
      }
      streamer.last = batch.map((entry) => entry.index);
      streamer.run = batch;
      streamer.isUrgent = isUrgent;
    }
  };
  const more = () => {
    if (streamer.fails > 2) {
      return;
    }
    if (!streamer.far) {
      requestFarBoxes();
      return;
    }
    const urgent = aim.point ? [] : missingNearby().filter((entry) => !entry.asked);
    const farIndex = urgent.length
      ? -1
      : streamer.far.findIndex(([farLevel, boxes]) =>
          boxes.some((box) => isRectNear(box, farLevel > 4 ? 3000 : farLevel > 3 ? 1100 : farLodDistances[0] + 1600)),
        );
    if (farIndex >= 0) {
      requestFar(farIndex);
      return;
    }
    const candidates = findCandidates(urgent);
    if (candidates.length) {
      requestBatch(takeBatch(candidates), urgent.length > 0);
    }
  };
  return { cancelRun, expireRequest, fail, more };
}
