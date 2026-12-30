import { SUMMER_GARDEN_FOUNTAINS, SUMMER_GARDEN_TRELLIS_DATA, decodeDeltaPaths } from '../../shared/places/summer-garden.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { hash01 } from '../../shared/city/grid.ts';
import { addRoofFigure, addStatue } from '../../shared/landmarks/statues.ts';
import { addSeatedStatue } from './facade-kit.ts';
import { addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { AddBox } from '../geometry/facades.ts';
import type { AddInstance } from '../tiles/build-street-tile.ts';
import type { StatueOptions } from '../../shared/landmarks/statues/kit.ts';
import type { TileMeshBuilder } from '../tiles/tile-geometry.ts';

const SUMMER_GARDEN_OUTLINE_DATA = [9320, 8720, 11140, 9550, 11780, 7400, 12130, 4200, 12220, 3720, 11900, 3650, 11060, 3300];

/** живые изгороди сада, дельта-кодированные ломаные */
const SUMMER_GARDEN_HEDGE_DATA = [
  26, 10694, 8750, 153, -452, 455, 166, -190, 479, -16, -8, -7, 18, -164, -75, 8, -19, -29, -14, -9, 20, -195, -90, 7, -19, -13, -6, 26,
  11124, 7351, 163, -479, -318, -110, -17, 52, -15, -5, -66, 183, 13, 5, -8, 19, -13, -5, -59, 165, 61, 21, -18, 53, 277, 101, 42, 10686,
  8811, 192, 90, -9, 20, 30, 14, 9, -20, 167, 75, -10, 22, 19, 9, -64, 161, -15, -5, -6, 16, -179, -81, 9, -19, -24, -10, -9, 18, -152, -69,
  9, -25, -23, -9, 39, -175, 11, 5, 6, -17, 50, 10630, 8809, -54, 165, -20, -6, -8, 20, -130, -59, 7, -17, -24, -11, -8, 17, -148, -64, 5,
  -13, -26, -11, 44, -123, 13, 6, 7, -17, 21, 10, -6, 16, 30, 13, 12, -29, -16, -7, 11, -27, 16, 8, 7, -18, 257, 120, -7, 20, 17, 7, 50,
  10177, 8577, -8, 17, 17, 7, -15, 34, -14, -7, -13, 27, 28, 12, 7, -16, 33, 14, -7, 18, 16, 6, -42, 118, -29, -13, -5, 11, -149, -68, 6,
  -12, -18, -8, -6, 12, -151, -70, 5, -13, -17, -8, 64, -181, 16, 7, 6, -16, 276, 129, 26, 10971, 7805, 127, -378, -280, -102, -18, 51, -59,
  -20, -38, 113, 11, 5, -6, 20, -13, -5, -46, 127, 59, 21, -24, 66, 287, 102, 50, 10517, 7193, -8, 20, -25, -10, 7, -19, -133, -50, -8, 19,
  -17, -6, -51, 146, 12, 5, -7, 21, -12, -5, -72, 205, 13, 4, -5, 14, 315, 110, 23, -66, 53, 19, 45, -128, -12, -5, 8, -20, 10, 4, 41, -112,
  -77, -28, 26, -72, -126, -46, 14, 10434, 6575, -339, -119, -165, 479, 317, 117, 9, -23, 18, 8, 160, -462, 38, 10657, 7200, 23, -67, 77,
  27, 57, -165, -13, -5, 7, -19, 12, 5, 66, -185, -15, -6, 19, -51, -364, -128, -168, 467, 17, 6, -6, 17, 136, 50, 7, -18, 24, 9, -6, 18,
  127, 45, 8, 11228, 4580, 188, 519, -332, -117, 144, -402, 10, 10180, 6230, 334, 117, 463, -1332, -331, -120, -466, 1335, 8, 11320, 4314,
  99, -279, 223, 83, -322, 196, 10, 11398, 5162, -340, -120, -453, 1338, 340, 119, 453, -1337, 8, 11742, 4167, -429, 256, 299, 109, 130,
  -365, 10, 11844, 5248, 78, -549, -177, -57, -173, 509, 272, 97, 8, 11163, 4375, -308, -103, 127, -362, 181, 465, 10, 12026, 3843, -258,
  740, 165, 57, 106, -791, -13, -6, 8, 10996, 4949, 138, -407, -463, 289, 325, 118, 8, 11093, 3922, 133, 357, 92, -278, -225, -79, 8, 11145,
  4431, -436, 257, 130, -360, 306, 103, 8, 11462, 4962, 131, -369, -299, -110, 168, 479, 10, 11147, 3365, 12, 4, -150, 428, -14, -5, 152,
  -427, 12, 10932, 6540, 8, 45, -34, 97, -364, -128, 47, -131, 343, 117, 12, 10989, 6709, 30, -90, 38, -34, 293, 108, -45, 130, -316, -114,
  10, 10496, 6394, -336, -118, -49, 133, 338, 120, 47, -135, 12, 11683, 6808, 19, 8, 8, 11, 0, 23, -38, -14, 11, -28, 10, 11570, 6769, 95,
  33, -10, 28, -94, -33, 9, -28, 14, 11539, 6789, -89, -32, -41, 114, -72, -25, 49, -141, 163, 56, -10, 28, 26, 11472, 6400, 19, 16, -29,
  98, -17, 3, -11, 13, -81, -28, 1, -16, -12, -10, 44, -110, 15, -1, 11, -11, 55, 20, 5, 26, 26, 11565, 6351, -19, -16, 31, -106, 16, 0, 8,
  -13, 56, 19, 3, 17, 14, 11, -22, 120, -16, 2, -10, 13, -57, -21, -4, -26, 44, 11582, 6166, 23, -84, -73, -28, -70, -65, -67, 56, 46, 72,
  -148, 372, -51, -19, -42, 117, -124, -43, 471, -1325, 288, 95, -47, 363, -131, -36, 27, -68, -143, -63, -71, 192, 147, 51, 27, -77, 138,
  40, -72, 493, -128, -43, 26, 11621, 6448, 17, 11, -20, 110, -16, 3, -11, 14, -83, -30, 1, -21, -17, -13, 28, -96, 24, -5, 15, -14, 59, 21,
  3, 20, 26, 11424, 6310, -11, -11, 44, -112, 16, -1, 12, -11, 49, 17, 1, 18, 13, 12, -30, 103, -22, 5, -18, 15, -54, -20, 0, -15, 10,
  10086, 7494, 145, -407, 29, 11, -144, 407, -30, -11, 14, 10610, 9134, 485, 221, 4, -7, 266, 120, -24, 84, -747, -337, 16, -81, 10, 10252,
  8972, 286, 130, -14, 81, -305, -137, 33, -74, 20, 9889, 7984, -122, 348, -244, -98, 122, -342, 61, 24, 18, 35, 33, 20, 38, 5, 41, -11, 53,
  19, 10, 9768, 7377, 143, -392, 32, 13, -142, 391, -33, -12, 10, 9822, 7396, 134, -375, 241, 89, -132, 375, -243, -89, 10, 9804, 8387, -79,
  222, -31, -14, 79, -221, 31, 13, 10, 9633, 7849, -135, 374, -33, -13, 136, -373, 32, 12, 10, 9615, 7797, 141, -386, 33, 12, -141, 387,
  -33, -13, 10, 9755, 8366, -78, 221, -240, -112, 74, -209, 244, 100, 10, 9950, 7973, -134, 380, -31, -12, 135, -380, 30, 12, 10, 9774,
  8755, 307, 140, -33, 74, -306, -139, 32, -75, 20, 9683, 7786, 127, -355, 243, 89, -125, 355, -54, -19, -18, -32, -35, -25, -39, -2, -37,
  12, -62, -23, 10, 11245, 2769, 62, 25, -1196, 3434, -60, -21, 1194, -3438, 10, 9934, 7921, 143, -401, 30, 11, -143, 402, -30, -12, 108,
  10331, 8193, 18, 18, 34, 22, -40, 108, -18, -6, -9, 26, 18, 6, -48, 135, -14, -5, -6, 17, -19, -8, 6, -17, -31, -15, -13, 32, 17, 8, -7,
  17, -18, -8, -7, 16, -279, -128, 6, -18, -18, -8, 65, -189, 15, 6, 6, -17, -15, -6, 54, -157, 15, 6, 8, -19, 271, 98, -4, 27, 6, 43, -138,
  64, -22, -15, -24, 0, -59, -134, -13, -3, -3, 11, 57, 135, -12, 18, -2, 25, -139, 63, -5, 8, 4, 8, 10, 1, 140, -63, 15, 13, 25, 4, 58,
  134, 12, 8, 5, -13, -58, -136, 15, -17, 4, -29, 137, -66, 12, 10142, 7841, 22, 20, 5, 29, -22, 19, -30, 0, 25, -68, 90, 10576, 8050, -24,
  4, -41, -44, 38, -105, 11, 3, 6, -16, -11, -4, 35, -102, 56, 19, 24, -64, 288, 102, -136, 402, -247, -92, 2, -47, -6, -19, 16, -11, 10,
  22, 54, 25, -3, 10, 27, 9, 3, -9, 56, 15, 75, -37, 16, -32, 4, 1, 13, -34, 8, 3, 10, -27, -8, -3, 18, -73, -32, -72, -53, -23, 4, -10,
  -32, -12, -4, 10, -66, -19, -58, 30, -33, 70, -9, -4, -11, 29, 10, 4, -14, 38, 4, 2, -10, 39, 10, 22, 100, 10479, 8251, 2, 19, -5, 18,
  -21, 34, 7, 7, -20, 28, -26, 64, -8, 67, 15, 63, 15, 26, 21, 21, 25, 15, 29, 8, 29, 0, 30, -8, 28, -13, 50, -44, 19, -28, 27, -65, 8, -67,
  -15, -62, -15, -27, -21, -21, -25, -15, -29, -7, -29, 0, -49, -29, 27, -22, 12, -21, 249, 92, -154, 452, -15, -6, -5, 14, -257, -119, 6,
  -17, -16, -7, 10, -26, 17, 7, 13, -30, -31, -14, -6, 16, -28, -12, 6, -17, -16, -7, 50, -134, 18, 7, 8, -27, -18, -6, 37, -108, 51, 1, 76,
  10353, 7981, 29, 30, -27, 19, -21, 38, -272, -97, 5, -15, -13, -5, 52, -145, 10, 3, 5, -15, -10, -4, 72, -209, 10, 3, 4, -10, 317, 113,
  -22, 63, 57, 21, -36, 102, -13, -5, -7, 18, 13, 5, -37, 102, -25, -1, -43, 10, -8, -20, -24, -21, 9, -12, 84, -239, -98, -34, 2, -5, -49,
  -16, -2, 5, -96, -34, -109, 295, 4, 2, -6, 15, 227, 78, 18, -35, 10, 11316, 8428, -192, -74, 145, -402, 201, 73, -154, 403, 14, 10954,
  8091, -44, 130, 195, 69, -19, 51, -226, -82, 61, -181, 33, 13, 14, 10932, 8045, 64, -189, 225, 81, -15, 46, -192, -67, -48, 141, -34, -12,
  60, 11582, 7605, -14, 41, -285, 85, -11, -44, -45, 10, -8, -15, -11, -2, -10, 8, 0, 15, -44, 11, 10, 42, -15, 9, -2, 18, 11, 10, 13, 0,
  10, 41, 43, -9, 7, 15, 14, 2, 12, -7, 1, -17, 44, -10, -11, -48, 266, -83, -25, 78, 35, 14, -83, 219, -475, -168, 127, -378, 446, 163, 72,
  11327, 6878, 52, 17, -49, 139, 42, 15, -14, 38, 214, 76, -22, 61, 163, 59, -32, 133, -38, -13, -19, 64, -169, -229, 35, -27, -23, -29, 8,
  -10, -3, -15, -12, -5, -13, 5, -22, -30, -34, 27, -10, -5, -14, 2, -6, 12, 4, 12, -31, 25, 20, 27, -6, 12, 1, 14, 12, 5, 15, -3, 20, 26,
  37, -27, 182, 243, -9, 31, -444, -162, 165, -488, 14, 11300, 8093, -16, 1, -13, -10, 3, -10, 27, -2, 9, 10, -10, 11, 10, 11215, 9009, -28,
  -8, 19, -58, 24, 6, -15, 60,
];

const SUMMER_GARDEN_STATUE_DATA = [
  10697, 7326, 10549, 8189, 10435, 8242, 10549, 7759, 10599, 7775, 10599, 7603, 10387, 8223, 10651, 7622, 10946, 6801, 10276, 8698, 10510,
  8026, 10887, 6780, 10805, 7186, 10155, 8805, 10335, 8532, 10755, 7167, 10746, 7343, 10459, 8010, 10278, 8512, 10222, 8676, 10240, 8844,
  10564, 8140, 9866, 7654, 9707, 8110, 10563, 8985, 10634, 9016, 11013, 9190, 9890, 8450, 9906, 8400, 10058, 7962, 10189, 7575, 10206, 7527,
  10035, 8012, 9818, 8651, 10249, 7104, 10344, 7139, 10264, 7054, 9722, 8602, 10359, 7086, 10194, 6361, 10008, 7254,
];

const SUMMER_GARDEN_BUST_DATA = [
  10187, 8586, 10345, 8069, 10371, 8617, 11167, 7377, 10649, 7461, 10666, 7196, 10504, 7881, 11364, 7518, 10337, 8354, 10556, 7898, 10839,
  7242, 11595, 7529, 10869, 7004, 10391, 8373, 10210, 8538, 11147, 7437, 11384, 7457, 10699, 7479, 10814, 6986, 10329, 8111, 11576, 7600,
  10808, 7325, 10348, 8665, 10648, 7248, 10693, 8765, 10502, 7193, 9593, 8430, 10518, 7148, 10645, 8744, 10630, 8795, 10674, 8816, 11088,
  9003, 11105, 8957, 10811, 9100, 10913, 8865, 9846, 7961, 10407, 8920, 10892, 8913, 9979, 8191, 9880, 7866, 10282, 7305, 9759, 7966, 9698,
  7906, 9731, 7811, 9816, 7804, 10192, 7271, 9990, 8728, 10113, 7800,
];

/** места скамеек сада в дециметрах */
const SUMMER_GARDEN_BENCH_DATA = [
  11465, 7164, 11373, 7157, 10071, 8093, 9968, 8352, 10227, 8449, 11210, 7686, 11155, 7766, 11244, 7836, 11554, 7704, 11544, 7738, 10727,
  9072, 11443, 8112, 11352, 8350, 11260, 8584, 10321, 8893, 10054, 8770, 11535, 7867, 11217, 8687, 10473, 8960, 11152, 8859, 11057, 9104,
  9903, 8702, 10879, 9146, 10663, 8131, 10786, 8115, 10749, 8133, 10725, 8137, 10614, 8098, 10676, 7834, 10842, 7894, 10577, 8012, 10703,
  7832, 10850, 8034, 10588, 7932, 10771, 7841, 10860, 7963, 10858, 7932, 10824, 7875, 10647, 7850, 10812, 8090, 10628, 7868, 11204, 3954,
  11529, 4069, 11612, 4099, 11283, 3982, 11118, 3921, 11444, 4038, 12095, 4128, 11178, 4174, 11364, 4298, 11059, 4088, 11852, 4320, 11304,
  4056, 11770, 4557, 11716, 4260, 11133, 4049, 11683, 4354, 11961, 4007, 11253, 4215, 11894, 4203, 11622, 4515, 11104, 4213, 11573, 4168,
  11396, 4090, 11363, 4382, 11339, 4248, 12013, 4089, 12022, 4655, 11005, 3952, 11946, 4598, 11629, 4224, 12061, 4373, 11982, 4329, 11469,
  4319, 11700, 4755, 11361, 4926, 11590, 4623, 11802, 5240, 11204, 4628, 11586, 5092, 11327, 4610, 11125, 4581, 11177, 5023, 11035, 4507,
  10840, 4620, 11490, 4906, 11157, 4761, 11071, 4569, 10944, 4942, 10896, 4678, 11631, 4946, 10805, 4738, 11093, 4938, 10740, 4868, 11077,
  4732, 11346, 5083, 11956, 5128, 11610, 5173, 11938, 5230, 11015, 4911, 11291, 4738, 11872, 5108, 11920, 4754, 11362, 4705, 11439, 4915,
  11898, 4931, 12009, 4738, 11092, 6079, 11136, 5963, 10608, 6351, 10777, 5617, 10949, 5121, 11221, 5699, 11053, 6198, 10966, 5295, 10757,
  5911, 11048, 5058, 10652, 5968, 10846, 5653, 11184, 5810, 11009, 5170, 10672, 6159, 11394, 5194, 10734, 5981, 11334, 5368, 10897, 5271,
  10836, 5449, 11006, 6338, 10602, 6121, 10971, 5048, 10532, 6311, 10900, 5490, 10971, 6435, 10681, 5883, 11466, 5421, 11408, 5584, 11210,
  6134, 11262, 5994, 11913, 5402, 11844, 5931, 11682, 6349, 11384, 5659, 11789, 6341, 11332, 6401, 11752, 5965, 11694, 6363, 11300, 5886,
  11165, 6265, 11656, 6526, 11764, 7450, 11111, 6413, 11359, 5729, 11526, 5250, 11082, 6506, 11403, 6226, 11841, 5337, 9426, 8432, 9952,
  8134, 10272, 7155, 11140, 6814, 9893, 8310, 9527, 8144, 9898, 8234, 10191, 7192, 9757, 7516, 9822, 8448, 9814, 7356, 10031, 7905, 9815,
  8242, 9788, 8610, 10182, 7469, 9967, 8028, 10049, 7795, 10041, 7616, 9690, 7700, 10987, 7307, 10100, 7714, 10256, 7258, 11075, 7340, 9713,
  8535, 9902, 7118, 9977, 7794, 10202, 7354, 10338, 6962, 10121, 7590, 9881, 8064, 10898, 7277, 9593, 7970, 10117, 7399, 10337, 7028, 10215,
  7045, 10331, 8727, 11053, 7404, 10399, 8554, 10139, 8306, 10224, 8481, 10186, 8285, 10877, 7337, 10965, 7370, 10153, 8651, 10113, 8254,
  10166, 8231, 10381, 7930, 10536, 8046, 10366, 8028, 10422, 7813, 10200, 7702, 10325, 8145, 10395, 7891, 10408, 7854, 10156, 7816, 10531,
  8212, 10461, 8242, 10569, 8112, 10170, 7779, 10352, 8204, 10428, 8000, 10185, 7741, 11059, 8264, 11007, 8245, 11188, 7454, 11343, 7440,
  11491, 7492, 11556, 7515, 11319, 7501, 11007, 7944, 11408, 7536, 11706, 7155, 11278, 7415, 10947, 8223, 10933, 8159, 11254, 7478, 11643,
  7420, 11213, 7391, 10992, 7992, 11532, 7581, 11468, 7558, 11052, 7934, 11167, 7974, 10947, 8121, 11106, 7953, 11426, 7469, 11633, 7451,
  10921, 8200, 10979, 8032, 11161, 7788,
];

const decimetersToMeters = (decimeters: number) => decimeters / 10;

const SUMMER_GARDEN_OUTLINE = SUMMER_GARDEN_OUTLINE_DATA.map(decimetersToMeters);

const summerGardenHedgePaths = decodeDeltaPaths(SUMMER_GARDEN_TRELLIS_DATA);

const summerGardenTrellisPaths = decodeDeltaPaths(SUMMER_GARDEN_HEDGE_DATA);

const SUMMER_GARDEN_BOUNDS = [925, 325, 1230, 960];

const isPointInFlatPolygon = (polygon: number[], x: number, y: number) => {
  let isInside = false;
  for (let i = 0, previous = polygon.length - 2; i < polygon.length; previous = i, i += 2) {
    if (
      polygon[i + 1] > y != polygon[previous + 1] > y &&
      x < ((polygon[previous] - polygon[i]) * (y - polygon[i + 1])) / (polygon[previous + 1] - polygon[i + 1]) + polygon[i]
    ) {
      isInside = !isInside;
    }
  }
  return isInside;
};

export const isInSummerGarden = (x: number, y: number) =>
  x > SUMMER_GARDEN_BOUNDS[0] &&
  x < SUMMER_GARDEN_BOUNDS[2] &&
  y > SUMMER_GARDEN_BOUNDS[1] &&
  y < SUMMER_GARDEN_BOUNDS[3] &&
  isPointInFlatPolygon(SUMMER_GARDEN_OUTLINE, x, y);

export const overlapsSummerGarden = (x: number, y: number, size: number) =>
  x < SUMMER_GARDEN_BOUNDS[2] && x + size > SUMMER_GARDEN_BOUNDS[0] && y < SUMMER_GARDEN_BOUNDS[3] && y + size > SUMMER_GARDEN_BOUNDS[1];

export const avoidTreeVariant = (seed: number) => {
  for (let i = 0; i < 9 && (seed * 13.7) % 1 >= 0.8; i++) {
    seed = (seed + 0.0173) % 1;
  }
  return seed;
};

export function drawSummerGardenMask(ctx: OffscreenCanvasRenderingContext2D, tracePath: (path: number[]) => void) {
  const fillPaths = (paths: number[][], style: string) => {
    ctx.fillStyle = style;
    for (const path of paths) {
      ctx.beginPath();
      tracePath(path);
      ctx.closePath();
      ctx.fill();
    }
  };
  fillPaths([SUMMER_GARDEN_OUTLINE], 'rgb(0,0,255)');
  fillPaths(summerGardenTrellisPaths, 'rgb(255,0,0)');
  fillPaths(summerGardenHedgePaths.filter(isClosedPath), 'rgb(255,0,0)');
}

const isClosedPath = (path: number[]) => vectorLength(path[0] - path[path.length - 2], path[1] - path[path.length - 1]) < 1;

export const isNearHedgeOrFountain = (x: number, y: number, clearance: number) => {
  for (const hedge of summerGardenHedgePaths) {
    for (let i = 0; i < hedge.length - 2; i += 2) {
      const dx = hedge[i + 2] - hedge[i];
      const dy = hedge[i + 3] - hedge[i + 1];
      let t = ((x - hedge[i]) * dx + (y - hedge[i + 1]) * dy) / (dx * dx + dy * dy || 1);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (vectorLength(hedge[i] + dx * t - x, hedge[i + 1] + dy * t - y) < clearance) {
        return true;
      }
    }
  }
  for (const fountain of SUMMER_GARDEN_FOUNTAINS) {
    if (vectorLength(fountain[0] - x, fountain[1] - y) < fountain[2] + 3) {
      return true;
    }
  }
  return false;
};

/** строит стриженые изгороди в пределах тайла */
export function buildGardenHedges(builder: TileMeshBuilder, addBox: AddBox, { originX, originY, tileSize }: { originX: number; originY: number; tileSize: number }) {
  for (const hedge of summerGardenHedgePaths) {
    for (let i = 0; i < hedge.length - 2; i += 2) {
      const midX = (hedge[i] + hedge[i + 2]) / 2;
      const midY = (hedge[i + 1] + hedge[i + 3]) / 2;
      const segmentLength = vectorLength(hedge[i + 2] - hedge[i], hedge[i + 3] - hedge[i + 1]);
      if (segmentLength < 0.3 || midX < originX || midY < originY || midX >= originX + tileSize || midY >= originY + tileSize) {
        continue;
      }
      const angle = Math.atan2(hedge[i + 3] - hedge[i + 1], hedge[i + 2] - hedge[i]);
      const pieceCount = Math.max(1, Math.round(segmentLength / 7));
      const hedgeHeight = midY > 640 ? 2.25 : 1.05;
      for (let k = 0; k < pieceCount; k++) {
        const t = (k + 0.5) / pieceCount;
        const noise = hash01(midX + k * 3, midY);
        const leafColor = [42 + noise * 9, 60 + noise * 10, 24 + noise * 5];
        addBox(
          builder,
          hedge[i] + (hedge[i + 2] - hedge[i]) * t - originX,
          hedge[i + 1] + (hedge[i + 3] - hedge[i + 1]) * t - originY,
          0.05,
          angle,
          segmentLength / pieceCount / 2 + 0.18,
          0.34,
          hedgeHeight + noise * 0.05,
          leafColor,
          32,
        );
      }
    }
  }
}

const facingFromHedges = (x: number, y: number) => {
  let awayX = 0;
  let awayY = 0;
  for (let i = 0; i < 12; i++) {
    const cosA = Math.cos(i * 0.5236);
    const sinA = Math.sin(i * 0.5236);
    for (const distance of [2, 4]) {
      const px = x + cosA * distance;
      const py = y + sinA * distance;
      if (
        summerGardenTrellisPaths.some((hedge) => isPointInFlatPolygon(hedge, px, py)) ||
        summerGardenHedgePaths.some((hedge) => isClosedPath(hedge) && isPointInFlatPolygon(hedge, px, py))
      ) {
        awayX -= cosA;
        awayY -= sinA;
      }
    }
  }
  return vectorLength(awayX, awayY) > 0.5 ? Math.atan2(awayX, -awayY) : hash01(x, y) * 6.28;
};

type PlaceSculpture = (x: number, y: number, noise: number, yaw: number) => void;

function forEachGardenSculpture(addStatueAt: PlaceSculpture, addBustAt: PlaceSculpture) {
  for (const [points, place] of [
    [SUMMER_GARDEN_STATUE_DATA, addStatueAt],
    [SUMMER_GARDEN_BUST_DATA, addBustAt],
  ] as [number[], PlaceSculpture][]) {
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i] / 10;
      const y = points[i + 1] / 10;
      place(x, y, hash01(x, y), facingFromHedges(x, y) * 57.29578);
    }
  }
}

