import { createCinematicScore } from '../audio/cinematic-score.js';

const bytes32 = (number) => [(number >>> 24) & 255, (number >>> 16) & 255, (number >>> 8) & 255, number & 255];

const bytes16 = (number) => [(number >>> 8) & 255, number & 255];

const asciiBytes = (text) => [...text].map((char) => char.charCodeAt(0));

const zeroBytes = (count) => Array(count).fill(0);

const mp4Box = (boxType, ...parts) => {
  const payload = parts.flat();
  return [...bytes32(payload.length + 8), ...asciiBytes(boxType), ...payload];
};

const IDENTITY_MATRIX_BYTES = [...bytes32(65536), ...zeroBytes(12), ...bytes32(65536), ...zeroBytes(12), ...bytes32(1073741824)];

/** собирает MP4 из готовых кадров и звука */
function muxMp4(video, audio) {
  const tracks = [video, audio].filter((track) => track && track.s.length);
  const trackSeconds = (track) => (track.s.length * track.u) / track.ts;
  const movieDuration = Math.round(Math.max(...tracks.map(trackSeconds)) * 1000);
  const chunks = [];
  for (const track of tracks) {
    track.per = Math.max(1, Math.round(track.ts / track.u));
    track.off = [];
  }
  for (let chunkIndex = 0; tracks.some((track) => chunkIndex * track.per < track.s.length); chunkIndex++) {
    for (const track of tracks) {
      if (chunkIndex * track.per < track.s.length) {
        chunks.push([track, chunkIndex]);
      }
    }
  }
  const buildHeader = (dataStart) => {
    let offset = dataStart;
    for (const track of tracks) {
      track.off = [];
    }
    for (const [track, chunkIndex] of chunks) {
      track.off.push(offset);
      for (let i = chunkIndex * track.per; i < Math.min(track.s.length, (chunkIndex + 1) * track.per); i++) {
        offset += track.s[i].d.length;
      }
    }
    const buildTrak = (track, trackIndex) => {
      const isVideo = track == video;
      const sampleCount = track.s.length;
      const movieTicks = Math.round(trackSeconds(track) * 1000);
      const fullChunks = Math.floor(sampleCount / track.per);
      const remainder = sampleCount - fullChunks * track.per;
      const chunkRuns = [];
      if (fullChunks) {
        chunkRuns.push([1, track.per]);
      }
      if (remainder) {
        chunkRuns.push([fullChunks + 1, remainder]);
      }
      let sampleEntry;
      if (isVideo) {
        sampleEntry = mp4Box(
          'avc1',
          zeroBytes(6),
          bytes16(1),
          zeroBytes(16),
          bytes16(track.w),
          bytes16(track.h),
          bytes32(4718592),
          bytes32(4718592),
          zeroBytes(4),
          bytes16(1),
          zeroBytes(32),
          bytes16(24),
          [255, 255],
          mp4Box('avcC', [...track.cfg]),
        );
      } else {
        const audioFields = [
          ...zeroBytes(6),
          ...bytes16(1),
          ...zeroBytes(8),
          ...bytes16(2),
          ...bytes16(16),
          ...zeroBytes(4),
          ...bytes32(3145728000),
        ];
        if (track.opus) {
          const config = track.cfg;
          const preSkip = config && config.length > 11 ? config[10] | (config[11] << 8) : 312;
          sampleEntry = mp4Box('Opus', audioFields, mp4Box('dOps', [0, 2], bytes16(preSkip), bytes32(48000), [0, 0, 0]));
        } else {
          const audioConfig = [...track.cfg];
          const decoderDescriptor = [
            4,
            15 + audioConfig.length,
            64,
            21,
            0,
            0,
            0,
            ...bytes32(192000),
            ...bytes32(192000),
            5,
            audioConfig.length,
            ...audioConfig,
          ];
          sampleEntry = mp4Box(
            'mp4a',
            audioFields,
            mp4Box('esds', zeroBytes(4), [3, 3 + decoderDescriptor.length + 3, 0, 1, 0], decoderDescriptor, [6, 1, 2]),
          );
        }
      }
      const sampleTables = [
        mp4Box('stsd', zeroBytes(4), bytes32(1), sampleEntry),
        mp4Box('stts', zeroBytes(4), bytes32(1), bytes32(sampleCount), bytes32(track.u)),
      ];
      if (isVideo) {
        const keyframes = [];
        track.s.forEach((sample, i) => sample.k && keyframes.push(i + 1));
        sampleTables.push(mp4Box('stss', zeroBytes(4), bytes32(keyframes.length), keyframes.flatMap(bytes32)));
      }
      sampleTables.push(
        mp4Box(
          'stsc',
          zeroBytes(4),
          bytes32(chunkRuns.length),
          chunkRuns.flatMap(([firstChunk, perChunk]) => [...bytes32(firstChunk), ...bytes32(perChunk), ...bytes32(1)]),
        ),
        mp4Box(
          'stsz',
          zeroBytes(8),
          bytes32(sampleCount),
          track.s.flatMap((sample) => bytes32(sample.d.length)),
        ),
        mp4Box('stco', zeroBytes(4), bytes32(track.off.length), track.off.flatMap(bytes32)),
      );
      return mp4Box(
        'trak',
        mp4Box(
          'tkhd',
          [0, 0, 0, 3],
          zeroBytes(8),
          bytes32(trackIndex + 1),
          zeroBytes(4),
          bytes32(movieTicks),
          zeroBytes(8),
          zeroBytes(4),
          isVideo ? zeroBytes(2) : [1, 0],
          zeroBytes(2),
          IDENTITY_MATRIX_BYTES,
          bytes32(isVideo ? track.w * 65536 : 0),
          bytes32(isVideo ? track.h * 65536 : 0),
        ),
        mp4Box(
          'mdia',
          mp4Box('mdhd', zeroBytes(12), bytes32(track.ts), bytes32(sampleCount * track.u), [85, 196, 0, 0]),
          mp4Box('hdlr', zeroBytes(8), asciiBytes(isVideo ? 'vide' : 'soun'), zeroBytes(12), [0]),
          mp4Box(
            'minf',
            isVideo ? mp4Box('vmhd', [0, 0, 0, 1], zeroBytes(8)) : mp4Box('smhd', zeroBytes(8)),
            mp4Box('dinf', mp4Box('dref', zeroBytes(4), bytes32(1), mp4Box('url ', [0, 0, 0, 1]))),
            mp4Box('stbl', ...sampleTables),
          ),
        ),
      );
    };
    return [
      ...mp4Box('ftyp', asciiBytes('isom'), bytes32(512), asciiBytes('isomiso2avc1mp41')),
      ...mp4Box(
        'moov',
        mp4Box(
          'mvhd',
          zeroBytes(12),
          bytes32(1000),
          bytes32(movieDuration),
          bytes32(65536),
          [1, 0],
          zeroBytes(10),
          IDENTITY_MATRIX_BYTES,
          zeroBytes(24),
          bytes32(tracks.length + 1),
        ),
        ...tracks.map(buildTrak),
      ),
    ];
  };
  let mediaBytes = 8;
  for (const track of tracks) {
    for (const sample of track.s) {
      mediaBytes += sample.d.length;
    }
  }
  const headerSize = buildHeader(0).length;
  const header = buildHeader(headerSize + 8);
  const parts = [new Uint8Array(header), new Uint8Array([...bytes32(mediaBytes), ...asciiBytes('mdat')])];
  for (const [track, chunkIndex] of chunks) {
    for (let i = chunkIndex * track.per; i < Math.min(track.s.length, (chunkIndex + 1) * track.per); i++) {
      parts.push(track.s[i].d);
    }
  }
  return new Blob(parts, {
    type: 'video/mp4',
  });
}

