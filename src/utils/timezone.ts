/** Offset, in ms, between `timeZone` and UTC at the given instant (negative in Brazil). */
function offsetAt(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const wallClock = Date.UTC(
    get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'),
  );
  return wallClock - instant.getTime();
}

/** The instant a month starts (day 1, 00:00) in `timeZone`. Accepts month 13 as next January. */
export function startOfMonth(year: number, month: number, timeZone: string): Date {
  const utc = Date.UTC(year, month - 1, 1);
  const guess = utc - offsetAt(new Date(utc), timeZone);
  // Checked again because the offset may differ around daylight saving changes.
  return new Date(utc - offsetAt(new Date(guess), timeZone));
}
