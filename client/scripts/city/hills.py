"""Высоты города для data/izhevsk-hills.bin из тайлов AWS Terrain Tiles (terrarium, z=12).

python3 hills.py <папка с x_y.png> <water.json> <куда писать>
Файл: сетка земли и сетка воды по строкам (разности Int16, сантиметры), затем подпись:
колонки, строки, шаг (Uint16), левый нижний угол (Int32, метры), 'HILL'.
"""
import json, math, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

LON, LAT, OX, OY = 53.206, 56.852, 46000, 0
MLON, MLAT, Z = 111320 * math.cos(math.radians(LAT)), 111320 * 1.0009, 12
X0, Y0, FINE, COARSE = OX - 15150, OY - 17175, 25, 75
COLS, ROWS = 1323, 1377

tiles, water_path, out = sys.argv[1:4]
xs = X0 + np.arange(COLS) * FINE
ys = Y0 + np.arange(ROWS) * FINE
px = ((LON + (xs - OX) / MLON) + 180) / 360 * 2**Z * 256
lat = np.radians(LAT + (ys - OY) / MLAT)
py = (1 - np.arcsinh(np.tan(lat)) / math.pi) / 2 * 2**Z * 256
tx0, ty0 = int(px.min() // 256), int(py.min() // 256)
tx1, ty1 = int(px.max() // 256), int(py.max() // 256)
mosaic = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
for ty in range(ty0, ty1 + 1):
    for tx in range(tx0, tx1 + 1):
        rgb = np.asarray(Image.open(f'{tiles}/{tx}_{ty}.png').convert('RGB')).astype(float)
        mosaic[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
gy, gx = np.meshgrid(py - ty0 * 256 - 0.5, px - tx0 * 256 - 0.5, indexing='ij')
raw = nd.map_coordinates(mosaic, [gy, gx], order=1, mode='nearest')
# спутник видит крыши и кроны: сначала опускаем к земле, потом сглаживаем
ground = nd.gaussian_filter(nd.percentile_filter(raw, 30, size=7), 3)

image = Image.new('L', (COLS, ROWS))
draw = ImageDraw.Draw(image)
for ring in json.load(open(water_path)):
    points = [((ring[i] - X0) / FINE, (ring[i + 1] - Y0) / FINE) for i in range(0, len(ring), 2)]
    if len(points) > 2:
        draw.polygon(points, fill=1, outline=1)
wet = np.asarray(image) > 0
joined, count = nd.label(nd.binary_closing(wet, iterations=2) | wet)
weight = nd.gaussian_filter(wet.astype(float), 8) + 1e-9
level = nd.gaussian_filter(np.where(wet, nd.minimum_filter(raw, 5), 0), 8) / weight
for i, box in enumerate(nd.find_objects(joined), 1):
    part = joined[box] == i
    if part.sum() * FINE**2 > 1.5e6:
        value = np.percentile(raw[box][part], 30)
        level[box][part] = value
        print('большой водоём', round(part.sum() * FINE**2 / 1e6, 1), 'км2, уровень', round(value, 1))
distance, (ny, nx) = nd.distance_transform_edt(~wet, return_indices=True)
water = level[ny, nx]
metres = distance * FINE
t = np.clip((metres - 60) / 240, 0, 1)
t = t * t * (3 - 2 * t)
ground = water + np.maximum(ground - water, 0) * t + (ground - water).clip(max=0) * np.clip((metres - 300) / 300, 0, 1)
smooth = np.clip((metres - 60) / 60, 0, 1)
ground = np.maximum(ground * (1 - smooth) + nd.gaussian_filter(ground, 2) * smooth, np.where(metres < 300, water, -999))
water = np.where(metres > 450, np.minimum(ground - 25, water), water)

def pack(grid):
    cells = np.round(grid[::3, ::3] * 100).astype(np.int32)
    return np.diff(cells, axis=1, prepend=0).astype('<i2').tobytes(), cells.shape
(a, shape), (b, _) = pack(ground), pack(water)
open(out, 'wb').write(a + b + struct.pack('<HHHxxii4s', shape[1], shape[0], COARSE, X0, Y0, b'HILL'))
print('сетка', shape, 'высоты', round(ground.min()), round(ground.max()))
gy, gx = np.gradient(ground, FINE)
centre = np.s_[560:810, 480:730]
print('центр: перепад', round(ground[centre].min()), round(ground[centre].max()), 'уклон медиана/95%', np.round(np.percentile(np.hypot(gx, gy)[centre] * 100, [50, 95]), 1))
shade = np.clip(128 + (gx + gy) * 1500, 0, 255) * 0.6 + (ground - ground.min()) / np.ptp(ground) * 100
Image.fromarray(np.flipud(np.where(wet, 0, shade)).astype('uint8')).save(out + '.png')