const VIDEO_FPS = 30;

/** запись ролика: покадрово через WebCodecs или MediaRecorder */
export function createVideoRecorder(host) {
  const recorder = {
    on: false,
    tall: false,
    t0: 0,
  };
  let canvas;
  let context;
  let mediaRecorder;
  let recordedParts;
  let audioDestination;
  let titleAlpha = 0;
  let titleText = '';
  let mimeType = '';
  let stream;
  let encoderConfigs = null;
  let videoEncoder;
  let videoSamples;
  let videoDescription;
  let frameCount = 0;
  let encoderError;
  let startClock = 0;
  recorder.can = () => typeof MediaRecorder < 'u' && !!HTMLCanvasElement.prototype.captureStream;
  recorder.prep = async (isTall) => {
    recorder.pr = false;
    encoderConfigs = null;
    try {
      if (typeof VideoEncoder < 'u' && typeof AudioEncoder < 'u' && typeof OfflineAudioContext < 'u') {
        let audioConfig = null;
        for (const codec of ['mp4a.40.2', 'opus']) {
          const candidate = {
            codec,
            sampleRate: 48000,
            numberOfChannels: 2,
            bitrate: 192000,
          };
          if ((await AudioEncoder.isConfigSupported(candidate).catch(() => ({}))).supported) {
            audioConfig = candidate;
            break;
          }
        }
        const configs = {
          au: audioConfig,
          v: {},
        };
        for (const [longSide, shortSide, bitrate] of [
          [1920, 1080, 10000000],
          [1280, 720, 6000000],
        ]) {
          for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
            const candidate = {
              codec,
              width: isTall ? shortSide : longSide,
              height: isTall ? longSide : shortSide,
              bitrate,
              framerate: VIDEO_FPS,
              avc: {
                format: 'avc',
              },
            };
            if ((await VideoEncoder.isConfigSupported(candidate).catch(() => ({}))).supported) {
              configs.v[longSide] = candidate;
              break;
            }
          }
        }
        if (audioConfig && (configs.v[1920] || configs.v[1280])) {
          encoderConfigs = configs;
        }
      }
    } catch {}
    recorder.pr = true;
  };
  recorder.has = () => !!encoderConfigs;
  recorder.next = () => {
    recorder.go = !recorder.hold && videoEncoder && videoEncoder.encodeQueueSize < 6 && !encoderError;
    return (recorder.d = recorder.go ? 1 / VIDEO_FPS : 0);
  };
  recorder.time = () => frameCount / VIDEO_FPS;
  recorder.clock = () => startClock + frameCount / VIDEO_FPS;
  recorder.cut = (milliseconds) => {
    recorder.x0 = frameCount / VIDEO_FPS;
    recorder.xl = milliseconds / 1000;
  };
  const downloadVideo = (blob, extension) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Петербург.' + extension;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    recorder.size = blob.size;
    host.done(blob.size);
  };
  const finishOffline = async (cues) => {
    const encoder = videoEncoder;
    const samples = videoSamples;
    const seconds = frameCount / VIDEO_FPS;
    const configs = encoderConfigs;
    const width = canvas.width;
    const height = canvas.height;
    videoEncoder = null;
    canvas = context = null;
    if (seconds < 4 || encoderError) {
      try {
        encoder.close();
      } catch {}
      if (encoderError) {
        host.fail();
      }
      return;
    }
    host.busy();
    try {
      await encoder.flush();
      encoder.close();
      const audioContext = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000);
      createCinematicScore(audioContext, audioContext.destination).all(cues || [], seconds);
      const mix = await audioContext.startRendering();
      const audioSamples = [];
      let peak = 0.05;
      for (const channel of [0, 1]) {
        const channelSamples = mix.getChannelData(channel);
        for (let i = 0; i < channelSamples.length; i++) {
          peak = Math.max(peak, Math.abs(channelSamples[i]));
        }
      }
      const gain = 0.79 / peak;
      let audioDescription = null;
      let audioError;
      const audioEncoder = new AudioEncoder({
        output: (chunk, metadata) => {
          const bytes = new Uint8Array(chunk.byteLength);
          chunk.copyTo(bytes);
          audioSamples.push({
            d: bytes,
            t: chunk.timestamp,
          });
          if (metadata && metadata.decoderConfig && metadata.decoderConfig.description) {
            audioDescription = copyBytes(metadata.decoderConfig.description);
          }
        },
        error: (error) => (audioError = error),
      });
      audioEncoder.configure(configs.au);
      for (let offset = 0; offset < mix.length; offset += 4800) {
        const frames = Math.min(4800, mix.length - offset);
        const planar = new Float32Array(frames * 2);
        planar.set(mix.getChannelData(0).subarray(offset, offset + frames));
        planar.set(mix.getChannelData(1).subarray(offset, offset + frames), frames);
        for (let i = 0; i < planar.length; i++) {
          planar[i] *= gain;
        }
        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate: 48000,
          numberOfFrames: frames,
          numberOfChannels: 2,
          timestamp: Math.round(offset / 0.048),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();
      audioEncoder.close();
      if (audioError) {
        throw audioError;
      }
      const isOpus = configs.au.codec == 'opus';
      downloadVideo(
        muxMp4(
          {
            s: samples,
            cfg: videoDescription,
            u: 1,
            ts: VIDEO_FPS,
            w: width,
            h: height,
          },
          {
            s: audioSamples,
            cfg: audioDescription,
            opus: isOpus,
            u: isOpus ? 960 : 1024,
            ts: 48000,
          },
        ),
        'mp4',
      );
    } catch (error) {
      console.warn(error);
      host.fail();
    }
  };
  const copyBytes = (source) =>
    new Uint8Array(
      source instanceof ArrayBuffer ? source.slice(0) : source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength),
    );
  recorder.start = (isTall) => {
    if (recorder.on || (!encoderConfigs && !recorder.can())) {
      return false;
    }
    recorder.tall = isTall;
    host.frame(isTall ? 9 / 16 : 16 / 9);
    const sourceCanvas = host.canvas();
    const isLarge = Math.max(sourceCanvas.width, sourceCanvas.height) > 1500;
    const longSide = isLarge ? 1920 : 1280;
    const shortSide = isLarge ? 1080 : 720;
    canvas = document.createElement('canvas');
    canvas.width = isTall ? shortSide : longSide;
    canvas.height = isTall ? longSide : shortSide;
    context = canvas.getContext('2d', {
      alpha: false,
    });
    recorder.fix = !!encoderConfigs;
    recorder.hold = false;
    recorder.x0 = -9;
    if (encoderConfigs) {
      const config = encoderConfigs.v[longSide] || encoderConfigs.v[1920] || encoderConfigs.v[1280];
      canvas.width = config.width;
      canvas.height = config.height;
      videoSamples = [];
      videoDescription = null;
      frameCount = 0;
      encoderError = null;
      startClock = host.now();
      recorder.d = 0;
      recorder.go = false;
      videoEncoder = new VideoEncoder({
        output: (chunk, metadata) => {
          const bytes = new Uint8Array(chunk.byteLength);
          chunk.copyTo(bytes);
          videoSamples.push({
            d: bytes,
            k: chunk.type == 'key',
          });
          if (metadata && metadata.decoderConfig && metadata.decoderConfig.description) {
            videoDescription = copyBytes(metadata.decoderConfig.description);
          }
        },
        error: (error) => (encoderError = error),
      });
      videoEncoder.configure(config);
      titleAlpha = 0;
      titleText = '';
      recorder.on = true;
      recorder.t0 = performance.now();
      return true;
    }
    mimeType = [
      'video/mp4;codecs=avc1.640028,mp4a.40.2',
      'video/mp4;codecs=avc1.42E01F,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      host.frame(0);
      return false;
    }
    stream = canvas.captureStream(60);
    const audioContext = host.ac();
    if (audioContext && host.out()) {
      audioDestination = audioContext.createMediaStreamDestination();
      host.out().connect(audioDestination);
      stream.addTrack(audioDestination.stream.getAudioTracks()[0]);
    }
    recordedParts = [];
    mediaRecorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: isLarge ? 16000000 : 9000000,
      audioBitsPerSecond: 192000,
    });
    mediaRecorder.ondataavailable = (blobEvent) => blobEvent.data.size && recordedParts.push(blobEvent.data);
    mediaRecorder.onstop = () => {
      const seconds = (performance.now() - recorder.t0) / 1000;
      stream.getTracks().forEach((track) => track.stop());
      if (audioDestination) {
        try {
          host.out().disconnect(audioDestination);
        } catch {}
        audioDestination = null;
      }
      if (seconds > 4) {
        downloadVideo(
          new Blob(recordedParts, {
            type: mimeType.split(';')[0],
          }),
          /mp4/.test(mimeType) ? 'mp4' : 'webm',
        );
      }
      recordedParts = [];
      canvas = context = null;
    };
    titleAlpha = 0;
    titleText = '';
    recorder.on = true;
    recorder.t0 = performance.now();
    mediaRecorder.start(1000);
    return true;
  };
  recorder.stop = (cues) => {
    if (recorder.on) {
      recorder.on = false;
      host.frame(0);
      if (recorder.fix) {
        finishOffline(cues);
        return;
      }
      if (mediaRecorder.state != 'inactive') {
        mediaRecorder.stop();
      }
    }
  };
  const drawCover = (source) => {
    const scale = Math.max(canvas.width / source.width, canvas.height / source.height);
    const width = source.width * scale;
    const height = source.height * scale;
    context.drawImage(source, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  };
  recorder.draw = (title, hideCorner) => {
    if (!recorder.on || (recorder.fix && !recorder.go)) {
      return;
    }
    const sourceCanvas = host.canvas();
    const overlayCanvas = host.snap();
    const width = canvas.width;
    const height = canvas.height;
    const unit = Math.min(width, height) / 1080;
    context.globalAlpha = 1;
    drawCover(sourceCanvas);
    const overlayAlpha = recorder.fix
      ? (overlayCanvas &&
          overlayCanvas.width > 8 &&
          frameCount > 30 &&
          Math.max(0, 1 - (frameCount / VIDEO_FPS - recorder.x0) / recorder.xl)) ||
        0
      : overlayCanvas && overlayCanvas.width > 8 && performance.now() - recorder.t0 > 1500
        ? +getComputedStyle(overlayCanvas).opacity
        : 0;
    if (overlayAlpha > 0.01) {
      context.globalAlpha = overlayAlpha;
      drawCover(overlayCanvas);
      context.globalAlpha = 1;
    }
    if (title) {
      titleText = title;
    }
    titleAlpha += ((title ? 1 : 0) - titleAlpha) * (recorder.fix ? 0.12 : 0.06);
    const fontFamily = getComputedStyle(document.body).fontFamily;
    context.textAlign = 'center';
    context.fillStyle = '#fff';
    context.shadowColor = 'rgba(0,0,0,.45)';
    context.shadowBlur = 26 * unit;
    if (titleAlpha > 0.01) {
      context.globalAlpha = titleAlpha;
      context.font = `800 ${(recorder.tall ? 150 : 170) * unit}px ${fontFamily}`;
      context.fillText(titleText, width / 2, height * 0.5);
      if (hideCorner) {
        context.font = `600 ${44 * unit}px ${fontFamily}`;
        0;
      }
    }
    if (!hideCorner) {
      context.globalAlpha = 0.8;
      context.font = `600 ${26 * unit}px ${fontFamily}`;
      context.textAlign = 'left';
      0;
    }
    context.shadowBlur = 0;
    context.globalAlpha = 1;
    if (recorder.fix) {
      const frame = new VideoFrame(canvas, {
        timestamp: Math.round((frameCount * 1000000) / VIDEO_FPS),
        duration: Math.round(1000000 / VIDEO_FPS),
      });
      videoEncoder.encode(frame, {
        keyFrame: frameCount % 60 == 0,
      });
      frame.close();
      frameCount++;
    }
  };
  return recorder;
}
