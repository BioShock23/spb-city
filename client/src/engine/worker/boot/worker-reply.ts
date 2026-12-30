import type { LandmarkReply } from '../../shared/landmarks/landmark-reply.ts';
import type { FailureReply, ReadyReply } from '../../shared/tiles/tile-reply.ts';
import type { buildStreetTile } from '../tiles/build-street-tile.ts';
import type { buildTile } from '../tiles/build-tile.ts';

/** рисунки фасадов и деревьев */
type DrawnAtlases = [facades: Uint8Array<ArrayBuffer>, foliage: Uint8Array<ArrayBuffer>];

/** дальняя плитка, поля kind у неё нет */
export type BuildingTileReply = ReturnType<typeof buildTile>[0];

/** подробная плитка, kind 1 */
export type StreetTileReply = ReturnType<typeof buildStreetTile>[0];

/** всё, что воркер шлёт странице */
export type WorkerReply = DrawnAtlases | ReadyReply | FailureReply | BuildingTileReply | StreetTileReply | LandmarkReply;
