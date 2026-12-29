/** мотор катера и куранты; записи места лежат в scape.js, машин и трамваев в traffic-voices.js */
export function createAmbience(audio, { now, glide }, strike) {
  let lastQuarter = -1;
  const playBoatEngine = ({ boat, speed }) => {
    glide(audio.channels.engine.g, boat ? 0.35 + 0.07 * speed : 0);
    audio.channels.engine.frequency.setTargetAtTime(70 + speed * 11, now(), 0.12);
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
          setTimeout(() => audio.isOn && strike(volume, quarter % 4 ? 1.25 : 1), strikeIndex * 2600);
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
      speed: 0,
      fort: 10000,
      ...surroundings,
    };
    playBoatEngine(surroundings);
    strikeClock(surroundings);
  };
}
