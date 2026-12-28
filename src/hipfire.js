(() => {
  const CONES = {
    pistol: { stand: 0.034, move: 0.024, air: 0.05, shot: 0.012, limit: 0.036, calm: 5 },
    rifle: { stand: 0.045, move: 0.034, air: 0.06, shot: 0.0075, limit: 0.045, calm: 4.5 },
    shotgun: { stand: 0.07, move: 0.022, air: 0.035, shot: 0.03, limit: 0.03, calm: 3 },
  };
  const WALK_SPEED = 4.2;
  const FASTEST = 1.5;

  const STYLE = `#aim{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none}
    #aim i{position:absolute;left:-1px;top:-6px;width:2px;height:12px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.4);transform:rotate(var(--turn)) translateY(calc(-6px - var(--gap)))}`;
  const MARKS = [0, 90, 180, 270].map((turn) => `<i style="--turn:${turn}deg"></i>`).join('');

  const createHipfire = () => {
    let [moving, flying, bloom] = [0, 0, 0];
    const cone = (name) => {
      const { stand, move, air } = CONES[name];
      return stand + move * moving + air * flying + bloom;
    };
    return {
      cone,
      step: (name, dt, { speed, air }) => {
        const follow = (value, target, rate) => value + (target - value) * (1 - Math.exp(-dt * rate));
        moving = follow(moving, Math.min(FASTEST, speed / WALK_SPEED), 9);
        flying = follow(flying, air ? 1 : 0, air ? 20 : 7);
        bloom = follow(bloom, 0, CONES[name].calm);
      },
      shot: (name) => (bloom = Math.min(CONES[name].limit, bloom + CONES[name].shot)),
      reset: () => (bloom = 0),
    };
  };

  const scatter = (cone) => {
    const [reach, angle] = [cone * Math.sqrt(Math.random()), Math.random() * Math.PI * 2];
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  };

  window.__hipfire = { createHipfire, scatter, STYLE, MARKS };
})();