export function placeGardenBenches(addProp: AddInstance, isAllowed: (x: number, y: number) => unknown) {
  ((points: number[], place: (x: number, y: number, noise: number) => void) => {
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i] / 10;
      const y = points[i + 1] / 10;
      if (isAllowed(x, y)) {
        place(x, y, hash01(x, y));
      }
    }
  })(SUMMER_GARDEN_BENCH_DATA, (benchX: number, benchY, noise) =>
    addProp('bench', benchX, benchY, 0.12, facingFromHedges(benchX, benchY), 1, 1, 1, noise),
  );
}

/** чаши фонтанов Летнего сада */
export function buildGardenFountains(builder: MeshBuilder) {
  const stoneColor = [168, 160, 150];
  SUMMER_GARDEN_FOUNTAINS.forEach(([x, y, radius], index) => {
    builder
      .at(x, y, 0)
      .lathe(
        0,
        0,
        0,
        [
          [radius + 0.45, 0],
          [radius + 0.45, 0.5],
          [radius + 0.3, 0.62],
          [radius + 0.05, 0.62],
          [radius - 0.05, 0.3],
        ],
        16,
        stoneColor,
        {
          segments: 24,
        },
      )
      .lathe(
        0,
        0.42,
        0,
        [
          [radius - 0.02, 0],
          [0.01, 0.02],
        ],
        18,
        [96, 122, 134],
        {
          segments: 24,
        },
      );
    if (index == 4) {
      for (const [tierRadius, tierY] of [
        [1.9, 1.1],
        [1.3, 1.9],
        [0.75, 2.6],
        [0.3, 3.2],
      ]) {
        builder
          .lathe(
            0,
            tierY,
            0,
            [
              [0.05, -0.12],
              [tierRadius * 0.7, -0.1],
              [tierRadius, 0],
              [0.05, 0.05],
            ],
            16,
            stoneColor,
            {
              segments: 18,
            },
          )
          .lathe(
            0,
            tierY - 0.75,
            0,
            [
              [0.16, 0],
              [0.12, 0.75],
            ],
            16,
            stoneColor,
            {
              segments: 10,
            },
          );
      }
    } else {
      builder.lathe(
        0,
        0.3,
        0,
        [
          [0.7, 0],
          [0.45, 0.35],
          [0.3, 0.8],
          [1, 1.05],
          [1.05, 1.15],
          [0.05, 1.15],
        ],
        16,
        stoneColor,
        {
          segments: 18,
        },
      );
    }
    builder.solid(0, 0, radius * 2, radius * 2);
  });
  return builder;
}

