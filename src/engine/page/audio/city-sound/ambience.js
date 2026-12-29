import { clamp } from '../../../shared/math/scalar.js';

/** постоянный фон города: погода, свой мотор, поток, трамвай, птицы, куранты */
export function createAmbience(audio, { now, glide, playTone, ringBell }) {
  let gullTimer = 5;
  let lastQuarter = -1;
  const playWeather = (surroundings, altitude) => {
    glide(audio.channels.wind.g, 0.05 + altitude * 0.5 + surroundings.water * 0.09 + Math.min(0.45, surroundings.speed * 0.006));
    audio.channels.wind.frequency.setTargetAtTime(260 + 140 * Math.sin(now() * 0.23) + altitude * 200, now(), 0.6);
    glide(audio.channels.rain.g, surroundings.rain * 0.05 * (1 - altitude * 0.5), 0.6);
    glide(audio.channels.rlow.g, surroundings.rain * (0.045 + 0.012 * Math.sin(now() * 0.6)), 0.6);
    glide(audio.channels.city.g, (0.18 + 0.3 * surroundings.road) * (1 - altitude * 0.6) * (surroundings.winter ? 0.6 : 1));
    glide(
      audio.channels.water.g,
      surroundings.water * (1 - altitude) * (0.1 + 0.05 * Math.sin(now() * 1.7) + 0.035 * Math.sin(now() * 2.9)),
    );
    glide(
      audio.channels.leaf.g,
      surroundings.winter
        ? 0
        : surroundings.green * (1 - altitude) * (0.05 + 0.022 * Math.sin(now() * 0.37) + 0.012 * Math.sin(now() * 0.9)),
      0.5,
    );
  };
  const createCarMotor = () => {
    const oscillator = audio.context.createOscillator();
    const filter = audio.context.createBiquadFilter();
    const gain = audio.context.createGain();
    oscillator.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    gain.gain.value = 0;
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    oscillator.start();
    audio.channels.carMotor = {
      frequency: oscillator.frequency,
      g: gain.gain,
    };
  };
  const playOwnEngine = (surroundings) => {
    const gearPhase = surroundings.car < 0 ? 0 : (surroundings.car % 9) / 9;
    glide(
      audio.channels.engine.g,
      surroundings.boat ? 0.35 + 0.07 * surroundings.speed : surroundings.car >= 0 ? 0.4 + 0.02 * surroundings.car : 0,
    );
    audio.channels.engine.frequency.setTargetAtTime(
      surroundings.car >= 0 ? 85 + gearPhase * 95 + surroundings.car * 3 : 70 + surroundings.speed * 11,
      now(),
      0.12,
    );
    if (!audio.channels.carMotor) {
      createCarMotor();
    }
    glide(audio.channels.carMotor.g, surroundings.car >= 0 ? 0.05 + 0.0012 * surroundings.car : 0);
    audio.channels.carMotor.frequency.setTargetAtTime(38 + gearPhase * 48 + Math.max(0, surroundings.car) * 0.7, now(), 0.1);
    if (surroundings.car > 4) {
      glide(audio.channels.railHiss.g, 0);
    }
  };
  const playTraffic = (cars) => {
    for (let i = 0; i < 4; i++) {
      const car = cars[i];
      if (!car) {
        glide(audio.carChannels[i].g, 0);
        continue;
      }
      glide(audio.carChannels[i].g, Math.min(0.24, (0.32 * (0.12 + car.speed / 13)) / (1 + (car.distance * car.distance) / 70)), 0.12);
      audio.carChannels[i].frequency.setTargetAtTime(260 + car.speed * 48, now(), 0.2);
      audio.carChannels[i].pan.setTargetAtTime(car.pan, now(), 0.1);
    }
  };
  const playTram = (tram) => {
    if (tram) {
      const volume = (1 / (1 + (tram.distance * tram.distance) / 260)) * Math.min(1, tram.speed / 8);
      glide(audio.channels.tram.g, volume * 0.95);
      glide(audio.channels.railHiss.g, volume * 0.035 * (1 + Math.sin(now() * 5)));
      audio.channels.tram.pan.setTargetAtTime(tram.pan, now(), 0.1);
      audio.channels.railHiss.pan.setTargetAtTime(tram.pan, now(), 0.1);
      audio.channels.tram.frequency.setTargetAtTime(120 + tram.speed * 22, now(), 0.2);
    } else {
      glide(audio.channels.tram.g, 0);
      glide(audio.channels.railHiss.g, 0);
    }
  };
  const chirp = (green) => {
    const pitch = 2600 + Math.random() * 2200;
    const pan = Math.random() * 1.6 - 0.8;
    const volume = 0.035 + 0.06 * green * Math.random();
    const chirpCount = (2 + Math.random() * 5) | 0;
    const variation = Math.random();
    for (let i = 0; i < chirpCount; i++) {
      setTimeout(
        () =>
          audio.isOn &&
          playTone(
            pitch * (1 + 0.12 * Math.sin(i * variation * 7)),
            0.07 + 0.05 * variation,
            volume,
            pan,
            'sine',
            pitch * (variation < 0.5 ? 1.35 : 0.78),
          ),
        i * (90 + 60 * variation),
      );
    }
  };
  const cryGulls = () => {
    const pan = Math.random() * 1.6 - 0.8;
    const cryCount = (2 + Math.random() * 3) | 0;
    for (let i = 0; i < cryCount; i++) {
      setTimeout(() => audio.isOn && playTone(1500 + Math.random() * 120, 0.24, 0.028, pan, 'sawtooth', 900), i * 290);
    }
  };
  /** куранты бьют каждые четверть часа, в полдень стреляет пушка */
  const strikeClock = (surroundings) => {
    const date = new Date();
    const quarter = date.getHours() * 4 + ((date.getMinutes() / 15) | 0);
    if (lastQuarter < 0) {
      lastQuarter = quarter;
    } else if (quarter != lastQuarter) {
      lastQuarter = quarter;
      const volume = 0.35 / (1 + surroundings.fort / 700);
      if (surroundings.fort < 4000) {
        const strikeCount = quarter % 4 ? 1 : (quarter / 4) % 12 || 12;
        for (let strikeIndex = 0; strikeIndex < strikeCount; strikeIndex++) {
          setTimeout(() => audio.isOn && ringBell(volume, 0, quarter % 4 ? 1.3 : 0.8), strikeIndex * 1900);
        }
      }
      if (quarter == 48) {
        surroundings.noon();
      }
    }
  };
  return function update(surroundings, dt) {
    if (!audio.context || !audio.isOn) {
      return;
    }
    surroundings = {
      listenerHeight: 0,
      water: 0,
      green: 0,
      road: 0,
      speed: 0,
      cars: [],
      fort: 10000,
      rain: 0,
      car: -1,
      ...surroundings,
    };
    const altitude = clamp(surroundings.listenerHeight / 250, 0, 1);
    playWeather(surroundings, altitude);
    playOwnEngine(surroundings);
    playTraffic(surroundings.cars);
    playTram(surroundings.tram);
    audio.nextSoundTimer -= dt;
    if (
      audio.nextSoundTimer < 0 &&
      ((audio.nextSoundTimer = 0.5 + (Math.random() * 3.2) / (surroundings.green + 0.12)),
      surroundings.green > 0.12 && !surroundings.winter && !surroundings.night && !(surroundings.rain > 0.3) && altitude < 0.3)
    ) {
      chirp(surroundings.green);
    }
    gullTimer -= dt;
    if (gullTimer < 0 && ((gullTimer = 5 + Math.random() * 13), surroundings.water > 0.45 && !surroundings.winter)) {
      cryGulls();
    }
    strikeClock(surroundings);
  };
}
