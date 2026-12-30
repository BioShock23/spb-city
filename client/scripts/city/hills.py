"""Высоты города для data/izhevsk-hills.bin из тайлов AWS Terrain Tiles (terrarium, z=12).

python3 hills.py <папка с x_y.png> <water.json> <footprints.json> <куда писать>
Дома и дороги для третьего файла выписывает footprints.ts.
Файл: сетка земли через 25 м и сетка воды через 75 м по строкам (разности Int16, сантиметры),
затем подпись: колонки, строки и шаг редкой сетки (Uint16), левый нижний угол (Int32, метры), 'HILL'.
Обрыв у пруда для такой сетки слишком узкий, он задан отдельно в src/engine/shared/city/cliffs.ts.
"""
import json, math, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import cg

LON, LAT, OX, OY = 53.206, 56.852, 46000, 0
MLON, MLAT, Z = 111320 * math.cos(math.radians(LAT)), 111320 * 1.0009, 12
X0, Y0, FINE, COARSE = OX - 15150, OY - 17175, 25, 75
COLS, ROWS = 1321, 1375
INK = 4

tiles, water_path, footprints_path, out = sys.argv[1:5]
xs = X0 + np.arange(COLS) * FINE
ys = Y0 + np.arange(ROWS) * FINE


def read_heights():
    px = ((LON + (xs - OX) / MLON) + 180) / 360 * 2**Z * 256
    lat = np.radians(LAT + (ys - OY) / MLAT)
    py = (1 - np.arcsinh(np.tan(lat)) / math.pi) / 2 * 2**Z * 256
    tx0, ty0, tx1, ty1 = int(px.min() // 256), int(py.min() // 256), int(px.max() // 256), int(py.max() // 256)
    mosaic = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            rgb = np.asarray(Image.open(f'{tiles}/{tx}_{ty}.png').convert('RGB')).astype(float)
            mosaic[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
    gy, gx = np.meshgrid(py - ty0 * 256 - 0.5, px - tx0 * 256 - 0.5, indexing='ij')
    return nd.map_coordinates(mosaic, [gy, gx], order=1, mode='nearest')


def share_of(shapes, line=None):
    """Какую долю каждой клетки занимают контуры или линии."""
    image = Image.new('L', (COLS * INK, ROWS * INK))
    draw = ImageDraw.Draw(image)
    for shape in shapes:
        points = [((shape[i] - X0) / FINE * INK + 2, (shape[i + 1] - Y0) / FINE * INK + 2) for i in range(0, len(shape), 2)]
        if line and len(points) > 1:
            draw.line(points, fill=255, width=line)
        elif len(points) > 2:
            draw.polygon(points, fill=255, outline=255)
    return np.asarray(image, float).reshape(ROWS, INK, COLS, INK).mean((1, 3)) / 255


raw = read_heights()
footprints = json.load(open(footprints_path))
wet = share_of(json.load(open(water_path))) > 0.5
house, road = share_of(footprints['houses']), share_of(footprints['roads'], 2)
under_house = np.clip(house * 2, 0, 1)
metres = nd.distance_transform_edt(~wet) * FINE
cells = np.arange(ROWS * COLS).reshape(ROWS, COLS)


def smooth(target, trust, stiffness, edge, guide):
    """Сглаживает землю, но не через крутые места; под домами и дорогами держит её ровной."""
    pairs = []
    for a, b in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1, :], np.s_[1:, :])):
        slope = np.abs(guide[a] - guide[b]) / FINE
        tie = stiffness / (1 + (slope / edge) ** 2) + 12 * np.minimum(house[a], house[b]) + np.minimum(road[a], road[b])
        pairs.append((cells[a].ravel(), cells[b].ravel(), tie.ravel()))
    i, j, tie = (np.concatenate(part) for part in zip(*pairs))
    links = coo_matrix((tie, (i, j)), shape=(cells.size,) * 2)
    links = (links + links.T).tocsr()
    system = diags(np.asarray(links.sum(1)).ravel() + trust.ravel()) - links
    result, _ = cg(system, (trust * target).ravel(), x0=guide.ravel(), rtol=1e-6, maxiter=300, M=diags(1 / system.diagonal()))
    return result.reshape(target.shape)


# спутник видит крыши и кроны: выбросы убираем, остальное оставляем как есть
clean = nd.median_filter(np.maximum(raw, 60), 5)
clean = nd.median_filter(np.where(np.abs(raw - clean) > 7, clean, raw), 3)
hills = clean
for _ in range(3):
    hills = smooth(clean, 1 - 0.75 * under_house, 4, 0.10, nd.gaussian_filter(hills, 0.7))

# склон ужимается: верх и низ остаются на месте, середина становится круче
yy, xx = np.mgrid[-3:4, -3:4]
disk = xx**2 + yy**2 <= 10
low, high = (nd.gaussian_filter(pick(hills, footprint=disk), 1.2) for pick in (nd.minimum_filter, nd.maximum_filter))
span = high - low
t = np.clip((hills - low) / (span + 1e-6), 0, 1)
steep = t**2.6 / (t**2.6 + (1 - t) ** 2.6 + 1e-9)
hills = hills + (low + span * steep - hills) * np.clip((span - 9) / 9, 0, 1)

# большой водоём ровный, у остальных уровень берём у собственного берега
joined, _ = nd.label(nd.binary_closing(wet, iterations=2) | wet)
level = nd.gaussian_filter(np.where(wet, nd.minimum_filter(hills, 5), 0), 8) / (nd.gaussian_filter(wet.astype(float), 8) + 1e-9)
for i, box in enumerate(nd.find_objects(joined), 1):
    part = joined[box] == i
    if part.sum() * FINE**2 > 1.5e6:
        level[box][part] = np.percentile(raw[box][part], 30)
        print('большой водоём', round(part.sum() * FINE**2 / 1e6, 1), 'км2, уровень', round(level[box][part][0], 1))
nearest = nd.distance_transform_edt(~wet, return_distances=False, return_indices=True)
water = level[tuple(nearest)]

# у берега ровная набережная, дальше сразу склон; дома и дороги ложатся на террасы
shore = water + np.maximum(hills - water, 0) * np.clip((metres - 30) / 45, 0, 1) + np.minimum(hills - water, 0) * np.clip((metres - 60) / 120, 0, 1)
shore = np.where(metres < 100, np.maximum(shore, water + np.clip(metres - 25, 0, 25) / 25 * 1.2), shore)
land = smooth(shore, np.where(metres < 40, 1e4, 1 - 0.5 * under_house), 0.5, 0.06, shore)
land = np.where(metres < 100, np.maximum(land, water), land)
land = np.where(wet, water, land)
water = np.where(metres > 300, np.minimum(land - 25, water), water)


def pack(grid, step):
    centimetres = (np.round(grid * 100 / step) * step).astype(np.int32)
    return np.diff(centimetres, axis=1, prepend=0).astype('<i2').tobytes()


rare = water[::3, ::3]
open(out, 'wb').write(pack(land.astype('f4'), 5) + pack(rare, 1) + struct.pack('<HHHxxii4s', rare.shape[1], rare.shape[0], COARSE, X0, Y0, b'HILL'))
print('сетка', land.shape, 'высоты', round(land.min()), round(land.max()))
