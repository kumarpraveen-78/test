(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SkillSwapStore = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'skillswap_state_v1';
  const ROLL_NUMBER = '2601010047';
  const CATEGORIES = ['Programming', 'Design', 'Music', 'Languages', 'Academics'];
  const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  const DURATIONS = [30, 60];
  const MAX_ACTIVE_BOOKINGS = 3;
  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isoAt(baseMs, offsetMs) {
    return new Date(baseMs + offsetMs).toISOString();
  }

  function dayOffsetMs(days, hourOffset) {
    return days * 24 * 60 * 60 * 1000 + (hourOffset || 0) * 60 * 60 * 1000;
  }

  function createSeedState(nowMs) {
    const base = typeof nowMs === 'number' ? nowMs : Date.now();
    // Round base slightly to the nearest minute for clean slot timestamps
    const roundedBase = Math.floor(base / 60000) * 60000;

    const members = [
      { id: 'm1', name: 'Aarav Sharma', role: 'Full-Stack Mentor', initials: 'AS', color: '#4F46E5', balance: 10 },
      { id: 'm2', name: 'Diya Patel', role: 'Product Designer', initials: 'DP', color: '#0D9488', balance: 10 },
      { id: 'm3', name: 'Rohan Verma', role: 'Musician & Producer', initials: 'RV', color: '#D97706', balance: 10 },
      { id: 'm4', name: 'Ananya Nair', role: 'Polyglot Coach', initials: 'AN', color: '#DB2777', balance: 10 },
      { id: 'm5', name: 'Kabir Singh', role: 'STEM Tutor', initials: 'KS', color: '#0284C7', balance: 10 }
    ];

    const ledger = members.map((m, idx) => ({
      id: `led-init-${m.id}`,
      memberId: m.id,
      type: 'Initial',
      amount: 10,
      description: 'Welcome Bonus',
      offerTitle: 'Welcome Bonus',
      bookingId: null,
      createdAt: isoAt(roundedBase, -dayOffsetMs(7, -idx))
    }));

    const offers = [
      {
        id: 'off-1',
        title: 'TypeScript & React Patterns',
        mentorId: 'm1',
        mentorName: 'Aarav Sharma',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        creditCost: 3,
        ratings: [5, 5, 4, 5],
        slots: [
          { id: 'slot-1-past', startTime: isoAt(roundedBase, -90 * 60000), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-1-soon', startTime: isoAt(roundedBase, 50 * 60000), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-1-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 2)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-1-d3', startTime: isoAt(roundedBase, dayOffsetMs(3, 1)), booked: true, bookedBy: 'm3', bookingId: 'BK-1004' },
          { id: 'slot-1-d5', startTime: isoAt(roundedBase, dayOffsetMs(5, 3)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-2',
        title: 'Python Data Structures & Algorithms',
        mentorId: 'm1',
        mentorName: 'Aarav Sharma',
        category: 'Programming',
        level: 'Advanced',
        duration: 60,
        creditCost: 4,
        ratings: [5, 4, 5],
        slots: [
          { id: 'slot-2-started', startTime: isoAt(roundedBase, -20 * 60000), booked: true, bookedBy: 'm5', bookingId: 'BK-1001' },
          { id: 'slot-2-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 5)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-2-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 4)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-2-d4', startTime: isoAt(roundedBase, dayOffsetMs(4, 2)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-3',
        title: 'UI/UX Design Systems in Figma',
        mentorId: 'm2',
        mentorName: 'Diya Patel',
        category: 'Design',
        level: 'Intermediate',
        duration: 60,
        creditCost: 3,
        ratings: [5, 5, 5, 4, 5],
        slots: [
          { id: 'slot-3-soon', startTime: isoAt(roundedBase, 40 * 60000), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-3-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 3)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-3-d3', startTime: isoAt(roundedBase, dayOffsetMs(3, 5)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-3-d6', startTime: isoAt(roundedBase, dayOffsetMs(6, 1)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-4',
        title: 'Watercolor & Urban Sketching Basics',
        mentorId: 'm2',
        mentorName: 'Diya Patel',
        category: 'Design',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        ratings: [4, 5, 4],
        slots: [
          { id: 'slot-4-past', startTime: isoAt(roundedBase, -dayOffsetMs(1, 0)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-4-full', startTime: isoAt(roundedBase, dayOffsetMs(1, 4)), booked: true, bookedBy: 'm4', bookingId: 'BK-1003' }
        ]
      },
      {
        id: 'off-5',
        title: 'Acoustic Guitar Fingerpicking',
        mentorId: 'm3',
        mentorName: 'Rohan Verma',
        category: 'Music',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        ratings: [5, 4, 5, 5],
        slots: [
          { id: 'slot-5-booked-soon', startTime: isoAt(roundedBase, 45 * 60000), booked: true, bookedBy: 'm2', bookingId: 'BK-1002' },
          { id: 'slot-5-soon', startTime: isoAt(roundedBase, 55 * 60000), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-5-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 1)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-5-d4', startTime: isoAt(roundedBase, dayOffsetMs(4, 3)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-6',
        title: 'Music Production & Mixing in Ableton',
        mentorId: 'm3',
        mentorName: 'Rohan Verma',
        category: 'Music',
        level: 'Advanced',
        duration: 60,
        creditCost: 5,
        ratings: [5, 5, 4],
        slots: [
          { id: 'slot-6-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 6)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-6-d3', startTime: isoAt(roundedBase, dayOffsetMs(3, 2)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-6-d5', startTime: isoAt(roundedBase, dayOffsetMs(5, 4)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-7',
        title: 'Conversational Spanish for Travel',
        mentorId: 'm4',
        mentorName: 'Ananya Nair',
        category: 'Languages',
        level: 'Beginner',
        duration: 30,
        creditCost: 1,
        ratings: [4, 5, 5, 4],
        slots: [
          { id: 'slot-7-done', startTime: isoAt(roundedBase, -dayOffsetMs(2, 0)), booked: true, bookedBy: 'm2', bookingId: 'BK-1000' },
          { id: 'slot-7-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 1)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-7-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 3)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-7-d6', startTime: isoAt(roundedBase, dayOffsetMs(6, 2)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-8',
        title: 'Japanese JLPT N4 Grammar & Kanji',
        mentorId: 'm4',
        mentorName: 'Ananya Nair',
        category: 'Languages',
        level: 'Intermediate',
        duration: 60,
        creditCost: 3,
        ratings: [5, 4, 4],
        slots: [
          { id: 'slot-8-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 2)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-8-d4', startTime: isoAt(roundedBase, dayOffsetMs(4, 1)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-8-d6', startTime: isoAt(roundedBase, dayOffsetMs(6, 4)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-9',
        title: 'Calculus & Linear Algebra Problem Solving',
        mentorId: 'm5',
        mentorName: 'Kabir Singh',
        category: 'Academics',
        level: 'Intermediate',
        duration: 60,
        creditCost: 3,
        ratings: [5, 5, 5, 4],
        slots: [
          { id: 'slot-9-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 7)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-9-d3', startTime: isoAt(roundedBase, dayOffsetMs(3, 3)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-9-d5', startTime: isoAt(roundedBase, dayOffsetMs(5, 1)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-10',
        title: 'Academic Writing & Research Citations',
        mentorId: 'm5',
        mentorName: 'Kabir Singh',
        category: 'Academics',
        level: 'Beginner',
        duration: 30,
        creditCost: 1,
        ratings: [4, 4, 5],
        slots: [
          { id: 'slot-10-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 8)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-10-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 5)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-10-d4', startTime: isoAt(roundedBase, dayOffsetMs(4, 4)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-11',
        title: 'Git, Docker & CI/CD Pipelines',
        mentorId: 'm1',
        mentorName: 'Aarav Sharma',
        category: 'Programming',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        ratings: [5, 4, 5],
        slots: [
          { id: 'slot-11-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 6)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-11-d4', startTime: isoAt(roundedBase, dayOffsetMs(4, 5)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-11-d6', startTime: isoAt(roundedBase, dayOffsetMs(6, 5)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-12',
        title: 'Motion Design & Micro-Interactions',
        mentorId: 'm2',
        mentorName: 'Diya Patel',
        category: 'Design',
        level: 'Advanced',
        duration: 60,
        creditCost: 4,
        ratings: [5, 5, 4, 5],
        slots: [
          { id: 'slot-12-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 7)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-12-d4', startTime: isoAt(roundedBase, dayOffsetMs(4, 6)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-12-d7', startTime: isoAt(roundedBase, dayOffsetMs(7, 0)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-13',
        title: 'Classical Hindustani Vocal Warmups',
        mentorId: 'm3',
        mentorName: 'Rohan Verma',
        category: 'Music',
        level: 'Intermediate',
        duration: 30,
        creditCost: 2,
        ratings: [4, 5, 5],
        slots: [
          { id: 'slot-13-d1', startTime: isoAt(roundedBase, dayOffsetMs(1, 9)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-13-d3', startTime: isoAt(roundedBase, dayOffsetMs(3, 6)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-13-d5', startTime: isoAt(roundedBase, dayOffsetMs(5, 6)), booked: false, bookedBy: null, bookingId: null }
        ]
      },
      {
        id: 'off-14',
        title: 'Business French Pitch & Etiquette',
        mentorId: 'm4',
        mentorName: 'Ananya Nair',
        category: 'Languages',
        level: 'Advanced',
        duration: 60,
        creditCost: 4,
        ratings: [5, 4, 5],
        slots: [
          { id: 'slot-14-d2', startTime: isoAt(roundedBase, dayOffsetMs(2, 8)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-14-d5', startTime: isoAt(roundedBase, dayOffsetMs(5, 2)), booked: false, bookedBy: null, bookingId: null },
          { id: 'slot-14-d7', startTime: isoAt(roundedBase, dayOffsetMs(7, 1)), booked: false, bookedBy: null, bookingId: null }
        ]
      }
    ];

    // Pre-seeded bookings to allow immediate testing of:
    // - BK-1001: Kabir booked Aarav's off-2 (started 20 mins ago -> ready for Mentor Desk "Mark Completed")
    // - BK-1002: Diya booked Rohan's off-5 (starts in 45 mins -> ready for <2h 50% refund cancel)
    // - BK-1003: Ananya booked Diya's off-4 (starts in 28h -> >=2h 100% refund cancel & makes off-4 Fully Booked)
    // - BK-1004: Rohan booked Aarav's off-1 (starts in 3d -> tests Mentor Desk time-check block)
    // - BK-1000: Diya completed Ananya's off-7 2 days ago (unrated -> ready for Learner 1-5 star rating)
    const bookings = [
      {
        id: 'BK-1000',
        offerId: 'off-7',
        offerTitle: 'Conversational Spanish for Travel',
        slotId: 'slot-7-done',
        learnerId: 'm2',
        learnerName: 'Diya Patel',
        mentorId: 'm4',
        mentorName: 'Ananya Nair',
        startTime: isoAt(roundedBase, -dayOffsetMs(2, 0)),
        endTime: isoAt(roundedBase, -dayOffsetMs(2, 0) + 30 * 60000),
        duration: 30,
        creditCost: 1,
        status: 'Completed',
        rating: null,
        createdAt: isoAt(roundedBase, -dayOffsetMs(3, 0)),
        completedAt: isoAt(roundedBase, -dayOffsetMs(2, -1)),
        cancelledAt: null,
        refundAmount: null
      },
      {
        id: 'BK-1001',
        offerId: 'off-2',
        offerTitle: 'Python Data Structures & Algorithms',
        slotId: 'slot-2-started',
        learnerId: 'm5',
        learnerName: 'Kabir Singh',
        mentorId: 'm1',
        mentorName: 'Aarav Sharma',
        startTime: isoAt(roundedBase, -20 * 60000),
        endTime: isoAt(roundedBase, 40 * 60000),
        duration: 60,
        creditCost: 4,
        status: 'Booked',
        rating: null,
        createdAt: isoAt(roundedBase, -dayOffsetMs(1, 2)),
        completedAt: null,
        cancelledAt: null,
        refundAmount: null
      },
      {
        id: 'BK-1002',
        offerId: 'off-5',
        offerTitle: 'Acoustic Guitar Fingerpicking',
        slotId: 'slot-5-booked-soon',
        learnerId: 'm2',
        learnerName: 'Diya Patel',
        mentorId: 'm3',
        mentorName: 'Rohan Verma',
        startTime: isoAt(roundedBase, 45 * 60000),
        endTime: isoAt(roundedBase, 75 * 60000),
        duration: 30,
        creditCost: 2,
        status: 'Booked',
        rating: null,
        createdAt: isoAt(roundedBase, -3 * 3600000),
        completedAt: null,
        cancelledAt: null,
        refundAmount: null
      },
      {
        id: 'BK-1003',
        offerId: 'off-4',
        offerTitle: 'Watercolor & Urban Sketching Basics',
        slotId: 'slot-4-full',
        learnerId: 'm4',
        learnerName: 'Ananya Nair',
        mentorId: 'm2',
        mentorName: 'Diya Patel',
        startTime: isoAt(roundedBase, dayOffsetMs(1, 4)),
        endTime: isoAt(roundedBase, dayOffsetMs(1, 4) + 30 * 60000),
        duration: 30,
        creditCost: 2,
        status: 'Booked',
        rating: null,
        createdAt: isoAt(roundedBase, -5 * 3600000),
        completedAt: null,
        cancelledAt: null,
        refundAmount: null
      },
      {
        id: 'BK-1004',
        offerId: 'off-1',
        offerTitle: 'TypeScript & React Patterns',
        slotId: 'slot-1-d3',
        learnerId: 'm3',
        learnerName: 'Rohan Verma',
        mentorId: 'm1',
        mentorName: 'Aarav Sharma',
        startTime: isoAt(roundedBase, dayOffsetMs(3, 1)),
        endTime: isoAt(roundedBase, dayOffsetMs(3, 2)),
        duration: 60,
        creditCost: 3,
        status: 'Booked',
        rating: null,
        createdAt: isoAt(roundedBase, -2 * 3600000),
        completedAt: null,
        cancelledAt: null,
        refundAmount: null
      }
    ];

    // Ledger entries corresponding to those pre-seeded bookings
    ledger.push(
      {
        id: 'led-bk-1000-debit',
        memberId: 'm2',
        type: 'Booking',
        amount: -1,
        description: 'Escrow debit for session booking',
        offerTitle: 'Conversational Spanish for Travel',
        bookingId: 'BK-1000',
        createdAt: isoAt(roundedBase, -dayOffsetMs(3, 0))
      },
      {
        id: 'led-bk-1000-earn',
        memberId: 'm4',
        type: 'Earning',
        amount: 1,
        description: 'Session completed payout',
        offerTitle: 'Conversational Spanish for Travel',
        bookingId: 'BK-1000',
        createdAt: isoAt(roundedBase, -dayOffsetMs(2, -1))
      },
      {
        id: 'led-bk-1001-debit',
        memberId: 'm5',
        type: 'Booking',
        amount: -4,
        description: 'Escrow debit for session booking',
        offerTitle: 'Python Data Structures & Algorithms',
        bookingId: 'BK-1001',
        createdAt: isoAt(roundedBase, -dayOffsetMs(1, 2))
      },
      {
        id: 'led-bk-1002-debit',
        memberId: 'm2',
        type: 'Booking',
        amount: -2,
        description: 'Escrow debit for session booking',
        offerTitle: 'Acoustic Guitar Fingerpicking',
        bookingId: 'BK-1002',
        createdAt: isoAt(roundedBase, -3 * 3600000)
      },
      {
        id: 'led-bk-1003-debit',
        memberId: 'm4',
        type: 'Booking',
        amount: -2,
        description: 'Escrow debit for session booking',
        offerTitle: 'Watercolor & Urban Sketching Basics',
        bookingId: 'BK-1003',
        createdAt: isoAt(roundedBase, -5 * 3600000)
      },
      {
        id: 'led-bk-1004-debit',
        memberId: 'm3',
        type: 'Booking',
        amount: -3,
        description: 'Escrow debit for session booking',
        offerTitle: 'TypeScript & React Patterns',
        bookingId: 'BK-1004',
        createdAt: isoAt(roundedBase, -2 * 3600000)
      }
    );

    const state = {
      version: 1,
      activeMemberId: 'm1',
      theme: 'light',
      nextBookingSeq: 1005,
      nextOfferSeq: 15,
      members,
      offers,
      bookings,
      ledger
    };

    syncAllMemberBalances(state);
    return state;
  }

  // Strict Accounting: Member balance is ALWAYS derived as the sum of their ledger entries.
  function getMemberBalance(state, memberId) {
    return state.ledger.reduce((sum, entry) => {
      return entry.memberId === memberId ? sum + entry.amount : sum;
    }, 0);
  }

  function syncAllMemberBalances(state) {
    state.members.forEach((member) => {
      member.balance = getMemberBalance(state, member.id);
    });
    return state;
  }

  function getActiveMember(state) {
    return state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  }

  function getOfferStats(offer, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const ratings = Array.isArray(offer.ratings) ? offer.ratings : [];
    const ratingCount = ratings.length;
    const avgRating =
      ratingCount > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratingCount).toFixed(1))
        : 0;

    const openFutureSlots = (offer.slots || []).filter((slot) => {
      const startMs = new Date(slot.startTime).getTime();
      return !slot.booked && Number.isFinite(startMs) && startMs > now;
    });

    return {
      avgRating,
      ratingCount,
      openSlotsCount: openFutureSlots.length,
      isFullyBooked: openFutureSlots.length === 0
    };
  }

  function getActiveBookingsForMember(state, memberId) {
    return state.bookings.filter((b) => b.learnerId === memberId && b.status === 'Booked');
  }

  function filterAndSortOffers(state, filters, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const search = (filters && filters.search ? filters.search : '').trim().toLowerCase();
    const category = filters && filters.category ? filters.category : 'All';
    const level = filters && filters.level ? filters.level : 'All';
    const sortBy = filters && filters.sortBy ? filters.sortBy : 'default';

    const filtered = state.offers.filter((offer) => {
      if (category !== 'All' && offer.category !== category) return false;
      if (level !== 'All' && offer.level !== level) return false;
      if (search) {
        const hayTitle = offer.title.toLowerCase();
        const hayMentor = offer.mentorName.toLowerCase();
        if (!hayTitle.includes(search) && !hayMentor.includes(search)) return false;
      }
      return true;
    });

    const withStats = filtered.map((offer) => ({
      offer,
      stats: getOfferStats(offer, now)
    }));

    if (sortBy === 'cost-asc') {
      withStats.sort((a, b) => a.offer.creditCost - b.offer.creditCost || b.stats.avgRating - a.stats.avgRating);
    } else if (sortBy === 'cost-desc') {
      withStats.sort((a, b) => b.offer.creditCost - a.offer.creditCost || b.stats.avgRating - a.stats.avgRating);
    } else if (sortBy === 'rating-desc') {
      withStats.sort((a, b) => b.stats.avgRating - a.stats.avgRating || b.stats.ratingCount - a.stats.ratingCount);
    }

    return withStats;
  }

  function bookSession(state, { offerId, slotId, learnerId, nowMs }) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const nextState = clone(state);

    const offer = nextState.offers.find((o) => o.id === offerId);
    if (!offer) {
      return { ok: false, state, code: 'NOT_FOUND', error: 'Skill offer not found.' };
    }

    const learner = nextState.members.find((m) => m.id === learnerId);
    if (!learner) {
      return { ok: false, state, code: 'NOT_FOUND', error: 'Learner account not found.' };
    }

    // Rule 1: Self-booking block
    if (offer.mentorId === learnerId) {
      return {
        ok: false,
        state,
        code: 'SELF_BOOKING',
        error: 'Self-booking blocked: You cannot book your own skill offer.'
      };
    }

    const slot = (offer.slots || []).find((s) => s.id === slotId);
    const slotStartMs = slot ? new Date(slot.startTime).getTime() : NaN;

    // Rule 3: Slot unavailable / past block
    if (!slot || slot.booked || !Number.isFinite(slotStartMs) || slotStartMs <= now) {
      return {
        ok: false,
        state,
        code: 'SLOT_UNAVAILABLE',
        error: 'Slot unavailable: This time slot is either already booked or in the past.'
      };
    }

    // Rule 2: Insufficient credits block
    const balance = getMemberBalance(nextState, learnerId);
    if (balance < offer.creditCost) {
      return {
        ok: false,
        state,
        code: 'INSUFFICIENT_CREDITS',
        error: `Insufficient credits: You need ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'}, but your balance is ${balance}.`
      };
    }

    // Rule 4: Active booking limit block (max 3 Booked sessions)
    const activeBookings = getActiveBookingsForMember(nextState, learnerId);
    if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
      return {
        ok: false,
        state,
        code: 'BOOKING_LIMIT',
        error: `Active booking limit reached: You already have ${MAX_ACTIVE_BOOKINGS} active 'Booked' sessions (maximum allowed is ${MAX_ACTIVE_BOOKINGS}).`
      };
    }

    // Rule 5: Time overlap block
    const slotEndMs = slotStartMs + offer.duration * 60 * 1000;
    const conflicting = activeBookings.find((b) => {
      const bStart = new Date(b.startTime).getTime();
      const bEnd = new Date(b.endTime).getTime();
      return slotStartMs < bEnd && bStart < slotEndMs;
    });

    if (conflicting) {
      return {
        ok: false,
        state,
        code: 'TIME_OVERLAP',
        error: `Schedule conflict: This slot overlaps with your booked session "${conflicting.offerTitle}" (${conflicting.id}).`
      };
    }

    // Valid Booking -> Commit atomically
    const bookingId = `BK-${nextState.nextBookingSeq}`;
    nextState.nextBookingSeq += 1;

    slot.booked = true;
    slot.bookedBy = learnerId;
    slot.bookingId = bookingId;

    const nowIso = new Date(now).toISOString();
    const booking = {
      id: bookingId,
      offerId: offer.id,
      offerTitle: offer.title,
      slotId: slot.id,
      learnerId: learner.id,
      learnerName: learner.name,
      mentorId: offer.mentorId,
      mentorName: offer.mentorName,
      startTime: slot.startTime,
      endTime: new Date(slotEndMs).toISOString(),
      duration: offer.duration,
      creditCost: offer.creditCost,
      status: 'Booked',
      rating: null,
      createdAt: nowIso,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null
    };

    nextState.bookings.push(booking);

    // Escrow debit from learner wallet ONLY (do not credit mentor yet)
    nextState.ledger.push({
      id: `led-${bookingId}-debit`,
      memberId: learner.id,
      type: 'Booking',
      amount: -offer.creditCost,
      description: 'Escrow debit for session booking',
      offerTitle: offer.title,
      bookingId,
      createdAt: nowIso
    });

    syncAllMemberBalances(nextState);

    return {
      ok: true,
      state: nextState,
      booking,
      message: `Booking confirmed! Reference ID: ${bookingId}. ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} held in escrow.`
    };
  }

  function calculateCancellationRefund(booking, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const startMs = new Date(booking.startTime).getTime();
    const msUntilStart = startMs - now;
    const isFullRefund = msUntilStart >= TWO_HOURS_MS;
    const refundAmount = isFullRefund ? booking.creditCost : Math.floor(booking.creditCost * 0.5);
    return { isFullRefund, refundAmount, msUntilStart };
  }

  function cancelBooking(state, { bookingId, actorId, nowMs }) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const nextState = clone(state);

    const booking = nextState.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, state, code: 'NOT_FOUND', error: 'Booking not found.' };
    }

    if (booking.learnerId !== actorId) {
      return { ok: false, state, code: 'FORBIDDEN', error: 'Only the learner who made this booking can cancel it.' };
    }

    if (booking.status !== 'Booked') {
      return {
        ok: false,
        state,
        code: 'INVALID_STATUS',
        error: `Cannot cancel this session because its status is "${booking.status}".`
      };
    }

    const { isFullRefund, refundAmount } = calculateCancellationRefund(booking, now);
    const nowIso = new Date(now).toISOString();

    booking.status = 'Cancelled';
    booking.cancelledAt = nowIso;
    booking.refundAmount = refundAmount;

    // Reopen the slot in the marketplace
    const offer = nextState.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      const slot = (offer.slots || []).find((s) => s.id === booking.slotId);
      if (slot) {
        slot.booked = false;
        slot.bookedBy = null;
        slot.bookingId = null;
      }
    }

    nextState.ledger.push({
      id: `led-${booking.id}-refund`,
      memberId: booking.learnerId,
      type: 'Refund',
      amount: refundAmount,
      description: isFullRefund
        ? 'Full refund (cancelled ≥ 2 hours before start)'
        : 'Partial refund (cancelled < 2 hours before start, 50% rounded down)',
      offerTitle: booking.offerTitle,
      bookingId: booking.id,
      createdAt: nowIso
    });

    syncAllMemberBalances(nextState);

    return {
      ok: true,
      state: nextState,
      booking,
      refundAmount,
      isFullRefund,
      message: `Session ${booking.id} cancelled. Refunded ${refundAmount} credit${refundAmount === 1 ? '' : 's'} (${isFullRefund ? '100%' : '50% < 2h rule'}).`
    };
  }

  function completeBooking(state, { bookingId, actorId, nowMs }) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const nextState = clone(state);

    const booking = nextState.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, state, code: 'NOT_FOUND', error: 'Booking not found.' };
    }

    if (booking.mentorId !== actorId) {
      return { ok: false, state, code: 'FORBIDDEN', error: 'Only the mentor for this offer can mark it completed.' };
    }

    if (booking.status === 'Cancelled') {
      return {
        ok: false,
        state,
        code: 'CANCELLED_STATUS',
        error: 'Cannot mark a Cancelled session as Completed.'
      };
    }

    if (booking.status !== 'Booked') {
      return {
        ok: false,
        state,
        code: 'INVALID_STATUS',
        error: `Session ${booking.id} is already ${booking.status}.`
      };
    }

    const slotStartMs = new Date(booking.startTime).getTime();
    if (now < slotStartMs) {
      return {
        ok: false,
        state,
        code: 'TOO_EARLY',
        error: `Cannot mark ${booking.id} as Completed before its scheduled start time.`
      };
    }

    const nowIso = new Date(now).toISOString();
    booking.status = 'Completed';
    booking.completedAt = nowIso;

    nextState.ledger.push({
      id: `led-${booking.id}-earn`,
      memberId: booking.mentorId,
      type: 'Earning',
      amount: booking.creditCost,
      description: 'Session completed payout',
      offerTitle: booking.offerTitle,
      bookingId: booking.id,
      createdAt: nowIso
    });

    syncAllMemberBalances(nextState);

    return {
      ok: true,
      state: nextState,
      booking,
      message: `Session ${booking.id} marked Completed! +${booking.creditCost} credit${booking.creditCost === 1 ? '' : 's'} added to your wallet.`
    };
  }

  function rateBooking(state, { bookingId, actorId, rating, nowMs }) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return { ok: false, state, code: 'INVALID_RATING', error: 'Rating must be an integer between 1 and 5.' };
    }

    const nextState = clone(state);
    const booking = nextState.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { ok: false, state, code: 'NOT_FOUND', error: 'Booking not found.' };
    }

    if (booking.learnerId !== actorId) {
      return { ok: false, state, code: 'FORBIDDEN', error: 'Only the learner can rate this session.' };
    }

    if (booking.status !== 'Completed') {
      return {
        ok: false,
        state,
        code: 'NOT_COMPLETED',
        error: 'Ratings are only allowed for Completed sessions.'
      };
    }

    if (booking.rating !== null && booking.rating !== undefined) {
      return {
        ok: false,
        state,
        code: 'ALREADY_RATED',
        error: 'This session has already been rated and cannot be changed.'
      };
    }

    booking.rating = numericRating;
    booking.ratedAt = new Date(now).toISOString();

    const offer = nextState.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      offer.ratings = Array.isArray(offer.ratings) ? offer.ratings : [];
      offer.ratings.push(numericRating);
    }

    return {
      ok: true,
      state: nextState,
      booking,
      message: `Thanks! Submitted ${numericRating}-star rating for "${booking.offerTitle}".`
    };
  }

  function createOffer(state, { mentorId, title, category, level, duration, creditCost, slotTimes, nowMs }) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle) {
      return { ok: false, state, code: 'INVALID_TITLE', error: 'Offer title cannot be empty.' };
    }

    if (!CATEGORIES.includes(category)) {
      return { ok: false, state, code: 'INVALID_CATEGORY', error: 'Please select a valid category.' };
    }

    if (!LEVELS.includes(level)) {
      return { ok: false, state, code: 'INVALID_LEVEL', error: 'Please select a valid skill level.' };
    }

    const numDuration = Number(duration);
    if (!DURATIONS.includes(numDuration)) {
      return { ok: false, state, code: 'INVALID_DURATION', error: 'Duration must be 30 or 60 minutes.' };
    }

    const numCost = Number(creditCost);
    if (!Number.isInteger(numCost) || numCost < 1 || numCost > 5) {
      return { ok: false, state, code: 'INVALID_COST', error: 'Credit cost must be a whole number between 1 and 5.' };
    }

    if (!Array.isArray(slotTimes) || slotTimes.length === 0) {
      return { ok: false, state, code: 'NO_SLOTS', error: 'Please add at least one future time slot.' };
    }

    const seenTimes = new Set();
    const normalizedSlots = [];
    for (let i = 0; i < slotTimes.length; i += 1) {
      const raw = slotTimes[i];
      const ms = new Date(raw).getTime();
      if (!Number.isFinite(ms)) {
        return { ok: false, state, code: 'INVALID_SLOT', error: 'One or more time slots have an invalid date/time.' };
      }
      if (ms <= now) {
        return { ok: false, state, code: 'PAST_SLOT', error: 'All time slots must be strictly in the future.' };
      }
      const iso = new Date(ms).toISOString();
      if (seenTimes.has(iso)) {
        return { ok: false, state, code: 'DUPLICATE_SLOT', error: 'Duplicate time slots are not allowed on the same offer.' };
      }
      seenTimes.add(iso);
      normalizedSlots.push({ ms, iso });
    }

    normalizedSlots.sort((a, b) => a.ms - b.ms);

    const nextState = clone(state);
    const mentor = nextState.members.find((m) => m.id === mentorId);
    if (!mentor) {
      return { ok: false, state, code: 'NOT_FOUND', error: 'Mentor member not found.' };
    }

    const offerId = `off-${nextState.nextOfferSeq}`;
    nextState.nextOfferSeq += 1;

    const offer = {
      id: offerId,
      title: cleanTitle,
      mentorId: mentor.id,
      mentorName: mentor.name,
      category,
      level,
      duration: numDuration,
      creditCost: numCost,
      ratings: [],
      slots: normalizedSlots.map((s, idx) => ({
        id: `slot-${nextState.nextOfferSeq - 1}-${idx + 1}`,
        startTime: s.iso,
        booked: false,
        bookedBy: null,
        bookingId: null
      }))
    };

    nextState.offers.unshift(offer);

    return {
      ok: true,
      state: nextState,
      offer,
      message: `Published "${offer.title}" with ${offer.slots.length} open slot${offer.slots.length === 1 ? '' : 's'}.`
    };
  }

  function getMemberLedger(state, memberId) {
    const entries = state.ledger
      .filter((e) => e.memberId === memberId)
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    let running = 0;
    const withRunning = entries.map((entry) => {
      running += entry.amount;
      return Object.assign({}, entry, { runningBalance: running });
    });

    // Return newest-first for UI display, keeping runningBalance accurate
    return withRunning.reverse();
  }

  function csvEscape(value) {
    const str = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportLedgerToCSV(state, memberId) {
    const entries = getMemberLedger(state, memberId).slice().reverse(); // chronological
    const headers = ['Date/Time (ISO)', 'Transaction Type', 'Amount (Credits)', 'Offer / Description', 'Booking ID', 'Running Balance'];
    const rows = [headers.map(csvEscape).join(',')];

    entries.forEach((e) => {
      const signedAmount = e.amount > 0 ? `+${e.amount}` : `${e.amount}`;
      const desc = e.offerTitle && e.offerTitle !== e.description
        ? `${e.offerTitle} — ${e.description}`
        : (e.offerTitle || e.description);
      rows.push([
        e.createdAt,
        e.type,
        signedAmount,
        desc,
        e.bookingId || '-',
        e.runningBalance
      ].map(csvEscape).join(','));
    });

    return rows.join('\n');
  }

  function loadState(storage) {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return createSeedState();
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        store.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.offers) || !Array.isArray(parsed.ledger)) {
        const seed = createSeedState();
        store.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      syncAllMemberBalances(parsed);
      return parsed;
    } catch (err) {
      const seed = createSeedState();
      try {
        store.setItem(STORAGE_KEY, JSON.stringify(seed));
      } catch (_) {}
      return seed;
    }
  }

  function saveState(state, storage) {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    syncAllMemberBalances(state);
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
    }
    return state;
  }

  function resetState(storage, nowMs) {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (store) {
      store.removeItem(STORAGE_KEY);
    }
    const seed = createSeedState(nowMs);
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(seed));
    }
    return seed;
  }

  return {
    STORAGE_KEY,
    ROLL_NUMBER,
    CATEGORIES,
    LEVELS,
    DURATIONS,
    MAX_ACTIVE_BOOKINGS,
    TWO_HOURS_MS,
    createSeedState,
    loadState,
    saveState,
    resetState,
    getMemberBalance,
    syncAllMemberBalances,
    getActiveMember,
    getOfferStats,
    getActiveBookingsForMember,
    filterAndSortOffers,
    bookSession,
    calculateCancellationRefund,
    cancelBooking,
    completeBooking,
    rateBooking,
    createOffer,
    getMemberLedger,
    exportLedgerToCSV
  };
});
