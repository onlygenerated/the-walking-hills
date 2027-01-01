// Where lanes sit on the 360 pixel board.
// Five lanes fill the 360 pixel board. Smaller parties get wider lanes.
export const laneWidth = (count: number) => Math.min(120, 360 / count)
export const laneCenter = (count: number, lane: number) =>
  180 + (lane - (count - 1) / 2) * laneWidth(count)
