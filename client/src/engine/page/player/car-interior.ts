export const { sin, cos, abs, min, max, PI, sqrt } = Math;

export const DRIVER_EYE = [-0.36, 1.165, 0.32];

export const STEERING_WHEEL_MOUNT = [-0.36, 0.8, -0.075, 0.45];

export const INSTRUMENT_PANEL_MOUNT = [-0.36, 0.888, -0.425, 0.3];

export const GAUGE_LAYOUT = [
  [-0.118, 0, 0.066],
  [0.118, 0, 0.066],
  [0, 0.035, 0.027],
  [0, -0.036, 0.027],
];

export const REAR_MIRROR_POSITION = [0, 1.238, -0.21];

export const WIPER_PIVOTS = [
  [-0.3, 0.913, -0.7],
  [0.2, 0.913, -0.7],
];

export const WINDSHIELD_TILT = 0.875;

export const DASHBOARD_ATLAS: Record<string, number[]> = {
  speedometer: [0, 0, 256, 256],
  tachometer: [256, 0, 256, 256],
  fuelGauge: [512, 0, 128, 128],
  temperatureGauge: [640, 0, 128, 128],
  clock: [768, 0, 128, 128],
  voltmeter: [896, 0, 128, 128],
  radio: [0, 256, 384, 128],
  heaterPanel: [384, 256, 384, 128],
  stickyNote: [768, 128, 256, 192],
  switches: [512, 128, 256, 64],
  badge: [512, 192, 256, 64],
  airVent: [768, 320, 256, 96],
  gearKnob: [0, 384, 128, 128],
};

/** готовая картинка приборов */
export interface DashboardAtlas {
  data: Uint8Array;
  w: number;
  h: number;
}

