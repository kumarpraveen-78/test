'use strict';

const assert = require('assert');
const Store = require('../js/store.js');

function runTests() {
  const baseNow = new Date('2026-12-14T12:00:00.000Z').getTime();

  // 1. Seed Data & Accounting Integrity
  {
    const state = Store.createSeedState(baseNow);
    assert.strictEqual(state.members.length, 5, 'Should have 5 demo members');
    assert.ok(state.offers.length >= 12, 'Should have at least 12 skill offers');

    state.members.forEach((m) => {
      const sum = Store.getMemberBalance(state, m.id);
      assert.strictEqual(m.balance, sum, `Balance for ${m.name} must equal sum of ledger entries`);
      const initEntry = state.ledger.find((e) => e.memberId === m.id && e.type === 'Initial');
      assert.ok(initEntry && initEntry.amount === 10, `${m.name} must have +10 Initial Welcome Bonus`);
    });

    // Check Fully Booked offer exists
    const fullyBooked = state.offers.filter((o) => Store.getOfferStats(o, baseNow).isFullyBooked);
    assert.ok(fullyBooked.length >= 1, 'At least one offer must be Fully Booked');

    // Check soon slot (30-60 mins) and past/started session exist
    const soonSlots = state.offers.flatMap((o) => o.slots).filter((s) => {
      const diff = new Date(s.startTime).getTime() - baseNow;
      return !s.booked && diff >= 30 * 60000 && diff <= 60 * 60000;
    });
    assert.ok(soonSlots.length >= 1, 'At least one open slot within 30-60 mins must exist');

    const startedBooking = state.bookings.find((b) => b.status === 'Booked' && new Date(b.startTime).getTime() <= baseNow);
    assert.ok(startedBooking, 'At least one Booked session with startTime in the past must exist for completion testing');
  }

  // 2. Marketplace Filtering & Sorting simultaneously
  {
    const state = Store.createSeedState(baseNow);
    const res = Store.filterAndSortOffers(
      state,
      { search: 'Aarav', category: 'Programming', level: 'All', sortBy: 'cost-asc' },
      baseNow
    );
    assert.ok(res.length >= 2);
    for (let i = 1; i < res.length; i += 1) {
      assert.ok(res[i - 1].offer.creditCost <= res[i].offer.creditCost);
    }
    res.forEach((item) => {
      assert.strictEqual(item.offer.category, 'Programming');
      assert.strictEqual(item.offer.mentorName, 'Aarav Sharma');
    });
  }

  // 3. Booking Rules (All 5 blocking rules + valid escrow)
  {
    let state = Store.createSeedState(baseNow);

    // Rule 1: Self-booking block
    const selfRes = Store.bookSession(state, {
      offerId: 'off-1',
      slotId: 'slot-1-soon',
      learnerId: 'm1',
      nowMs: baseNow
    });
    assert.strictEqual(selfRes.ok, false);
    assert.strictEqual(selfRes.code, 'SELF_BOOKING');

    // Rule 3: Slot unavailable (past) & (already booked)
    const pastRes = Store.bookSession(state, {
      offerId: 'off-1',
      slotId: 'slot-1-past',
      learnerId: 'm2',
      nowMs: baseNow
    });
    assert.strictEqual(pastRes.ok, false);
    assert.strictEqual(pastRes.code, 'SLOT_UNAVAILABLE');

    const bookedSlotRes = Store.bookSession(state, {
      offerId: 'off-4',
      slotId: 'slot-4-full',
      learnerId: 'm1',
      nowMs: baseNow
    });
    assert.strictEqual(bookedSlotRes.ok, false);
    assert.strictEqual(bookedSlotRes.code, 'SLOT_UNAVAILABLE');

    // Valid Booking for m1 (Aarav) on off-3 (Figma, +40m, 60 min, 3 cr)
    const validRes = Store.bookSession(state, {
      offerId: 'off-3',
      slotId: 'slot-3-soon',
      learnerId: 'm1',
      nowMs: baseNow
    });
    assert.strictEqual(validRes.ok, true);
    state = validRes.state;
    assert.strictEqual(Store.getMemberBalance(state, 'm1'), 7, 'Escrow deducts 3 credits from learner');
    assert.strictEqual(Store.getMemberBalance(state, 'm2'), 7, 'Mentor balance must NOT increase on booking (escrow)');

    // Rule 5: Time overlap block (off-5 slot-5-soon is +55m, overlaps +40m..+100m)
    const overlapRes = Store.bookSession(state, {
      offerId: 'off-5',
      slotId: 'slot-5-soon',
      learnerId: 'm1',
      nowMs: baseNow
    });
    assert.strictEqual(overlapRes.ok, false);
    assert.strictEqual(overlapRes.code, 'TIME_OVERLAP');

    // Rule 4: Active booking limit (max 3 Booked)
    const b2 = Store.bookSession(state, { offerId: 'off-5', slotId: 'slot-5-d2', learnerId: 'm1', nowMs: baseNow });
    assert.strictEqual(b2.ok, true);
    state = b2.state;
    const b3 = Store.bookSession(state, { offerId: 'off-7', slotId: 'slot-7-d1', learnerId: 'm1', nowMs: baseNow });
    assert.strictEqual(b3.ok, true);
    state = b3.state;

    // Now m1 has 3 Booked sessions -> 4th must fail
    const limitRes = Store.bookSession(state, { offerId: 'off-10', slotId: 'slot-10-d1', learnerId: 'm1', nowMs: baseNow });
    assert.strictEqual(limitRes.ok, false);
    assert.strictEqual(limitRes.code, 'BOOKING_LIMIT');

    // Rule 2: Insufficient credits block
    // m5 (Kabir) starts with 6 credits; off-6 costs 5 cr, after booking off-6 Kabir has 1 cr; booking off-3 (3 cr) must fail
    const k1 = Store.bookSession(state, { offerId: 'off-6', slotId: 'slot-6-d1', learnerId: 'm5', nowMs: baseNow });
    assert.strictEqual(k1.ok, true);
    state = k1.state;
    assert.strictEqual(Store.getMemberBalance(state, 'm5'), 1);
    const insufRes = Store.bookSession(state, { offerId: 'off-3', slotId: 'slot-3-d1', learnerId: 'm5', nowMs: baseNow });
    assert.strictEqual(insufRes.ok, false);
    assert.strictEqual(insufRes.code, 'INSUFFICIENT_CREDITS');
  }

  // 4. Cancellation Rules (>=2h 100%, <2h 50% floor, reopens slot)
  {
    let state = Store.createSeedState(baseNow);

    // < 2h cancellation: BK-1002 (Diya m2, off-5, 2 cr, starts in 45m -> 50% of 2 = 1)
    const balBefore = Store.getMemberBalance(state, 'm2');
    const c1 = Store.cancelBooking(state, { bookingId: 'BK-1002', actorId: 'm2', nowMs: baseNow });
    assert.strictEqual(c1.ok, true);
    assert.strictEqual(c1.refundAmount, 1);
    assert.strictEqual(c1.isFullRefund, false);
    state = c1.state;
    assert.strictEqual(Store.getMemberBalance(state, 'm2'), balBefore + 1);
    // Slot reopened
    const off5 = state.offers.find((o) => o.id === 'off-5');
    assert.strictEqual(off5.slots.find((s) => s.id === 'slot-5-booked-soon').booked, false);

    // Odd credit cost < 2h rounding down test (e.g. 3 credits -> Math.floor(1.5) = 1)
    const oddBook = Store.bookSession(state, { offerId: 'off-3', slotId: 'slot-3-soon', learnerId: 'm1', nowMs: baseNow });
    assert.strictEqual(oddBook.ok, true);
    state = oddBook.state;
    const cOdd = Store.cancelBooking(state, { bookingId: oddBook.booking.id, actorId: 'm1', nowMs: baseNow });
    assert.strictEqual(cOdd.ok, true);
    assert.strictEqual(cOdd.refundAmount, 1, '50% of 3 credits rounded down must be 1');

    // >= 2h cancellation: BK-1003 (Ananya m4, off-4, 2 cr, starts in 28h -> 100% = 2)
    const ananyaBefore = Store.getMemberBalance(state, 'm4');
    const c2 = Store.cancelBooking(state, { bookingId: 'BK-1003', actorId: 'm4', nowMs: baseNow });
    assert.strictEqual(c2.ok, true);
    assert.strictEqual(c2.refundAmount, 2);
    assert.strictEqual(c2.isFullRefund, true);
    state = c2.state;
    assert.strictEqual(Store.getMemberBalance(state, 'm4'), ananyaBefore + 2);
    // off-4 should no longer be Fully Booked
    assert.strictEqual(Store.getOfferStats(state.offers.find((o) => o.id === 'off-4'), baseNow).isFullyBooked, false);
  }

  // 5. Mentor Desk Completion & Create Offer + Rating Rules
  {
    let state = Store.createSeedState(baseNow);

    // Cannot complete before start time (BK-1004 starts in +3d)
    const earlyRes = Store.completeBooking(state, { bookingId: 'BK-1004', actorId: 'm1', nowMs: baseNow });
    assert.strictEqual(earlyRes.ok, false);
    assert.strictEqual(earlyRes.code, 'TOO_EARLY');

    // Cancel BK-1004, then ensure cancelled session cannot be completed
    const cancelRes = Store.cancelBooking(state, { bookingId: 'BK-1004', actorId: 'm3', nowMs: baseNow });
    assert.strictEqual(cancelRes.ok, true);
    state = cancelRes.state;
    const compCancelled = Store.completeBooking(state, { bookingId: 'BK-1004', actorId: 'm1', nowMs: baseNow + 4 * 86400000 });
    assert.strictEqual(compCancelled.ok, false);
    assert.strictEqual(compCancelled.code, 'CANCELLED_STATUS');

    // Valid completion on BK-1001 (started 20m ago, 4 credits to Aarav m1)
    const m1Before = Store.getMemberBalance(state, 'm1');
    const compValid = Store.completeBooking(state, { bookingId: 'BK-1001', actorId: 'm1', nowMs: baseNow });
    assert.strictEqual(compValid.ok, true);
    state = compValid.state;
    assert.strictEqual(Store.getMemberBalance(state, 'm1'), m1Before + 4);

    // Rating Rules: only Completed, only once, updates offer average
    const rateUncompleted = Store.rateBooking(state, { bookingId: 'BK-1002', actorId: 'm2', rating: 5, nowMs: baseNow });
    assert.strictEqual(rateUncompleted.ok, false);

    const rateValid = Store.rateBooking(state, { bookingId: 'BK-1001', actorId: 'm5', rating: 2, nowMs: baseNow });
    assert.strictEqual(rateValid.ok, true);
    state = rateValid.state;

    // Cannot rate a second time
    const rateTwice = Store.rateBooking(state, { bookingId: 'BK-1001', actorId: 'm5', rating: 5, nowMs: baseNow });
    assert.strictEqual(rateTwice.ok, false);
    assert.strictEqual(rateTwice.code, 'ALREADY_RATED');

    // off-2 originally had [5,4,5], now [5,4,5,2] -> avg 4.0 (4)
    const off2Stats = Store.getOfferStats(state.offers.find((o) => o.id === 'off-2'), baseNow);
    assert.strictEqual(off2Stats.avgRating, 4.0);
    assert.strictEqual(off2Stats.ratingCount, 4);

    // Create Offer validations
    const badCost = Store.createOffer(state, {
      mentorId: 'm1',
      title: 'Valid Title',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      creditCost: 6,
      slotTimes: [new Date(baseNow + 3600000).toISOString()],
      nowMs: baseNow
    });
    assert.strictEqual(badCost.ok, false);

    const pastOffer = Store.createOffer(state, {
      mentorId: 'm1',
      title: 'Valid Title',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotTimes: [new Date(baseNow - 60000).toISOString()],
      nowMs: baseNow
    });
    assert.strictEqual(pastOffer.ok, false);

    const zeroSlots = Store.createOffer(state, {
      mentorId: 'm1',
      title: 'Valid Title',
      category: 'Programming',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slotTimes: [],
      nowMs: baseNow
    });
    assert.strictEqual(zeroSlots.ok, false);

    const goodOffer = Store.createOffer(state, {
      mentorId: 'm1',
      title: 'GraphQL API Design',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      slotTimes: [new Date(baseNow + 3600000).toISOString()],
      nowMs: baseNow
    });
    assert.strictEqual(goodOffer.ok, true);
    state = goodOffer.state;
    assert.strictEqual(state.offers[0].title, 'GraphQL API Design');
  }

  // 6. CSV Export
  {
    const state = Store.createSeedState(baseNow);
    const csv = Store.exportLedgerToCSV(state, 'm2');
    assert.ok(csv.includes('Date/Time (ISO),Transaction Type,Amount (Credits)'));
    assert.ok(csv.includes('Welcome Bonus'));
  }

  // 7. Edge Cases: Corrupted localStorage Recovery & Cancelling Completed Booking
  {
    const backing = new Map([[Store.STORAGE_KEY, '{bad_json']]);
    const mockStorage = {
      getItem: (k) => (backing.has(k) ? backing.get(k) : null),
      setItem: (k, v) => backing.set(k, String(v)),
      removeItem: (k) => backing.delete(k)
    };

    const recovered = Store.loadState(mockStorage);
    assert.strictEqual(recovered.members.length, 5, 'Should recover 5 members from corrupted storage');
    assert.ok(recovered.offers.length >= 12, 'Should recover seed offers from corrupted storage');
    const persisted = JSON.parse(backing.get(Store.STORAGE_KEY));
    assert.strictEqual(persisted.members.length, 5, 'Should overwrite corrupted storage with valid seed state');

    // Attempt to cancel an already Completed booking (BK-1000 belongs to Diya m2)
    const cancelCompleted = Store.cancelBooking(recovered, {
      bookingId: 'BK-1000',
      actorId: 'm2',
      nowMs: baseNow
    });
    assert.strictEqual(cancelCompleted.ok, false);
    assert.strictEqual(cancelCompleted.code, 'INVALID_STATUS');
  }

  console.log('ALL SKILLSWAP STORE TESTS PASSED!');
}

runTests();
