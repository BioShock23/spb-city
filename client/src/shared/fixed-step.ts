// @ts-nocheck
/** Копит время кадров и отдаёт его равными шагами: пружины не зависят от частоты кадров. */
export const createFixedStep = (size) => {
  let rest = 0;
  return (dt, tick) => {
    for (rest += dt; rest >= size; rest -= size) tick(size);
  };
};