const marbleColor = [204, 197, 182];

const pedestalColor = [150, 142, 130];

/** мраморные статуи и бюсты Летнего сада */
export function buildGardenSculptures(builder: MeshBuilder) {
  forEachGardenSculpture(
    (x, y, noise: number, yaw) => {
      builder
        .at(x, y, yaw)
        .box(0, 0.1, 0, 1.2, 0.16, 1.2, 2, pedestalColor)
        .box(0, 0.26, 0, 0.98, 0.12, 0.98, 15, marbleColor)
        .box(0, 0.38, 0, 0.84, 1, 0.84, 15, marbleColor)
        .box(0, 1.38, 0, 0.95, 0.07, 0.95, 15, marbleColor)
        .box(0, 1.45, 0, 1.06, 0.09, 1.06, 15, marbleColor);
      const figureIndex = ((noise * 997) % 6) | 0;
      const figureScale = 1.12 + noise * 0.08;
      const turn = Math.PI / 2 + (noise - 0.5) * 0.5;
      const pose = ([
        {
          robe: 1,
          arm: 1,
        },
        {
          nude: 1,
          cloth: 1,
          cloak: 1,
          arm2: 1,
        },
        {
          robe: 1,
          arm2: 'up',
        },
        {
          robe: 1,
          beard: 1,
          arm: 1,
        },
        {
          nude: 1,
          cloth: 1,
          arm: 'up',
          beard: 1,
        },
        {
          robe: 1,
          wreath: 1,
        },
      ] as StatueOptions[])[figureIndex];
      addStatue(builder, 0, 1.54, 0, figureScale, turn, 34, marbleColor, {
        ...pose,
        skin: 15,
      });
      if (pose.nude) {
        builder.tube(
          [
            [-0.2, 1.5, -0.22, 0.16],
            [-0.18, 1.9, -0.24, 0.12],
            [-0.14, 2.3, -0.2, 0.1],
            [-0.12, 2.5, -0.18, 0.05],
          ],
          34,
          marbleColor,
          {
            segments: 7,
            sub: 1,
            uRepeats: 3,
          },
        );
      } else if (figureIndex == 3) {
        builder.lathe(
          0.42,
          1.54,
          -0.05,
          [
            [0.07, 0],
            [0.05, 0.05],
            [0.15, 0.25],
            [0.17, 0.42],
            [0.08, 0.55],
            [0.11, 0.62],
            [0.02, 0.63],
          ],
          15,
          marbleColor,
          {
            segments: 9,
          },
        );
      }
    },
    (bustX, bustY, bustNoise: number, bustYaw) => {
      builder
        .at(bustX, bustY, bustYaw)
        .box(0, 0.1, 0, 0.62, 0.14, 0.62, 2, pedestalColor)
        .box(0, 0.24, 0, 0.4, 1.12, 0.36, 15, marbleColor)
        .box(0, 1.36, 0, 0.5, 0.08, 0.44, 15, marbleColor);
      addSeatedStatue(
        builder,
        0,
        1.44,
        0,
        1.12,
        Math.PI / 2 + (bustNoise - 0.5) * 0.5,
        34,
        marbleColor,
        bustNoise < 0.6
          ? {
              beard: bustNoise < 0.35,
              wreath: bustNoise > 0.25,
            }
          : {},
      );
    },
  );
  return builder;
}

