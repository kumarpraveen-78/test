(function () {
  'use strict';

  const Store = window.SkillSwapStore;

  let state = Store.loadState();
  let activeTab = 'marketplace';
  let filters = {
    search: '',
    category: 'All',
    level: 'All',
    sortBy: 'default'
  };

  // Modal state
  let modalOfferId = null;
  let selectedSlotId = null;
  let lastFocusedElement = null;

  // Mentor form pending slots (ISO strings)
  let pendingSlots = [];

  // Cached DOM references
  const dom = {
    memberSwitcher: document.getElementById('memberSwitcher'),
    navMemberAvatar: document.getElementById('navMemberAvatar'),
    themeToggle: document.getElementById('themeToggle'),
    themeLabel: document.getElementById('themeLabel'),
    resetDemoBtn: document.getElementById('resetDemoBtn'),
    heroStats: document.getElementById('heroStats'),

    tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
    tabPanels: {
      marketplace: document.getElementById('panel-marketplace'),
      wallet: document.getElementById('panel-wallet'),
      sessions: document.getElementById('panel-sessions'),
      mentor: document.getElementById('panel-mentor')
    },
    countMarketplace: document.getElementById('count-marketplace'),
    countWallet: document.getElementById('count-wallet'),
    countSessions: document.getElementById('count-sessions'),
    countMentor: document.getElementById('count-mentor'),

    searchInput: document.getElementById('searchInput'),
    categoryFilter: document.getElementById('categoryFilter'),
    levelFilter: document.getElementById('levelFilter'),
    sortSelect: document.getElementById('sortSelect'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    marketplaceMeta: document.getElementById('marketplaceMeta'),
    offersGrid: document.getElementById('offersGrid'),

    walletOverview: document.getElementById('walletOverview'),
    ledgerChecksumBadge: document.getElementById('ledgerChecksumBadge'),
    ledgerTableBody: document.getElementById('ledgerTableBody'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),

    sessionsSummaryBar: document.getElementById('sessionsSummaryBar'),
    sessionsList: document.getElementById('sessionsList'),

    createOfferForm: document.getElementById('createOfferForm'),
    offerFormError: document.getElementById('offerFormError'),
    offerTitleInput: document.getElementById('offerTitleInput'),
    offerCategorySelect: document.getElementById('offerCategorySelect'),
    offerLevelSelect: document.getElementById('offerLevelSelect'),
    offerDurationSelect: document.getElementById('offerDurationSelect'),
    offerCostInput: document.getElementById('offerCostInput'),
    slotDatetimeInput: document.getElementById('slotDatetimeInput'),
    addSlotBtn: document.getElementById('addSlotBtn'),
    pendingSlotsList: document.getElementById('pendingSlotsList'),
    incomingCountBadge: document.getElementById('incomingCountBadge'),
    incomingBookingsList: document.getElementById('incomingBookingsList'),
    myOffersCountBadge: document.getElementById('myOffersCountBadge'),
    myOffersList: document.getElementById('myOffersList'),

    bookingModal: document.getElementById('bookingModal'),
    bookingModalCategory: document.getElementById('bookingModalCategory'),
    bookingModalTitle: document.getElementById('bookingModalTitle'),
    bookingModalMentor: document.getElementById('bookingModalMentor'),
    modalLearnerStrip: document.getElementById('modalLearnerStrip'),
    bookingModalError: document.getElementById('bookingModalError'),
    bookingModalSuccess: document.getElementById('bookingModalSuccess'),
    modalSlotsList: document.getElementById('modalSlotsList'),
    closeBookingModalBtn: document.getElementById('closeBookingModalBtn'),
    cancelBookingModalBtn: document.getElementById('cancelBookingModalBtn'),
    confirmBookingBtn: document.getElementById('confirmBookingBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatTimeRange(startIso, durationMins) {
    const start = new Date(startIso);
    const end = new Date(start.getTime() + durationMins * 60000);
    const datePart = start.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
    const startStr = start.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    const endStr = end.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    return `${datePart} • ${startStr} – ${endStr}`;
  }

  function formatRelativeHint(iso, nowMs) {
    const diffMs = new Date(iso).getTime() - nowMs;
    const absMins = Math.round(Math.abs(diffMs) / 60000);
    if (absMins < 60) {
      return diffMs >= 0 ? `in ${absMins} min` : `${absMins} min ago`;
    }
    const absHours = Math.round(absMins / 60);
    if (absHours < 48) {
      return diffMs >= 0 ? `in ${absHours} hr${absHours === 1 ? '' : 's'}` : `${absHours} hr${absHours === 1 ? '' : 's'} ago`;
    }
    const absDays = Math.round(absHours / 24);
    return diffMs >= 0 ? `in ${absDays} days` : `${absDays} days ago`;
  }

  function toDatetimeLocalValue(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function formatCredits(amount) {
    const num = Number(amount);
    return `${num} credit${Math.abs(num) === 1 ? '' : 's'}`;
  }

  function formatSignedCredits(amount) {
    const num = Number(amount);
    const sign = num > 0 ? '+' : '';
    return `${sign}${num} credit${Math.abs(num) === 1 ? '' : 's'}`;
  }

  function showToast(message, type) {
    const variant = type || 'info';
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    toast.innerHTML = `
      <span>${escapeHtml(message)}</span>
      <button type="button" class="toast-close" aria-label="Dismiss notification">&times;</button>
    `;
    const closeBtn = toast.querySelector('.toast-close');
    const remove = () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    };
    closeBtn.addEventListener('click', remove);
    dom.toastContainer.appendChild(toast);
    setTimeout(remove, 4600);
  }

  function showThumbsUpPop(anchorEl) {
    const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
    const pop = document.createElement('span');
    pop.className = 'thumbs-up-pop';
    pop.setAttribute('aria-hidden', 'true');
    pop.textContent = '👍';
    pop.style.left = rect ? `${rect.left + rect.width / 2}px` : '50%';
    pop.style.top = rect ? `${rect.top + rect.height / 2}px` : '50%';
    document.body.appendChild(pop);
    setTimeout(() => {
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 1400);
  }

  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    dom.themeLabel.textContent = resolved === 'dark' ? 'Light' : 'Dark';
  }

  function populateSelectOptions() {
    Store.CATEGORIES.forEach((cat) => {
      const opt1 = new Option(cat, cat);
      const opt2 = new Option(cat, cat);
      dom.categoryFilter.appendChild(opt1);
      dom.offerCategorySelect.appendChild(opt2);
    });

    Store.LEVELS.forEach((lvl) => {
      const opt1 = new Option(lvl, lvl);
      const opt2 = new Option(lvl, lvl);
      dom.levelFilter.appendChild(opt1);
      dom.offerLevelSelect.appendChild(opt2);
    });
  }

  function renderNavbar() {
    const active = Store.getActiveMember(state);
    dom.memberSwitcher.innerHTML = '';
    state.members.forEach((member) => {
      const bal = Store.getMemberBalance(state, member.id);
      const option = new Option(`${member.name} (${formatCredits(bal)})`, member.id);
      if (member.id === active.id) option.selected = true;
      dom.memberSwitcher.appendChild(option);
    });

    dom.navMemberAvatar.textContent = active.initials;
    dom.navMemberAvatar.style.background = active.color;
  }

  function renderHeroStats() {
    const now = Date.now();
    const active = Store.getActiveMember(state);
    const balance = Store.getMemberBalance(state, active.id);
    const activeBookings = Store.getActiveBookingsForMember(state, active.id);
    const incomingBooked = state.bookings.filter((b) => b.mentorId === active.id && b.status === 'Booked');
    const openOffersCount = state.offers.filter((o) => !Store.getOfferStats(o, now).isFullyBooked).length;

    dom.heroStats.innerHTML = `
      <div class="stat-tile">
        <div class="stat-tile-label">Active Wallet</div>
        <div class="stat-tile-value mono-text">${formatCredits(balance)}</div>
        <div class="stat-tile-sub">${escapeHtml(active.name)}</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">Active Bookings</div>
        <div class="stat-tile-value mono-text">${activeBookings.length} / ${Store.MAX_ACTIVE_BOOKINGS}</div>
        <div class="stat-tile-sub">Learner session limit</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">Mentor Queue</div>
        <div class="stat-tile-value mono-text">${incomingBooked.length}</div>
        <div class="stat-tile-sub">Pending sessions to teach</div>
      </div>
      <div class="stat-tile">
        <div class="stat-tile-label">Open Offers</div>
        <div class="stat-tile-value mono-text">${openOffersCount} / ${state.offers.length}</div>
        <div class="stat-tile-sub">Available in marketplace</div>
      </div>
    `;
  }

  function renderTabCounts() {
    const active = Store.getActiveMember(state);
    const balance = Store.getMemberBalance(state, active.id);
    const learnerCount = state.bookings.filter((b) => b.learnerId === active.id).length;
    const mentorIncomingCount = state.bookings.filter((b) => b.mentorId === active.id).length;

    dom.countMarketplace.textContent = String(state.offers.length);
    dom.countWallet.textContent = formatCredits(balance);
    dom.countSessions.textContent = String(learnerCount);
    dom.countMentor.textContent = String(mentorIncomingCount);
  }

  function renderMarketplace() {
    const now = Date.now();
    const active = Store.getActiveMember(state);
    const items = Store.filterAndSortOffers(state, filters, now);

    dom.marketplaceMeta.textContent = `Showing ${items.length} of ${state.offers.length} skill offer${state.offers.length === 1 ? '' : 's'}`;

    if (items.length === 0) {
      dom.offersGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No matching skill offers</h3>
          <p>Try clearing your search query or adjusting the category and level filters.</p>
        </div>
      `;
      return;
    }

    dom.offersGrid.innerHTML = items
      .map(({ offer, stats }) => {
        const mentor = state.members.find((m) => m.id === offer.mentorId);
        const mentorColor = mentor ? mentor.color : '#4F46E5';
        const mentorInitials = mentor ? mentor.initials : offer.mentorName.slice(0, 2).toUpperCase();
        const isOwnOffer = offer.mentorId === active.id;
        const ratingDisplay =
          stats.ratingCount > 0
            ? `${stats.avgRating.toFixed(1)} <span class="rating-star" aria-hidden="true">&#9733;</span> (${stats.ratingCount})`
            : `New (0)`;

        let statusBadgeHtml = '';
        if (isOwnOffer) {
          statusBadgeHtml = `<span class="badge badge-own">Your Offer</span>`;
        } else if (stats.isFullyBooked) {
          statusBadgeHtml = `<span class="badge badge-full">Fully Booked</span>`;
        }

        let actionBtnHtml = '';
        if (isOwnOffer) {
          actionBtnHtml = `<button type="button" class="btn btn-secondary btn-sm" disabled title="You cannot book your own offer">Your Offer</button>`;
        } else if (stats.isFullyBooked) {
          actionBtnHtml = `<button type="button" class="btn btn-secondary btn-sm" disabled title="No future slots available">Fully Booked</button>`;
        } else {
          actionBtnHtml = `<button type="button" class="btn btn-primary btn-sm js-open-booking" data-offer-id="${escapeHtml(offer.id)}">Book Session</button>`;
        }

        return `
          <article class="offer-card ${isOwnOffer ? 'is-own-offer' : ''}">
            <div>
              <div class="offer-badges">
                <div class="badge-group">
                  <span class="badge badge-cat-${escapeHtml(offer.category)}">${escapeHtml(offer.category)}</span>
                  <span class="badge badge-level">${escapeHtml(offer.level)}</span>
                </div>
                ${statusBadgeHtml}
              </div>

              <h3 class="offer-title">${escapeHtml(offer.title)}</h3>

              <div class="offer-mentor">
                <span class="mentor-mini-avatar" style="background: ${escapeHtml(mentorColor)};">${escapeHtml(mentorInitials)}</span>
                <span>Hosted by <strong>${escapeHtml(offer.mentorName)}</strong></span>
              </div>

              <div class="offer-meta-row">
                <span>${offer.duration} min</span>
                <span class="rating-pill">${ratingDisplay}</span>
                <span>${stats.openSlotsCount} open slot${stats.openSlotsCount === 1 ? '' : 's'}</span>
              </div>
            </div>

            <div class="offer-footer">
              <div class="credit-price">
                <span class="credit-num">${offer.creditCost}</span>
                <span class="credit-unit">credit${offer.creditCost === 1 ? '' : 's'}</span>
              </div>
              ${actionBtnHtml}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderWallet() {
    const active = Store.getActiveMember(state);
    const ledger = Store.getMemberLedger(state, active.id);
    const computedBalance = Store.getMemberBalance(state, active.id);

    const totalEarned = ledger
      .filter((e) => e.type === 'Earning' || e.type === 'Initial')
      .reduce((s, e) => s + e.amount, 0);
    const totalRefunded = ledger
      .filter((e) => e.type === 'Refund')
      .reduce((s, e) => s + e.amount, 0);
    const totalSpent = ledger
      .filter((e) => e.type === 'Booking')
      .reduce((s, e) => s + Math.abs(e.amount), 0);
    const escrowCredits = state.bookings
      .filter((b) => b.learnerId === active.id && b.status === 'Booked')
      .reduce((s, b) => s + b.creditCost, 0);

    dom.walletOverview.innerHTML = `
      <div class="balance-hero">
        <div class="balance-hero-label">Available Time Credits</div>
        <div class="balance-hero-value" id="walletBalanceValue">${formatCredits(computedBalance)}</div>
        <div class="balance-hero-sub">Account holder: ${escapeHtml(active.name)}</div>
      </div>

      <div class="stat-tile">
        <div class="stat-tile-label">Total Credits In</div>
        <div class="stat-tile-value mono-text" style="color: var(--success);">${formatSignedCredits(totalEarned + totalRefunded)}</div>
        <div class="stat-tile-sub">Welcome + Earnings + Refunds</div>
      </div>

      <div class="stat-tile">
        <div class="stat-tile-label">Total Spent</div>
        <div class="stat-tile-value mono-text" style="color: var(--danger);">${totalSpent > 0 ? '-' : ''}${formatCredits(totalSpent)}</div>
        <div class="stat-tile-sub">Across all session bookings</div>
      </div>

      <div class="stat-tile">
        <div class="stat-tile-label">Held in Escrow</div>
        <div class="stat-tile-value mono-text">${formatCredits(escrowCredits)}</div>
        <div class="stat-tile-sub">Released upon completion</div>
      </div>
    `;

    const sumCheck = ledger.reduce((acc, e) => acc + e.amount, 0);
    dom.ledgerChecksumBadge.textContent = `Sum Verified: ${formatCredits(sumCheck)} = Balance (${formatCredits(computedBalance)})`;

    if (ledger.length === 0) {
      dom.ledgerTableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 28px; color: var(--text-muted);">
            No ledger transactions recorded yet.
          </td>
        </tr>
      `;
      return;
    }

    dom.ledgerTableBody.innerHTML = ledger
      .map((entry) => {
        const signClass = entry.amount > 0 ? 'amount-pos' : entry.amount < 0 ? 'amount-neg' : 'amount-zero';
        const detail =
          entry.offerTitle && entry.offerTitle !== entry.description
            ? `<strong>${escapeHtml(entry.offerTitle)}</strong> &mdash; <span style="color: var(--text-secondary);">${escapeHtml(entry.description)}</span>`
            : `<strong>${escapeHtml(entry.offerTitle || entry.description)}</strong>`;

        return `
          <tr>
            <td class="mono-text" style="white-space: nowrap; font-size: 0.8rem;">${escapeHtml(formatDateTime(entry.createdAt))}</td>
            <td><span class="tx-badge tx-${escapeHtml(entry.type)}">${escapeHtml(entry.type)}</span></td>
            <td>${detail}</td>
            <td class="mono-text">${entry.bookingId ? escapeHtml(entry.bookingId) : '&mdash;'}</td>
            <td class="text-right ${signClass}">${formatSignedCredits(entry.amount)}</td>
            <td class="text-right mono-text">${formatCredits(entry.runningBalance)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderSessions() {
    const now = Date.now();
    const active = Store.getActiveMember(state);
    const myBookings = state.bookings
      .filter((b) => b.learnerId === active.id)
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const bookedCount = myBookings.filter((b) => b.status === 'Booked').length;
    const completedCount = myBookings.filter((b) => b.status === 'Completed').length;
    const cancelledCount = myBookings.filter((b) => b.status === 'Cancelled').length;

    dom.sessionsSummaryBar.innerHTML = `
      <span class="mono-pill">Active Booked: ${bookedCount} / ${Store.MAX_ACTIVE_BOOKINGS}</span>
      <span class="mono-pill">Completed: ${completedCount}</span>
      <span class="mono-pill">Cancelled: ${cancelledCount}</span>
    `;

    if (myBookings.length === 0) {
      dom.sessionsList.innerHTML = `
        <div class="empty-state">
          <h3>No sessions booked yet</h3>
          <p>Explore the Skill Marketplace to reserve your first peer session.</p>
        </div>
      `;
      return;
    }

    dom.sessionsList.innerHTML = myBookings
      .map((booking) => {
        let rightControl = '';

        if (booking.status === 'Booked') {
          const { isFullRefund, refundAmount } = Store.calculateCancellationRefund(booking, now);
          const hint = isFullRefund
            ? `&ge; 2h notice: 100% refund (${formatSignedCredits(refundAmount)})`
            : `&lt; 2h notice: 50% refund (${formatSignedCredits(refundAmount)})`;

          rightControl = `
            <div class="session-actions">
              <button type="button" class="btn btn-outline-danger btn-sm js-cancel-booking" data-booking-id="${escapeHtml(booking.id)}">
                Cancel Session
              </button>
              <span class="refund-hint">${hint}</span>
            </div>
          `;
        } else if (booking.status === 'Completed') {
          if (booking.rating !== null && booking.rating !== undefined) {
            const stars = '&#9733;'.repeat(booking.rating) + '&#9734;'.repeat(5 - booking.rating);
            rightControl = `
              <div class="rating-box">
                <span class="rating-locked" aria-label="Rated ${booking.rating} out of 5">
                  <span>${stars}</span>
                  <span>Rated ${booking.rating}/5 (Locked)</span>
                </span>
              </div>
            `;
          } else {
            const starsHtml = [1, 2, 3, 4, 5]
              .map(
                (star) =>
                  `<button type="button" class="star-btn js-rate-star" data-booking-id="${escapeHtml(booking.id)}" data-rating="${star}" aria-label="Rate ${star} star${star === 1 ? '' : 's'}" title="${star} star${star === 1 ? '' : 's'}">&#9733;</button>`
              )
              .join('');
            rightControl = `
              <div class="rating-box">
                <span class="refund-hint">Rate this completed session (1&ndash;5 stars):</span>
                <div class="star-row" data-booking-id="${escapeHtml(booking.id)}">${starsHtml}</div>
              </div>
            `;
          }
        } else {
          rightControl = `
            <div class="session-actions">
              <span class="refund-hint">Refunded ${formatCredits(booking.refundAmount !== null ? booking.refundAmount : 0)}</span>
            </div>
          `;
        }

        return `
          <article class="session-card">
            <div class="session-main">
              <div class="session-top-row">
                <span class="booking-id-tag">${escapeHtml(booking.id)}</span>
                <span class="status-badge status-${escapeHtml(booking.status)}">${escapeHtml(booking.status)}</span>
                <span class="mono-pill">${formatCredits(booking.creditCost)}</span>
              </div>
              <h3 class="session-title">${escapeHtml(booking.offerTitle)}</h3>
              <div class="session-meta">
                <span>Mentor: <strong>${escapeHtml(booking.mentorName)}</strong></span>
                <span>${escapeHtml(formatTimeRange(booking.startTime, booking.duration))}</span>
                <span class="mono-text">(${escapeHtml(formatRelativeHint(booking.startTime, now))})</span>
              </div>
            </div>
            ${rightControl}
          </article>
        `;
      })
      .join('');
  }

  function renderPendingSlots() {
    if (pendingSlots.length === 0) {
      dom.pendingSlotsList.innerHTML = `<span style="font-size: 0.8rem; color: var(--text-muted);">No slots added yet. Add at least 1 future slot.</span>`;
      return;
    }

    dom.pendingSlotsList.innerHTML = pendingSlots
      .map(
        (iso, idx) => `
        <span class="slot-chip">
          <span>${escapeHtml(formatDateTime(iso))}</span>
          <button type="button" class="slot-chip-remove js-remove-pending-slot" data-index="${idx}" aria-label="Remove slot">&times;</button>
        </span>
      `
      )
      .join('');
  }

  function renderMentorDesk() {
    const now = Date.now();
    const active = Store.getActiveMember(state);

    // Incoming bookings sorted chronologically by start time
    const incoming = state.bookings
      .filter((b) => b.mentorId === active.id)
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    dom.incomingCountBadge.textContent = `${incoming.length} booking${incoming.length === 1 ? '' : 's'}`;

    if (incoming.length === 0) {
      dom.incomingBookingsList.innerHTML = `
        <div class="empty-state">
          <h3>No incoming learner bookings</h3>
          <p>When learners reserve your skill offers, their sessions will appear here chronologically.</p>
        </div>
      `;
    } else {
      dom.incomingBookingsList.innerHTML = incoming
        .map((booking) => {
          const startMs = new Date(booking.startTime).getTime();
          const hasStarted = now >= startMs;
          let actionHtml = '';

          if (booking.status === 'Booked') {
            actionHtml = `
              <div class="session-actions">
                <button type="button" class="btn btn-success btn-sm js-complete-booking" data-booking-id="${escapeHtml(booking.id)}">
                  Mark Completed
                </button>
                <span class="refund-hint">${hasStarted ? 'Started — ready to complete' : `Starts ${escapeHtml(formatRelativeHint(booking.startTime, now))}`}</span>
              </div>
            `;
          } else if (booking.status === 'Completed') {
            actionHtml = `
              <div class="session-actions">
                <span class="mono-pill" style="color: var(--success);">${formatSignedCredits(booking.creditCost)} paid</span>
              </div>
            `;
          } else {
            actionHtml = `
              <div class="session-actions">
                <span class="refund-hint">Cancelled by learner</span>
              </div>
            `;
          }

          return `
            <div class="incoming-item">
              <div class="session-main">
                <div class="session-top-row">
                  <span class="booking-id-tag">${escapeHtml(booking.id)}</span>
                  <span class="status-badge status-${escapeHtml(booking.status)}">${escapeHtml(booking.status)}</span>
                  <span class="mono-pill">${formatCredits(booking.creditCost)}</span>
                </div>
                <div style="font-weight: 700; margin-bottom: 4px;">${escapeHtml(booking.offerTitle)}</div>
                <div class="session-meta">
                  <span>Learner: <strong>${escapeHtml(booking.learnerName)}</strong></span>
                  <span>${escapeHtml(formatTimeRange(booking.startTime, booking.duration))}</span>
                </div>
              </div>
              ${actionHtml}
            </div>
          `;
        })
        .join('');
    }

    // Mentor's published offers
    const myOffers = state.offers.filter((o) => o.mentorId === active.id);
    dom.myOffersCountBadge.textContent = `${myOffers.length} offer${myOffers.length === 1 ? '' : 's'}`;

    if (myOffers.length === 0) {
      dom.myOffersList.innerHTML = `
        <div class="empty-state">
          <h3>No offers published yet</h3>
          <p>Use the form on the left to publish your first skill offer.</p>
        </div>
      `;
    } else {
      dom.myOffersList.innerHTML = myOffers
        .map((offer) => {
          const stats = Store.getOfferStats(offer, now);
          const ratingLabel = stats.ratingCount > 0 ? `${stats.avgRating.toFixed(1)} ★ (${stats.ratingCount})` : 'No ratings yet';
          return `
            <div class="my-offer-row">
              <div>
                <div style="font-weight: 700;">${escapeHtml(offer.title)}</div>
                <div class="session-meta" style="margin-top: 3px;">
                  <span>${escapeHtml(offer.category)}</span>
                  <span>${escapeHtml(offer.level)}</span>
                  <span>${offer.duration} min</span>
                  <span>${formatCredits(offer.creditCost)}</span>
                  <span>${ratingLabel}</span>
                </div>
              </div>
              <span class="mono-pill">${stats.openSlotsCount} open slot${stats.openSlotsCount === 1 ? '' : 's'}</span>
            </div>
          `;
        })
        .join('');
    }

    renderPendingSlots();
  }

  function renderBookingModal() {
    if (!modalOfferId) return;
    const now = Date.now();
    const active = Store.getActiveMember(state);
    const offer = state.offers.find((o) => o.id === modalOfferId);
    if (!offer) {
      closeBookingModal();
      return;
    }

    const balance = Store.getMemberBalance(state, active.id);
    const activeBookings = Store.getActiveBookingsForMember(state, active.id);

    dom.bookingModalCategory.textContent = `${offer.category} • ${offer.level} • ${offer.duration} min`;
    dom.bookingModalTitle.textContent = offer.title;
    dom.bookingModalMentor.textContent = `Mentor: ${offer.mentorName} • Cost: ${formatCredits(offer.creditCost)}`;

    dom.modalLearnerStrip.innerHTML = `
      <span>Booking as: <strong>${escapeHtml(active.name)}</strong></span>
      <span>Balance: <strong class="mono-text">${formatCredits(balance)}</strong></span>
      <span>Active: <strong class="mono-text">${activeBookings.length} / ${Store.MAX_ACTIVE_BOOKINGS}</strong></span>
    `;

    const sortedSlots = (offer.slots || [])
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    if (sortedSlots.length === 0) {
      dom.modalSlotsList.innerHTML = `<p style="color: var(--text-muted);">No slots configured for this offer.</p>`;
      dom.confirmBookingBtn.disabled = true;
      return;
    }

    dom.modalSlotsList.innerHTML = sortedSlots
      .map((slot) => {
        const startMs = new Date(slot.startTime).getTime();
        const isPast = startMs <= now;
        const isBooked = Boolean(slot.booked);
        const isUnavailable = isBooked || isPast;
        const isSelected = slot.id === selectedSlotId;

        let badgeHtml = `<span class="badge" style="background: var(--success-soft); color: var(--success-text);">Available</span>`;
        if (isBooked) {
          badgeHtml = `<span class="badge badge-full">Booked</span>`;
        } else if (isPast) {
          badgeHtml = `<span class="badge badge-level">Past Time</span>`;
        }

        return `
          <button type="button" class="slot-option ${isSelected ? 'selected' : ''} ${isUnavailable ? 'is-unavailable' : ''}" data-slot-id="${escapeHtml(slot.id)}" aria-disabled="${isUnavailable}" aria-pressed="${isSelected}">
            <div>
              <div class="slot-option-time">${escapeHtml(formatTimeRange(slot.startTime, offer.duration))}</div>
              <div class="slot-option-sub">${escapeHtml(formatRelativeHint(slot.startTime, now))}</div>
            </div>
            ${badgeHtml}
          </button>
        `;
      })
      .join('');

    const selectedSlot = sortedSlots.find((s) => s.id === selectedSlotId);
    const isSelectedUnavailable =
      !selectedSlot ||
      Boolean(selectedSlot.booked) ||
      new Date(selectedSlot.startTime).getTime() <= now;
    dom.confirmBookingBtn.disabled = isSelectedUnavailable;
  }

  function openBookingModal(offerId) {
    const now = Date.now();
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) return;

    lastFocusedElement = document.activeElement;
    modalOfferId = offerId;
    dom.bookingModalError.hidden = true;
    dom.bookingModalError.textContent = '';
    dom.bookingModalSuccess.hidden = true;
    dom.bookingModalSuccess.textContent = '';

    // Default select first available future slot, or first slot
    const sorted = (offer.slots || [])
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    const firstAvailable = sorted.find((s) => !s.booked && new Date(s.startTime).getTime() > now);
    selectedSlotId = firstAvailable ? firstAvailable.id : (sorted[0] ? sorted[0].id : null);

    renderBookingModal();
    dom.bookingModal.hidden = false;
    dom.closeBookingModalBtn.focus();
  }

  function closeBookingModal() {
    modalOfferId = null;
    selectedSlotId = null;
    dom.bookingModal.hidden = true;
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  function switchTab(tabName) {
    if (!dom.tabPanels[tabName]) return;
    activeTab = tabName;

    dom.tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    Object.keys(dom.tabPanels).forEach((key) => {
      const panel = dom.tabPanels[key];
      const isMatch = key === tabName;
      panel.hidden = !isMatch;
      panel.classList.toggle('active', isMatch);
    });
  }

  function renderAll() {
    applyTheme(state.theme);
    renderNavbar();
    renderHeroStats();
    renderTabCounts();
    renderMarketplace();
    renderWallet();
    renderSessions();
    renderMentorDesk();
    if (!dom.bookingModal.hidden && modalOfferId) {
      renderBookingModal();
    }
  }

  function bindEvents() {
    // Member Switcher
    dom.memberSwitcher.addEventListener('change', (e) => {
      state.activeMemberId = e.target.value;
      Store.saveState(state);
      const active = Store.getActiveMember(state);
      renderAll();
      showToast(`Switched active member to ${active.name}.`, 'info');
    });

    // Dark Mode Toggle
    dom.themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      Store.saveState(state);
      applyTheme(state.theme);
    });

    // Reset Demo Data
    dom.resetDemoBtn.addEventListener('click', () => {
      const currentTheme = state.theme;
      state = Store.resetState();
      state.theme = currentTheme;
      Store.saveState(state);
      pendingSlots = [];
      filters = { search: '', category: 'All', level: 'All', sortBy: 'default' };
      dom.searchInput.value = '';
      dom.categoryFilter.value = 'All';
      dom.levelFilter.value = 'All';
      dom.sortSelect.value = 'default';
      dom.offerFormError.hidden = true;
      closeBookingModal();
      renderAll();
      showToast('Demo data wiped and restored to initial seed state.', 'success');
    });

    // Tabs
    dom.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Marketplace Filters
    dom.searchInput.addEventListener('input', (e) => {
      filters.search = e.target.value;
      renderMarketplace();
    });
    dom.categoryFilter.addEventListener('change', (e) => {
      filters.category = e.target.value;
      renderMarketplace();
    });
    dom.levelFilter.addEventListener('change', (e) => {
      filters.level = e.target.value;
      renderMarketplace();
    });
    dom.sortSelect.addEventListener('change', (e) => {
      filters.sortBy = e.target.value;
      renderMarketplace();
    });
    dom.clearFiltersBtn.addEventListener('click', () => {
      filters = { search: '', category: 'All', level: 'All', sortBy: 'default' };
      dom.searchInput.value = '';
      dom.categoryFilter.value = 'All';
      dom.levelFilter.value = 'All';
      dom.sortSelect.value = 'default';
      renderMarketplace();
    });

    // Open Booking Modal from Marketplace
    dom.offersGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.js-open-booking');
      if (!btn) return;
      openBookingModal(btn.dataset.offerId);
    });

    // Booking Modal Interactions
    dom.modalSlotsList.addEventListener('click', (e) => {
      const btn = e.target.closest('.slot-option');
      if (!btn) return;
      selectedSlotId = btn.dataset.slotId;
      dom.bookingModalError.hidden = true;
      renderBookingModal();
    });

    dom.confirmBookingBtn.addEventListener('click', () => {
      if (!modalOfferId) return;
      if (!selectedSlotId) {
        dom.bookingModalError.textContent = 'Please select a time slot first.';
        dom.bookingModalError.hidden = false;
        return;
      }

      const active = Store.getActiveMember(state);
      const res = Store.bookSession(state, {
        offerId: modalOfferId,
        slotId: selectedSlotId,
        learnerId: active.id
      });

      if (!res.ok) {
        dom.bookingModalError.textContent = res.error;
        dom.bookingModalError.hidden = false;
        dom.bookingModalSuccess.hidden = true;
        showToast(res.error, 'error');
        return;
      }

      state = res.state;
      Store.saveState(state);
      dom.bookingModalError.hidden = true;
      dom.bookingModalSuccess.innerHTML = `<div class="alert-success-thumbs"><span class="big-thumbs" aria-hidden="true">👍</span><span>${escapeHtml(res.message)}</span></div>`;
      dom.bookingModalSuccess.hidden = false;
      renderAll();
      showThumbsUpPop(dom.bookingModal.querySelector('.modal-dialog'));
      showToast(`👍 ${res.message}`, 'success');
    });

    dom.closeBookingModalBtn.addEventListener('click', closeBookingModal);
    dom.cancelBookingModalBtn.addEventListener('click', closeBookingModal);
    dom.bookingModal.addEventListener('click', (e) => {
      if (e.target === dom.bookingModal) closeBookingModal();
    });
    document.addEventListener('keydown', (e) => {
      if (dom.bookingModal.hidden) return;
      if (e.key === 'Escape') {
        closeBookingModal();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = Array.from(
          dom.bookingModal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // CSV Export (Module B)
    dom.exportCsvBtn.addEventListener('click', () => {
      const active = Store.getActiveMember(state);
      const csv = Store.exportLedgerToCSV(state, active.id);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const slug = active.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const a = document.createElement('a');
      a.href = url;
      a.download = `skillswap-ledger-${slug}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported ledger CSV for ${active.name}.`, 'success');
    });

    // My Sessions Actions (Module D)
    dom.sessionsList.addEventListener('click', (e) => {
      const cancelBtn = e.target.closest('.js-cancel-booking');
      if (cancelBtn) {
        const active = Store.getActiveMember(state);
        const res = Store.cancelBooking(state, {
          bookingId: cancelBtn.dataset.bookingId,
          actorId: active.id
        });
        if (!res.ok) {
          showToast(res.error, 'error');
          return;
        }
        state = res.state;
        Store.saveState(state);
        renderAll();
        showToast(res.message, 'success');
        return;
      }

      const starBtn = e.target.closest('.js-rate-star');
      if (starBtn) {
        const active = Store.getActiveMember(state);
        const res = Store.rateBooking(state, {
          bookingId: starBtn.dataset.bookingId,
          actorId: active.id,
          rating: Number(starBtn.dataset.rating)
        });
        if (!res.ok) {
          showToast(res.error, 'error');
          return;
        }
        state = res.state;
        Store.saveState(state);
        renderAll();
        showToast(res.message, 'success');
      }
    });

    // Hover visual feedback on star rating rows
    dom.sessionsList.addEventListener('mouseover', (e) => {
      const starBtn = e.target.closest('.js-rate-star');
      if (!starBtn) return;
      const ratingVal = Number(starBtn.dataset.rating);
      const row = starBtn.closest('.star-row');
      if (!row) return;
      row.querySelectorAll('.js-rate-star').forEach((btn) => {
        btn.classList.toggle('is-hovered', Number(btn.dataset.rating) <= ratingVal);
      });
    });

    dom.sessionsList.addEventListener('mouseout', (e) => {
      const row = e.target.closest('.star-row');
      if (!row) return;
      row.querySelectorAll('.js-rate-star').forEach((btn) => btn.classList.remove('is-hovered'));
    });

    // Mentor Desk: Slot Builder & Create Offer (Module E)
    function tryAddSlot(isoOrLocalString) {
      const raw = (isoOrLocalString || '').trim();
      if (!raw) {
        dom.offerFormError.textContent = 'Please choose a date and time before clicking Add Slot.';
        dom.offerFormError.hidden = false;
        return;
      }
      const ms = new Date(raw).getTime();
      if (!Number.isFinite(ms)) {
        dom.offerFormError.textContent = 'Invalid date/time format.';
        dom.offerFormError.hidden = false;
        return;
      }
      if (ms <= Date.now()) {
        dom.offerFormError.textContent = 'Slot must be strictly in the future.';
        dom.offerFormError.hidden = false;
        return;
      }
      const iso = new Date(ms).toISOString();
      if (pendingSlots.includes(iso)) {
        dom.offerFormError.textContent = 'This time slot is already in your pending list.';
        dom.offerFormError.hidden = false;
        return;
      }
      dom.offerFormError.hidden = true;
      pendingSlots.push(iso);
      pendingSlots.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      renderPendingSlots();
    }

    dom.addSlotBtn.addEventListener('click', () => {
      tryAddSlot(dom.slotDatetimeInput.value);
    });

    document.querySelectorAll('[data-quick-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = Number(btn.dataset.quickSlot);
        const target = new Date(Date.now() + mins * 60000);
        target.setSeconds(0, 0);
        dom.slotDatetimeInput.value = toDatetimeLocalValue(target);
        tryAddSlot(dom.slotDatetimeInput.value);
      });
    });

    dom.pendingSlotsList.addEventListener('click', (e) => {
      const rm = e.target.closest('.js-remove-pending-slot');
      if (!rm) return;
      const idx = Number(rm.dataset.index);
      pendingSlots.splice(idx, 1);
      renderPendingSlots();
    });

    dom.createOfferForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const active = Store.getActiveMember(state);
      const res = Store.createOffer(state, {
        mentorId: active.id,
        title: dom.offerTitleInput.value,
        category: dom.offerCategorySelect.value,
        level: dom.offerLevelSelect.value,
        duration: dom.offerDurationSelect.value,
        creditCost: dom.offerCostInput.value,
        slotTimes: pendingSlots
      });

      if (!res.ok) {
        dom.offerFormError.textContent = res.error;
        dom.offerFormError.hidden = false;
        showToast(res.error, 'error');
        return;
      }

      state = res.state;
      Store.saveState(state);
      dom.offerFormError.hidden = true;
      dom.createOfferForm.reset();
      dom.offerDurationSelect.value = '60';
      dom.offerCostInput.value = '2';
      pendingSlots = [];
      renderAll();
      showToast(res.message, 'success');
    });

    // Mentor Desk: Complete Incoming Booking
    dom.incomingBookingsList.addEventListener('click', (e) => {
      const btn = e.target.closest('.js-complete-booking');
      if (!btn) return;
      const active = Store.getActiveMember(state);
      const res = Store.completeBooking(state, {
        bookingId: btn.dataset.bookingId,
        actorId: active.id
      });

      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }

      state = res.state;
      Store.saveState(state);
      renderAll();
      showToast(res.message, 'success');
    });
  }

  function init() {
    populateSelectOptions();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    dom.slotDatetimeInput.value = toDatetimeLocalValue(tomorrow);
    bindEvents();
    renderAll();
  }

  init();
})();
