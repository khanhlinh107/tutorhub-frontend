export interface TimeRange {
  startTime: string
  endTime: string
}

export interface Placed<T> {
  item: T
  lane: number
  lanes: number
}

/** Puts overlapping items of one day side by side. Items that only touch do not overlap. */
export function placeInLanes<T extends TimeRange>(items: T[]): Placed<T>[] {
  const placed: Placed<T>[] = []
  let group: Placed<T>[] = []
  let groupEnd = ''
  for (const item of items.toSorted((a, b) => a.startTime.localeCompare(b.startTime))) {
    if (item.startTime >= groupEnd) group = []
    const taken = group.filter((other) => other.item.endTime > item.startTime).map((other) => other.lane)
    let lane = 0
    while (taken.includes(lane)) lane++
    const entry = { item, lane, lanes: 1 }
    group.push(entry)
    placed.push(entry)
    const lanes = Math.max(...group.map((other) => other.lane)) + 1
    for (const other of group) other.lanes = lanes
    if (group.length === 1 || item.endTime > groupEnd) groupEnd = item.endTime
  }
  return placed
}