/** двустворчатая резная дверь с наличником */
export function addCarvedDoor(builder: MeshBuilder, x: number, y: number, doorWidth: number, doorHeight: number, z: number, panelRows: number, frameColor: number[]) {
  const woodColor = [92, 80, 56];
  const shadowColor = [70, 62, 46];
  const frameWidth = doorWidth * 0.09;
  for (const side of [1, -1]) {
    addWallSlab(builder, x + side * (doorWidth / 2 + frameWidth / 2), y, frameWidth, doorHeight + frameWidth, z, z + 0.42, frameColor);
  }
  addWallSlab(builder, x, y + doorHeight, doorWidth, frameWidth, z, z + 0.42, frameColor);
  addWallSlab(builder, x, y + doorHeight + frameWidth, doorWidth + frameWidth * 3.2, frameWidth * 0.8, z, z + 0.75, frameColor);
  addWallSlab(builder, x, y, doorWidth, doorHeight, z, z + 0.06, shadowColor, 23, 0);
  for (const side of [1, -1]) {
    const leafX = x + (side * doorWidth) / 4;
    const leafWidth = doorWidth / 2 - 0.06;
    for (const stileSide of [1, -1]) {
      addWallSlab(
        builder,
        leafX + stileSide * (leafWidth / 2 - leafWidth * 0.06),
        y,
        leafWidth * 0.12,
        doorHeight,
        z,
        z + 0.2,
        woodColor,
        23,
      );
    }
    for (let i = 0; i <= panelRows; i++) {
      addWallSlab(
        builder,
        leafX,
        y + (i * (doorHeight - leafWidth * 0.12)) / panelRows,
        leafWidth * 0.76,
        leafWidth * 0.12,
        z,
        z + 0.2,
        woodColor,
        23,
        6,
      );
    }
    for (let i = 0; i < panelRows; i++) {
      const rowHeight = doorHeight / panelRows;
      const rowY = y + i * rowHeight + leafWidth * 0.12;
      if (rowHeight > leafWidth * 1.05) {
        addRoofFigure(builder, leafX, rowY + 0.05, z + 0.1, (rowHeight - leafWidth * 0.2) / 1.95, 23, woodColor, i + (side > 0 ? 1 : 0), {
          isLowDetail: 1,
        });
      } else {
        addWallSlab(builder, leafX, rowY + rowHeight * 0.14, leafWidth * 0.5, rowHeight * 0.5, z, z + 0.13, woodColor, 23);
        builder.ball(leafX, rowY + rowHeight * 0.38, z + 0.13, leafWidth * 0.14, leafWidth * 0.14, 0.09, 23, woodColor, 8);
      }
    }
    builder.ball(x + side * doorWidth * 0.045, y + doorHeight * 0.34, z + 0.27, 0.09, 0.13, 0.07, 23, [170, 140, 80], 7);
  }
  return builder;
}

