import './helpers.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dayToMoment, isFutureDay, parseDayInput, toDayKey } from '../src/utils/dates.js';

// 18:45 UTC on 26 Dec is 00:15 IST on 27 Dec: the UTC date and the IST date disagree.
const justAfterIstMidnight = new Date('2026-12-26T18:45:00Z');

describe('date helpers (Asia/Kolkata calendar days)', () => {
  it('works out the IST calendar day, not the UTC day', () => {
    assert.equal(toDayKey(new Date('2026-12-26T18:29:59Z')), '2026-12-26');
    assert.equal(toDayKey(new Date('2026-12-26T18:30:00Z')), '2026-12-27');
  });

  it("never treats today's IST date as the future, even when UTC is still on the previous day", () => {
    assert.equal(isFutureDay('2026-12-27', justAfterIstMidnight), false); // today in India
    assert.equal(isFutureDay('2026-12-26', justAfterIstMidnight), false); // yesterday in India
    assert.equal(isFutureDay('2026-12-28', justAfterIstMidnight), true); // tomorrow in India
  });

  it('saves the current time when the chosen day is today', () => {
    const moment = dayToMoment('2026-12-27', justAfterIstMidnight);
    assert.equal(moment.toISOString(), justAfterIstMidnight.toISOString());
  });

  it('saves noon IST for any other day', () => {
    assert.equal(dayToMoment('2026-12-20', justAfterIstMidnight).toISOString(), '2026-12-20T06:30:00.000Z');
  });

  it('parses day strings and rejects impossible dates', () => {
    assert.equal(parseDayInput('2026-12-26'), '2026-12-26');
    assert.equal(parseDayInput('2026-12-26T20:00:00Z'), '2026-12-27'); // 01:30 IST next day
    assert.equal(parseDayInput('2026-02-30'), null);
    assert.equal(parseDayInput('26/12/2026'), null);
    assert.equal(parseDayInput('banana'), null);
    assert.equal(parseDayInput(20261226), null);
  });
});
