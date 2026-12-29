import { clamp } from '../../../shared/math/scalar.js';

/** постоянный фон синтезом: погода, свой мотор, куранты; живые записи места лежат в scape.js, машин и трамваев в traffic-voices.js */
export function createAmbience(audio, { now, glide, ringBell }) {
  let lastQuarter = -1;
  const playWeather = (surroundings, altitude) => {
    glide(audio.channels.wind.g, altitude * 0.55 + Math.min(0.45, surroundings.speed * 0.006));
    audio.channels.wind.frequency.setTargetAtTime(260 + 140 * Math.sin(now() * 0.23) + altitude * 200, now(), 0.6);
    glide(audio.channels.rain.g, surroundings.rain * 0.05 * (1 - altitude * 0.5), 0.6);
    glide(audio.channels.rlow.g, surroundings.rain * (0.045 + 0.012 * Math.sin(now() * 0.6)), 0.6);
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
    gain.connect(audio.city);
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
  return function update(surroundings) {
    if (!audio.context || !audio.isOn) {
      return;
    }
    surroundings = {
      listenerHeight: 0,
      water: 0,
      green: 0,
      road: 0,
      speed: 0,
      fort: 10000,
      rain: 0,
      car: -1,
      ...surroundings,
    };
    const altitude = clamp(surroundings.listenerHeight / 250, 0, 1);
    playWeather(surroundings, altitude);
    playOwnEngine(surroundings);
    strikeClock(surroundings);
  };
}