/** сетка статуи или бюста для расстановки экземплярами */
interface StatuePrototype {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
}

export interface StatuePrototypes {
  stat: StatuePrototype;
  bust: StatuePrototype;
}

let statuePrototypes: StatuePrototypes | undefined;

/** кэшированные модели статуи и бюста */
export function getStatuePrototypes(BuilderClass: typeof MeshBuilder) {
  if (statuePrototypes) {
    return statuePrototypes;
  }
  const statueColor = [78, 88, 78];
  const stoneColor = [128, 112, 104];
  const bakeGeometry = (build: (builder: MeshBuilder) => void) => {
    const builder = new BuilderClass();
    build(builder);
    const geometry = builder.packGeometry('subarray');
    const vertexCount = geometry.positions.length / 4;
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 4);
    for (let i = 0; i < vertexCount; i++) {
      const material = geometry.positions[i * 4 + 3];
      const isDull = material == 35 || material == 23;
      for (let k = 0; k < 3; k++) {
        positions[i * 3 + k] = geometry.positions[i * 4 + k];
        normals[i * 3 + k] = geometry.normals[i * 4 + k] / 127;
        colors[i * 4 + k] = (geometry.colors[i * 4 + k] / 255) ** 2.2;
      }
      colors[i * 4 + 3] = isDull ? 0.48 : 0.51;
    }
    return {
      positions,
      normals,
      colors,
      indices: Uint32Array.from(geometry.indices),
    };
  };
  return (statuePrototypes = {
    stat: bakeGeometry((statue) => {
      statue
        .box(0, 0, 0, 3.4, 0.35, 3.4, 2, stoneColor)
        .box(0, 0.35, 0, 2.2, 0.3, 2.2, 2, stoneColor)
        .box(0, 0.65, 0, 1.86, 0.14, 1.86, 2, stoneColor)
        .box(0, 0.79, 0, 1.5, 2, 1.5, 2, stoneColor)
        .box(0, 2.79, 0, 1.62, 0.1, 1.62, 2, stoneColor)
        .box(0, 2.89, 0, 1.84, 0.16, 1.84, 2, stoneColor);
      addStatue(statue, 0, 3.05, 0, 1.45, Math.PI / 2, 23, statueColor, {
        cloak: 1,
        arm: 1,
      });
    }),
    bust: bakeGeometry((bust) => {
      bust
        .box(0, 0, 0, 1.3, 0.25, 1.3, 2, stoneColor)
        .box(0, 0.25, 0, 0.86, 0.1, 0.86, 2, stoneColor)
        .box(0, 0.35, 0, 0.68, 1.35, 0.62, 2, stoneColor)
        .box(0, 1.7, 0, 0.8, 0.1, 0.74, 2, stoneColor);
      addSeatedStatue(bust, 0, 1.8, 0, 1.5, Math.PI / 2, 23, statueColor, {});
    }),
  });
}