/** рисует атлас приборов Жигулей на canvas */
export function* drawDashboardAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d', {
    willReadFrequently: true,
  })!;
  context.fillStyle = '#0b0b0c';
  context.fillRect(0, 0, 1024, 512);
  const fontFamily = '"Arial Narrow",Arial,sans-serif';
  const drawRegion = (region: string, draw: (width: number, height: number) => void) => {
    const [x, y, width, height] = DASHBOARD_ATLAS[region];
    context.save();
    context.beginPath();
    context.rect(x, y, width, height);
    context.clip();
    context.translate(x, y);
    draw(width, height);
    context.restore();
  };
  const drawText = (text: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center', style = '') => {
    context.fillStyle = color;
    context.font = style + ' ' + size + 'px ' + fontFamily;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(text, x, y);
  };
  const drawDial = (tickCount: number, majorEvery: number, labelFor: (tick: number) => number | string, labelSize: number, redFrom?: number) => {
    context.translate(128, 128);
    for (let i = 0; i <= tickCount; i++) {
      const angle = -2.25 + (4.5 * i) / tickCount;
      const isMajor = i % majorEvery == 0;
      const dirX = sin(angle);
      const dirY = -cos(angle);
      context.strokeStyle = redFrom && i >= redFrom ? '#ff4a2c' : '#f4f4ea';
      context.lineWidth = isMajor ? 5 : 2.4;
      context.beginPath();
      context.moveTo(dirX * 118, dirY * 118);
      context.lineTo(dirX * (isMajor ? 97 : 106), dirY * (isMajor ? 97 : 106));
      context.stroke();
      if (isMajor) {
        drawText(labelFor(i) as string, dirX * 77, dirY * 77, labelSize, redFrom && i >= redFrom ? '#ff6a4c' : '#f6f6ee', 'center', '700');
      }
    }
  };
  yield;
  drawRegion('speedometer', () => {
    drawDial(36, 4, (i: number) => i * 5, 25);
    drawText('км/ч', 0, 46, 20);
    context.fillStyle = '#e9e9e0';
    context.fillRect(-42, 62, 84, 22);
    drawText('052 703', 0, 74, 20, '#141414', 'center', '700');
  });
  yield;
  drawRegion('tachometer', () => {
    drawDial(32, 4, (i: number) => i / 4, 30, 26);
    drawText('об/мин', 0, 44, 17);
    drawText('x1000', 0, 64, 17);
  });
  const drawSmallGauge = (lowLabel: string, highLabel: string, kind: string) => (_size: number) => {
    context.translate(64, 70);
    context.lineWidth = 5;
    context.strokeStyle = '#f4f4ea';
    context.beginPath();
    context.arc(0, 0, 48, PI * 1.1, PI * 1.9);
    context.stroke();
    context.strokeStyle = '#ff4a2c';
    context.beginPath();
    if (kind == 't') {
      context.arc(0, 0, 48, PI * 1.75, PI * 1.9);
    } else {
      context.arc(0, 0, 48, PI * 1.1, PI * 1.2);
    }
    context.stroke();
    drawText(lowLabel, -40, 8, 18, '#fff', 'center', '700');
    drawText(highLabel, 40, 8, 18, '#fff', 'center', '700');
    drawText(kind == 't' ? '°C' : kind == 'v' ? 'V' : 'бенз.', 0, 34, kind == 'f' ? 16 : 20);
  };
  yield;
  drawRegion('fuelGauge', drawSmallGauge('0', '1', 'f'));
  drawRegion('temperatureGauge', drawSmallGauge('50', '115', 't'));
  drawRegion('voltmeter', drawSmallGauge('8', '16', 'v'));
  yield;
  drawRegion('clock', () => {
    context.translate(64, 64);
    for (let i = 0; i < 12; i++) {
      context.save();
      context.rotate((i * PI) / 6);
      context.fillStyle = '#fff';
      context.fillRect(-2.5, -56, 5, i % 3 ? 9 : 16);
      context.restore();
    }
    const now = new Date();
    const hours = (now.getHours() % 12) + now.getMinutes() / 60;
    for (const [angle, handLength, handWidth] of [
      [(hours / 12) * 2 * PI, 30, 6],
      [(now.getMinutes() / 60) * 2 * PI, 46, 4],
    ]) {
      context.save();
      context.rotate(angle);
      context.fillStyle = '#fff';
      context.fillRect(-handWidth / 2, -handLength, handWidth, handLength + 6);
      context.restore();
    }
  });
  yield;
  drawRegion('radio', (width: number, height: number) => {
    context.fillStyle = '#19191b';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#26302a';
    context.fillRect(70, 16, 244, 50);
    context.strokeStyle = '#cfe8d8';
    context.lineWidth = 2;
    for (let i = 0; i < 25; i++) {
      context.beginPath();
      context.moveTo(82 + i * 9.2, 60);
      context.lineTo(82 + i * 9.2, i % 4 ? 54 : 47);
      context.stroke();
    }
    ['64', '70', '76', '88', '100', '108'].forEach((frequency, i) => drawText(frequency, 88 + i * 42, 32, 17, '#e9fff2', 'center', '700'));
    context.fillStyle = '#ff5a30';
    context.fillRect(214, 18, 4, 46);
    for (let i = 0; i < 5; i++) {
      context.fillStyle = '#39393d';
      context.fillRect(74 + i * 48, 80, 42, 30);
      context.fillStyle = '#d6d6d0';
      context.fillRect(74 + i * 48, 80, 42, 3);
      drawText(['ДВ', 'СВ', 'УКВ', '1', '2'][i], 95 + i * 48, 98, 16, '#f0f0ea');
    }
    for (const x of [35, 349]) {
      context.fillStyle = '#8d8d90';
      context.beginPath();
      context.arc(x, 64, 27, 0, 7);
      context.fill();
      context.fillStyle = '#202022';
      context.beginPath();
      context.arc(x, 64, 21, 0, 7);
      context.fill();
      context.fillStyle = '#e8e8e4';
      context.fillRect(x - 1.5, 45, 3, 12);
    }
  });
  yield;
  drawRegion('heaterPanel', (width: number, height: number) => {
    context.fillStyle = '#161618';
    context.fillRect(0, 0, width, height);
    [
      ['#e8472c', '#4a86e8'],
      ['#ddd', '#666'],
      ['#ddd', '#666'],
    ].forEach((colors, row) => {
      const y = 26 + row * 38;
      const gradient = context.createLinearGradient(60, 0, 320, 0);
      gradient.addColorStop(0, colors[1]);
      gradient.addColorStop(1, colors[0]);
      context.fillStyle = '#050505';
      context.fillRect(54, y - 7, 272, 14);
      context.fillStyle = gradient;
      context.fillRect(60, y - 13, 260, 3);
      context.fillStyle = '#d8d8d4';
      context.fillRect(120 + row * 70, y - 13, 15, 26);
    });
    drawText('хол', 30, 26, 16);
    drawText('тепл', 352, 26, 16);
    drawText('стекло', 30, 64, 13);
    drawText('ноги', 352, 64, 14);
    drawText('0', 34, 102, 17);
    drawText('3', 350, 102, 17);
  });
  yield;
  drawRegion('stickyNote', (width: number, height: number) => {
    context.fillStyle = '#f3e06a';
    context.fillRect(0, 0, width, height);
    context.fillStyle = 'rgba(0,0,0,.06)';
    context.fillRect(0, 0, width, 30);
    const writeNote = (text: string, y: number, size = 27) => {
      context.fillStyle = '#23356e';
      context.font = 'italic 700 ' + size + 'px "Segoe Print","Comic Sans MS",cursive';
      context.textAlign = 'left';
      context.fillText(text, 18, y);
    };
    writeNote('Мосты!', 36, 33);
    writeNote('Дворц.  1:10', 78);
    writeNote('Троицк. 1:20', 114);
    writeNote('Литейн. 1:40', 150);
    writeNote('не опоздать', 182, 20);
  });
  yield;
  drawRegion('switches', (width: number, height: number) => {
    context.fillStyle = '#0e0e10';
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 4; i++) {
      context.fillStyle = '#2b2b2f';
      context.fillRect(6 + i * 64, 6, 52, 52);
      context.fillStyle = '#3c3c42';
      context.fillRect(6 + i * 64, 6, 52, 18);
      context.strokeStyle = '#eee';
      context.lineWidth = 2.5;
      const x = 32 + i * 64;
      const y = 40;
      context.beginPath();
      if (i == 0) {
        context.arc(x - 4, y, 8, -1.57, 1.57);
        for (const offset of [-6, 0, 6]) {
          context.moveTo(x + 8, y + offset);
          context.lineTo(x + 17, y + offset);
        }
      } else if (i == 1) {
        context.moveTo(x - 13, y + 8);
        context.lineTo(x + 9, y - 9);
        context.moveTo(x + 14, y + 8);
        context.arc(x, y + 10, 15, -0.2, -2.9, 1 as unknown as boolean);
      } else if (i == 2) {
        for (const offset of [-9, 0, 9]) {
          context.moveTo(x + offset, y + 9);
          context.quadraticCurveTo(x + offset + 6, y + 3, x + offset, y);
          context.quadraticCurveTo(x + offset - 6, y - 4, x + offset, y - 9);
        }
      } else {
        context.moveTo(x, y - 11);
        context.lineTo(x + 13, y + 9);
        context.lineTo(x - 13, y + 9);
        context.closePath();
      }
      context.stroke();
    }
  });
  yield;
  drawRegion('badge', (width: number, height: number) => {
    context.fillStyle = '#1b1b1d';
    context.fillRect(0, 0, width, height);
    drawText('Жигули', width / 2, height / 2 + 2, 44, '#d9d9d4', 'center', 'italic 700');
  });
  yield;
  drawRegion('airVent', (width: number, height: number) => {
    context.fillStyle = '#060607';
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 6; i++) {
      context.fillStyle = '#2f2f33';
      context.fillRect(6, 6 + i * 15, width - 12, 8);
      context.fillStyle = '#4a4a50';
      context.fillRect(6, 6 + i * 15, width - 12, 2);
    }
    context.fillStyle = '#55555a';
    context.fillRect(width / 2 - 9, 36, 18, 24);
  });
  yield;
  drawRegion('gearKnob', (width, height) => {
    context.translate(64, 64);
    context.fillStyle = '#17171a';
    context.beginPath();
    context.arc(0, 0, 62, 0, 7);
    context.fill();
    context.strokeStyle = '#ddd';
    context.lineWidth = 4;
    for (const [x, label] of [
      [-34, '1'],
      [0, '2'],
      [34, '3'],
    ] as [number, string][]) {
      context.beginPath();
      context.moveTo(x, -22);
      context.lineTo(x, 22);
      context.stroke();
      drawText(label, x - 9, -32, 17);
    }
    context.beginPath();
    context.moveTo(-34, 0);
    context.lineTo(34, 0);
    context.stroke();
    for (const [x, label] of [
      [-34, '4'],
      [0, '5'],
    ] as [number, string][]) {
      drawText(label, x + 10, 34, 17);
    }
  });
  yield;
  const pixels = context.getImageData(0, 0, 1024, 512).data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!(i & 262143)) {
      yield;
    }
    const x = (i / 4) % 1024;
    const y = (i / 4 / 1024) | 0;
    const brightness = max(pixels[i], pixels[i + 1], pixels[i + 2]);
    pixels[i + 3] =
      x >= 768 && y >= 128 && y < 320
        ? 2
        : max(
            2,
            brightness *
              ((x >= 0 && y >= 384 && x < 128) || (y >= 320 && x >= 768) || (y >= 192 && y < 256 && x >= 512 && x < 768) ? 0.12 : 1),
          );
  }
  return {
    data: new Uint8Array(pixels.buffer),
    w: 1024,
    h: 512,
  };
}
