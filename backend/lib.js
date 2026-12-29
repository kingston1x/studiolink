export const onHour = d => d.getTime() % 36e5 === 0;
export const slotsFor = (start, hours) =>
  Array.from({ length: hours }, (_, i) => new Date(+start + i * 36e5).toISOString());
