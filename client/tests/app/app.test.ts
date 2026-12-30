import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { load } from '../support/load.ts';
import { createWorld } from '../support/world.ts';

const PAGE = '<canvas id="c"></canvas><button id="go"></button><button id="bfull" hidden></button><button id="fresh" hidden></button><button id="install" hidden></button>';

const settle = () => new Promise((done) => setImmediate(done));

const createPage = ({ ownWindow = false, playing = false, latest = 'old' } = {}) => {
  createWorld({ html: PAGE });
  const calls: string[] = [];
  window.matchMedia = (query) => ({ matches: query.includes('pointer:fine') || (query.includes('browser') && !ownWindow) }) as MediaQueryList;
  document.documentElement.dataset.build = 'old';
  document.body.classList.toggle('play', playing);
  Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
  document.documentElement.requestFullscreen = async () => void calls.push('fullscreen');
  globalThis.fetch = (async () => ({ ok: true, json: async () => ({ build: latest }) })) as unknown as typeof fetch;
  globalThis.location = { reload: () => void calls.push('reload') } as unknown as Location & string;
  const find = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const start = async () => {
    const { startApp } = await load('src/app/index.ts');
    startApp({ battling: false, say: () => calls.push('say'), enterAtOnce: () => calls.push('at once') });
  };
  const comeBack = async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
  };
  const close = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { calls, find, start, comeBack, close };
};

test('Close_WhilePlaying_AsksFirst', async () => {
  // Arrange
  const page = createPage({ playing: true });
  await page.start();

  // Act
  const asked = page.close();

  // Assert
  assert.equal(asked, true);
});

test('Close_OnStartScreen_DoesNotAsk', async () => {
  // Arrange
  const page = createPage();
  await page.start();

  // Act
  const asked = page.close();

  // Assert
  assert.equal(asked, false);
});

test('Update_OnStartScreen_ReloadsByItself', async () => {
  // Arrange
  const page = createPage({ latest: 'new' });
  await page.start();

  // Act
  await page.comeBack();

  // Assert
  assert.deepEqual(page.calls, ['reload']);
});

test('Update_WhilePlaying_OffersButtonAndLeavesWithoutQuestion', async () => {
  // Arrange
  const page = createPage({ playing: true, latest: 'new' });
  await page.start();
  await page.comeBack();
  const offered = !page.find('fresh').hidden;

  // Act
  page.find('fresh').click();

  // Assert
  assert.equal(offered, true);
  assert.deepEqual(page.calls, ['say', 'at once', 'reload']);
  assert.equal(page.close(), false);
});

test('Update_SameBuild_StaysQuiet', async () => {
  // Arrange
  const page = createPage({ playing: true });
  await page.start();

  // Act
  await page.comeBack();

  // Assert
  assert.deepEqual(page.calls, []);
  assert.equal(page.find('fresh').hidden, true);
});

test('Install_BrowserOffers_ShowsButtonOnlyInTab', async () => {
  for (const ownWindow of [false, true]) {
    // Arrange
    const page = createPage({ ownWindow });
    await page.start();

    // Act
    window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true }));

    // Assert
    assert.equal(page.find('install').hidden, ownWindow);
  }
});

test('Fullscreen_MenuButton_Enters', async () => {
  // Arrange
  const page = createPage();
  await page.start();

  // Act
  page.find('bfull').click();

  // Assert
  assert.deepEqual(page.calls, ['fullscreen']);
});

test('Manifest_Icons_AllExist', () => {
  // Arrange
  const folder = new URL('../../page/', import.meta.url);
  const { icons } = JSON.parse(readFileSync(new URL('manifest.webmanifest', folder), 'utf8')) as { icons: { src: string; sizes: string }[] };

  // Act
  const widths = icons.map(({ src }) => `${readFileSync(new URL(src, folder)).readUInt32BE(16)}`);

  // Assert
  assert.deepEqual(widths, icons.map(({ sizes }) => sizes.split('x')[0]));
});