/** Медный всадник на Гром-камне */
export function buildBronzeHorseman(builder: MeshBuilder, x: number, y: number) {
  const rockColor = [150, 134, 124];
  const bronzeColor = [66, 78, 72];
  builder.at(x, y, 62);
  const sections = [
    [-8, 0.3, 0.5, 0.3],
    [-6.4, 1.2, 1.7, 0.9],
    [-4.4, 2.2, 2.3, 1.3],
    [-2.2, 3.2, 2.6, 1.6],
    [-0.2, 4, 2.7, 1.7],
    [2, 4.35, 2.6, 1.6],
    [3.9, 4.6, 2.2, 1.35],
    [5.2, 4.6, 1.5, 1],
  ];
  const jitter = [0, 0.16, -0.1, 0.12, -0.14, 0.1, -0.08, 0.06];
  const rings = sections.map(([sectionX, sectionHeight, halfWidth, topWidth], index) => {
    const overhang = index == 7 ? 1.9 : index == 6 ? 0.5 : 0;
    const offset = jitter[index];
    return [
      [sectionX - overhang * 0.55, 0, halfWidth * (index > 5 ? 0.8 : 1)],
      [sectionX + 0.1, sectionHeight * 0.42 + overhang * 0.2, halfWidth * 1.04 + offset],
      [sectionX, sectionHeight * 0.86, topWidth * 1.22 + offset],
      [sectionX, sectionHeight, topWidth * 0.7],
      [sectionX, sectionHeight + 0.03, -topWidth * 0.7],
      [sectionX, sectionHeight * 0.82, -topWidth * 1.25 - offset],
      [sectionX + 0.1, sectionHeight * 0.4 + overhang * 0.2, -halfWidth * 1.02 + offset],
      [sectionX - overhang * 0.55, 0, -halfWidth * (index > 5 ? 0.8 : 1)],
    ];
  });
  for (let i = 0; i < 7; i++) {
    for (let k = 0; k < 7; k++) {
      builder.face(
        [rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]],
        [0, 1, k < 3 ? 1.4 : k > 3 ? -1.4 : 0],
        37,
        rockColor,
      );
    }
  }
  for (let k = 1; k < 6; k++) {
    builder.face([rings[7][0], rings[7][k], rings[7][k + 1], rings[7][k + 1]], [1, 0, 0], 37, rockColor);
  }
  builder.face([rings[7][0], rings[7][6], rings[7][7], rings[7][7]], [1, 0, 0], 37, rockColor);
  builder.box(-1, -0.3, 0, 14.6, 0.55, 6.6, 2, [150, 132, 122]);
  builder
    .horse(1.4, 3.98, 0, 2.2, 0.5, 23, bronzeColor, {
      saddle: 1,
      rein: [0.42, 2.62, -0.12],
    })
    .hero(0.95, 7.98, 0, 2.5, 0, 23, bronzeColor, {
      seat: 1,
      arm: 1,
      cloak: 1,
      robe: 0,
      wreath: 1,
    });
  builder
    .tube(
      [
        [-4.4, 2.4, 0.5, 0.1, 0.1],
        [-3.3, 2.95, -0.2, 0.17, 0.17],
        [-2.4, 3.3, 0.35, 0.17, 0.17],
        [-1.5, 3.75, -0.1, 0.15, 0.15],
        [-0.7, 4.2, 0, 0.08, 0.08],
      ],
      23,
      bronzeColor,
      {
        segments: 8,
      },
    )
    .solid(-1, 0, 13, 5);
  return builder;
}
