/**
 * Bigwin Digital - Core Interactive Functionality
 * Tagline: "Grand Your Brand Day."
 * Includes: ROI Calculator, Multi-step Audit Modal, Pricing Toggle, Case Study Filters,
 * Interactive Call Booking, FAQ Accordions, and Social Proof Toasts.
 */

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    initRoiCalculator();
    initAuditModal();
    initPricingToggle();
    initCaseStudyFilters();
    initCalendarScheduler();
    initFaqAccordion();
    initMobileMenu();
    initSocialProofToast();
    initStatCounters();
  });
} else {
  console.log('\n==================================================');
  console.log('  [Bigwin Digital Notice]');
  console.log('  js/app.js is a frontend browser script.');
  console.log('  To launch the local web server, run:');
  console.log('     node server.js');
  console.log('==================================================\n');
}

/* ==========================================================================
   1. Interactive ROI & Revenue Calculator
   ========================================================================== */
function initRoiCalculator() {
  const adSpendInput = document.getElementById('calc-ad-spend');
  const aovInput = document.getElementById('calc-aov');
  const convRateSelect = document.getElementById('calc-conv-rate');

  const adSpendDisplay = document.getElementById('display-ad-spend');
  const aovDisplay = document.getElementById('display-aov');
  
  const projectedRevenueEl = document.getElementById('calc-projected-revenue');
  const projectedOrdersEl = document.getElementById('calc-projected-orders');
  const projectedRoasEl = document.getElementById('calc-projected-roas');
  const netGrowthEl = document.getElementById('calc-net-growth');
  const claimStrategyBtn = document.getElementById('calc-claim-btn');

  if (!adSpendInput || !aovInput) return;

  function calculate() {
    const adSpend = parseFloat(adSpendInput.value) || 5000;
    const aov = parseFloat(aovInput.value) || 85;
    const convRate = parseFloat(convRateSelect ? convRateSelect.value : 2.5);

    // Update slider label texts
    adSpendDisplay.textContent = `$${adSpend.toLocaleString()}`;
    aovDisplay.textContent = `$${aov.toLocaleString()}`;

    // Dynamic ROAS calculation algorithm for e-commerce DTC
    // Larger ad spends yield high volume, optimized campaigns yield blended 3.4x to 5.2x
    let roasMultiplier = 3.6;
    if (convRate >= 3.5) roasMultiplier = 4.8;
    else if (convRate >= 2.5) roasMultiplier = 4.1;
    else roasMultiplier = 3.4;

    // Adjust slightly by spend efficiency
    if (adSpend > 20000) roasMultiplier += 0.3;

    const projectedRevenue = Math.round(adSpend * roasMultiplier);
    const projectedOrders = Math.round(projectedRevenue / aov);
    const netGrowth = projectedRevenue - adSpend;

    // Display formatted outputs with countup effect
    projectedRevenueEl.textContent = `$${projectedRevenue.toLocaleString()}`;
    projectedOrdersEl.textContent = `${projectedOrders.toLocaleString()} orders`;
    projectedRoasEl.textContent = `${roasMultiplier.toFixed(1)}x ROAS`;
    netGrowthEl.textContent = `+$${netGrowth.toLocaleString()}`;

    if (claimStrategyBtn) {
      claimStrategyBtn.setAttribute('data-spend', adSpend);
      claimStrategyBtn.setAttribute('data-target-rev', projectedRevenue);
    }
  }

  adSpendInput.addEventListener('input', calculate);
  aovInput.addEventListener('input', calculate);
  if (convRateSelect) convRateSelect.addEventListener('change', calculate);

  if (claimStrategyBtn) {
    claimStrategyBtn.addEventListener('click', () => {
      const spend = claimStrategyBtn.getAttribute('data-spend');
      const rev = claimStrategyBtn.getAttribute('data-target-rev');
      openAuditModalWithPreset({ spend, rev });
    });
  }

  // Initial calculation
  calculate();
}

/* ==========================================================================
   2. Multi-Step Free Marketing & Website Audit Modal
   ========================================================================== */
function initAuditModal() {
  const modal = document.getElementById('audit-modal');
  const openButtons = document.querySelectorAll('[data-open-audit-modal]');
  const closeButtons = document.querySelectorAll('[data-close-audit-modal]');
  const nextButtons = document.querySelectorAll('[data-audit-next]');
  const prevButtons = document.querySelectorAll('[data-audit-prev]');
  const form = document.getElementById('audit-form');

  if (!modal) return;

  window.openAuditModalWithPreset = function(presets = {}) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    if (presets.spend) {
      const notesField = document.getElementById('audit-notes');
      if (notesField) {
        notesField.value = `Target monthly ad budget: $${parseInt(presets.spend).toLocaleString()} | Aiming for $${parseInt(presets.rev).toLocaleString()} monthly revenue.`;
      }
    }
  };

  openButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  });

  closeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    });
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  });

  let currentStep = 1;
  const totalSteps = 3;

  function showStep(step) {
    for (let i = 1; i <= totalSteps; i++) {
      const stepEl = document.getElementById(`audit-step-${i}`);
      const stepPill = document.getElementById(`step-indicator-${i}`);
      if (stepEl) {
        if (i === step) {
          stepEl.classList.remove('hidden');
          stepEl.classList.add('block');
        } else {
          stepEl.classList.add('hidden');
          stepEl.classList.remove('block');
        }
      }
      if (stepPill) {
        if (i <= step) {
          stepPill.classList.add('bg-green-500', 'text-black', 'font-bold');
          stepPill.classList.remove('bg-zinc-800', 'text-zinc-400');
        } else {
          stepPill.classList.remove('bg-green-500', 'text-black', 'font-bold');
          stepPill.classList.add('bg-zinc-800', 'text-zinc-400');
        }
      }
    }
    currentStep = step;
  }

  nextButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Validate step 1 if required
      if (currentStep === 1) {
        const urlInput = document.getElementById('audit-website-url');
        if (urlInput && !urlInput.value.trim()) {
          urlInput.focus();
          urlInput.classList.add('ring-2', 'ring-red-500');
          setTimeout(() => urlInput.classList.remove('ring-2', 'ring-red-500'), 2000);
          return;
        }
      }
      if (currentStep < totalSteps) {
        showStep(currentStep + 1);
      }
    });
  });

  prevButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentStep > 1) {
        showStep(currentStep - 1);
      }
    });
  });

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-black inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Analyzing Store Data...
        `;
      }

      setTimeout(() => {
        // Show success state
        document.getElementById('audit-step-3').classList.add('hidden');
        const successState = document.getElementById('audit-step-success');
        if (successState) {
          successState.classList.remove('hidden');
          successState.classList.add('block');
        }
      }, 1200);
    });
  }
}

/* ==========================================================================
   3. Pricing Toggle (Monthly vs Quarterly - 15% discount)
   ========================================================================== */
function initPricingToggle() {
  const toggle = document.getElementById('pricing-toggle');
  if (!toggle) return;

  const starterPrice = document.getElementById('price-starter');
  const scalePrice = document.getElementById('price-scale');
  const enterprisePrice = document.getElementById('price-enterprise');
  const durationLabels = document.querySelectorAll('.pricing-duration');

  toggle.addEventListener('change', () => {
    const isQuarterly = toggle.checked;

    if (isQuarterly) {
      if (starterPrice) starterPrice.textContent = '$2,125';
      if (scalePrice) scalePrice.textContent = '$3,825';
      if (enterprisePrice) enterprisePrice.textContent = '$6,375';
      durationLabels.forEach(el => el.textContent = '/ month (billed quarterly)');
    } else {
      if (starterPrice) starterPrice.textContent = '$2,500';
      if (scalePrice) scalePrice.textContent = '$4,500';
      if (enterprisePrice) enterprisePrice.textContent = '$7,500';
      durationLabels.forEach(el => el.textContent = '/ month');
    }
  });
}

/* ==========================================================================
   4. Case Study Category Filters
   ========================================================================== */
function initCaseStudyFilters() {
  const filterButtons = document.querySelectorAll('[data-case-filter]');
  const caseCards = document.querySelectorAll('[data-case-category]');

  if (!filterButtons.length) return;

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Toggle active button style
      filterButtons.forEach(b => {
        b.classList.remove('bg-green-500', 'text-black', 'font-bold');
        b.classList.add('bg-zinc-900', 'text-zinc-400', 'border', 'border-zinc-800');
      });
      btn.classList.add('bg-green-500', 'text-black', 'font-bold');
      btn.classList.remove('bg-zinc-900', 'text-zinc-400', 'border-zinc-800');

      const filterValue = btn.getAttribute('data-case-filter');

      caseCards.forEach(card => {
        const categories = card.getAttribute('data-case-category').split(' ');
        if (filterValue === 'all' || categories.includes(filterValue)) {
          card.classList.remove('hidden');
          card.style.opacity = '0';
          setTimeout(() => {
            card.style.transition = 'opacity 0.4s ease';
            card.style.opacity = '1';
          }, 50);
        } else {
          card.classList.add('hidden');
        }
      });
    });
  });
}

/* ==========================================================================
   5. Interactive Discovery Call Scheduler (IST Timezone & Dynamic Days)
   ========================================================================== */
function initCalendarScheduler() {
  const dayButtons = document.querySelectorAll('[data-calendar-day]');
  const slotButtons = document.querySelectorAll('[data-time-slot]');
  const bookingConfirmBtn = document.getElementById('book-call-confirm-btn');
  const selectedDetailsEl = document.getElementById('selected-slot-details');
  const bookingSuccessEl = document.getElementById('booking-confirmed-card');
  const bookingInterfaceEl = document.getElementById('booking-calendar-card');

  if (!dayButtons.length || !slotButtons.length) return;

  // 1. Precise IST Date calculation (Asia/Kolkata = UTC+5:30)
  function getNowIST() {
    try {
      const istStr = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
      return new Date(istStr);
    } catch (e) {
      const now = new Date();
      const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
      return new Date(utc + (330 * 60000));
    }
  }

  const nowIST = getNowIST();
  const day0 = new Date(nowIST);
  const day1 = new Date(nowIST); day1.setDate(day1.getDate() + 1);
  const day2 = new Date(nowIST); day2.setDate(day2.getDate() + 2);

  const day0Weekday = day0.toLocaleDateString('en-US', { weekday: 'long' });
  const day1Weekday = day1.toLocaleDateString('en-US', { weekday: 'long' });
  const day2Weekday = day2.toLocaleDateString('en-US', { weekday: 'long' });

  // 2. Make "In 2 Days" dynamic as per the day
  const day2Btn = document.getElementById('cal-day-2') || dayButtons[2];
  if (day2Btn) {
    day2Btn.setAttribute('data-calendar-day', day2Weekday);
    const spans = day2Btn.querySelectorAll('span');
    if (spans[0]) spans[0].textContent = 'In 2 Days';
    if (spans[1]) spans[1].textContent = day2Weekday;
  }

  // Count available slots for Today in IST
  let todayRemainingSlots = 0;
  slotButtons.forEach(btn => {
    const h = parseInt(btn.getAttribute('data-hour') || '0', 10);
    const m = parseInt(btn.getAttribute('data-minute') || '0', 10);
    const isPast = (nowIST.getHours() > h) || (nowIST.getHours() === h && nowIST.getMinutes() >= m);
    if (!isPast) todayRemainingSlots++;
  });

  const day0Btn = document.getElementById('cal-day-0') || dayButtons[0];
  if (day0Btn) {
    day0Btn.setAttribute('data-calendar-day', 'Today');
    const spans = day0Btn.querySelectorAll('span');
    if (spans[1]) {
      spans[1].textContent = todayRemainingSlots > 0 ? (todayRemainingSlots + ' Slots') : 'No Slots';
    }
  }

  // Set default selection
  let selectedDay = 'Tomorrow';
  let selectedTime = '09:00 AM IST';

  function updateSlotDisplay() {
    if (selectedDetailsEl) {
      selectedDetailsEl.textContent = selectedDay + ' at ' + selectedTime;
    }
  }

  // Helper to ensure 100% consistent colors for slot states
  function applySlotStyle(btn, state) {
    if (state === 'selected') {
      btn.disabled = false;
      btn.removeAttribute('aria-disabled');
      btn.style.setProperty('background', '#FF6B61', 'important');
      btn.style.setProperty('color', '#FFFFFF', 'important');
      btn.style.setProperty('border-color', '#FF6B61', 'important');
      btn.style.setProperty('font-weight', '700', 'important');
      btn.style.setProperty('opacity', '1', 'important');
      btn.style.setProperty('text-decoration', 'none', 'important');
      btn.style.setProperty('cursor', 'pointer', 'important');
      btn.style.setProperty('pointer-events', 'auto', 'important');
      btn.title = '';
    } else if (state === 'disabled') {
      btn.disabled = true;
      btn.setAttribute('aria-disabled', 'true');
      btn.style.setProperty('background', '#0a0e0b', 'important');
      btn.style.setProperty('color', '#52525b', 'important');
      btn.style.setProperty('border-color', 'rgba(81, 43, 120, .28)', 'important');
      btn.style.setProperty('font-weight', '600', 'important');
      btn.style.setProperty('opacity', '0.35', 'important');
      btn.style.setProperty('text-decoration', 'none', 'important');
      btn.style.setProperty('cursor', 'not-allowed', 'important');
      btn.style.setProperty('pointer-events', 'none', 'important');
      btn.title = 'This slot has already passed for today in IST';
    } else { // 'available' - all unselected available buttons share the exact same clean light text color
      btn.disabled = false;
      btn.removeAttribute('aria-disabled');
      btn.style.setProperty('background', '#FFF3E8', 'important');
      btn.style.setProperty('color', '#39204F', 'important');
      btn.style.setProperty('border-color', 'rgba(81, 43, 120, .22)', 'important');
      btn.style.setProperty('font-weight', '600', 'important');
      btn.style.setProperty('opacity', '1', 'important');
      btn.style.setProperty('text-decoration', 'none', 'important');
      btn.style.setProperty('cursor', 'pointer', 'important');
      btn.style.setProperty('pointer-events', 'auto', 'important');
      btn.title = '';
    }
  }

  // 3. Disable past IST time slots for Today and refresh styles
  function refreshSlotsAvailability() {
    const isToday = selectedDay === 'Today';
    let firstAvailableSlot = null;
    let selectedSlotStillValid = false;

    slotButtons.forEach(btn => {
      const slotTime = btn.getAttribute('data-time-slot');
      const h = parseInt(btn.getAttribute('data-hour') || '0', 10);
      const m = parseInt(btn.getAttribute('data-minute') || '0', 10);
      const isPast = isToday && ((nowIST.getHours() > h) || (nowIST.getHours() === h && nowIST.getMinutes() >= m));

      if (isPast) {
        applySlotStyle(btn, 'disabled');
      } else {
        if (!firstAvailableSlot) firstAvailableSlot = slotTime;
        if (slotTime === selectedTime) selectedSlotStillValid = true;
      }
    });

    // Auto-select first available slot if previous selection is now disabled
    if (!selectedSlotStillValid && firstAvailableSlot) {
      selectedTime = firstAvailableSlot;
    } else if (!selectedSlotStillValid && !firstAvailableSlot) {
      selectedTime = 'No slots available';
    }

    // Apply selected vs available styling
    slotButtons.forEach(b => {
      const slotTime = b.getAttribute('data-time-slot');
      const h = parseInt(b.getAttribute('data-hour') || '0', 10);
      const m = parseInt(b.getAttribute('data-minute') || '0', 10);
      const isPast = isToday && ((nowIST.getHours() > h) || (nowIST.getHours() === h && nowIST.getMinutes() >= m));

      if (isPast) {
        applySlotStyle(b, 'disabled');
      } else if (slotTime === selectedTime) {
        applySlotStyle(b, 'selected');
      } else {
        applySlotStyle(b, 'available');
      }
    });

    updateSlotDisplay();
  }

  // Day buttons click handler
  dayButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      dayButtons.forEach(b => {
        b.classList.remove('border-[#00df59]', 'bg-green-950/40', 'text-green-400');
        b.classList.add('border-zinc-800', 'bg-zinc-900/60', 'text-zinc-300');
        b.style.setProperty('background', '#FFF3E8', 'important');
        b.style.setProperty('color', '#39204F', 'important');
        b.style.setProperty('border-color', 'rgba(81, 43, 120, .22)', 'important');
        const s = b.querySelectorAll('span');
        if (s[0]) s[0].className = 'block text-slate-400';
        if (s[1]) s[1].className = 'block font-bold text-sm text-white mt-1';
        if (s[0]) s[0].style.setProperty('color', '#76677F', 'important');
        if (s[1]) s[1].style.setProperty('color', '#39204F', 'important');
      });

      btn.classList.add('border-[#00df59]', 'bg-green-950/40', 'text-green-400');
      btn.classList.remove('border-zinc-800', 'bg-zinc-900/60', 'text-zinc-300');
      btn.style.setProperty('background', '#FF6B61', 'important');
      btn.style.setProperty('color', '#FFFFFF', 'important');
      btn.style.setProperty('border-color', '#FF6B61', 'important');
      const spans = btn.querySelectorAll('span');
      if (spans[0]) spans[0].className = 'block text-green-300';
      if (spans[1]) spans[1].className = 'block font-bold text-sm text-[#00ff66] mt-1';
      if (spans[0]) spans[0].style.setProperty('color', '#FFFFFF', 'important');
      if (spans[1]) spans[1].style.setProperty('color', '#FFFFFF', 'important');

      selectedDay = btn.getAttribute('data-calendar-day');
      refreshSlotsAvailability();
    });
  });

  // Slot buttons click handler
  slotButtons.forEach(btn => {
    // Hover effects for unselected available slots
    btn.addEventListener('mouseenter', () => {
      if (!btn.disabled && btn.getAttribute('data-time-slot') !== selectedTime) {
        btn.style.setProperty('border-color', '#7041A6', 'important');
      }
    });
    btn.addEventListener('mouseleave', () => {
      if (!btn.disabled && btn.getAttribute('data-time-slot') !== selectedTime) {
        btn.style.setProperty('border-color', '#27272a', 'important');
      }
    });

    btn.addEventListener('click', () => {
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
      selectedTime = btn.getAttribute('data-time-slot');
      slotButtons.forEach(b => {
        if (!b.disabled) {
          if (b.getAttribute('data-time-slot') === selectedTime) {
            applySlotStyle(b, 'selected');
          } else {
            applySlotStyle(b, 'available');
          }
        }
      });
      updateSlotDisplay();
    });
  });

  // Initial slot setup
  refreshSlotsAvailability();

  // Booking confirm submission
  if (bookingConfirmBtn && bookingSuccessEl && bookingInterfaceEl) {
    bookingConfirmBtn.addEventListener('click', async () => {
      const emailInput = document.getElementById('booking-email-input');
      const nameInput  = document.getElementById('booking-name-input');
      const storeInput = document.getElementById('booking-store-input');

      if (emailInput && (!emailInput.value || !emailInput.value.includes('@'))) {
        emailInput.focus();
        emailInput.classList.add('ring-2', 'ring-red-500');
        setTimeout(() => emailInput.classList.remove('ring-2', 'ring-red-500'), 2000);
        return;
      }

      if (selectedTime === 'No slots available') {
        alert('Please choose an available day and time slot.');
        return;
      }

      const originalBtnHTML = bookingConfirmBtn.innerHTML;
      bookingConfirmBtn.disabled = true;
      bookingConfirmBtn.innerHTML = '<span>Scheduling Call...</span>';

      const leadData = {
        name: (nameInput && nameInput.value.trim()) || 'Website Visitor',
        email: (emailInput && emailInput.value.trim()) || '',
        website: (storeInput && storeInput.value.trim()) || '',
        source: 'Strategy Session',
        sessionSlot: selectedDay + ' at ' + selectedTime,
        notes: '30-Min Strategy Call booked for ' + selectedDay + ' at ' + selectedTime,
        status: 'new'
      };

      try {
        await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(leadData)
        });
      } catch (err) {
        console.warn('Booking lead submit error:', err);
      }

      bookingInterfaceEl.classList.add('hidden');
      bookingSuccessEl.classList.remove('hidden');
      const pill = document.getElementById('confirmed-datetime-pill');
      if (pill) pill.textContent = selectedDay + ' at ' + selectedTime;
      bookingConfirmBtn.disabled = false;
      bookingConfirmBtn.innerHTML = originalBtnHTML;
    });
  }
}

/* ==========================================================================
   6. FAQ Accordion
   ========================================================================== */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('[data-faq-item]');

  faqItems.forEach(item => {
    const trigger = item.querySelector('[data-faq-trigger]');
    const answer = item.querySelector('[data-faq-answer]');
    const icon = item.querySelector('[data-faq-icon]');

    if (!trigger || !answer) return;

    trigger.addEventListener('click', () => {
      const isOpen = !answer.classList.contains('hidden');

      // Close all other faqs
      faqItems.forEach(otherItem => {
        const otherAnswer = otherItem.querySelector('[data-faq-answer]');
        const otherIcon = otherItem.querySelector('[data-faq-icon]');
        if (otherAnswer && otherAnswer !== answer) {
          otherAnswer.classList.add('hidden');
          otherItem.classList.remove('border-green-500/50');
          otherItem.classList.add('border-zinc-800');
          if (otherIcon) otherIcon.style.transform = 'rotate(0deg)';
        }
      });

      if (isOpen) {
        answer.classList.add('hidden');
        item.classList.remove('border-green-500/50');
        item.classList.add('border-zinc-800');
        if (icon) icon.style.transform = 'rotate(0deg)';
      } else {
        answer.classList.remove('hidden');
        item.classList.add('border-green-500/50');
        item.classList.remove('border-zinc-800');
        if (icon) icon.style.transform = 'rotate(180deg)';
      }
    });
  });
}

/* ==========================================================================
   7. Mobile Navigation Drawer
   ========================================================================== */
function initMobileMenu() {
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const closeBtn = document.getElementById('mobile-menu-close');
  const navLinks = document.querySelectorAll('.mobile-nav-link');

  if (!menuBtn || !mobileMenu) return;

  function openMenu() {
    mobileMenu.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    mobileMenu.classList.add('hidden');
    document.body.style.overflow = '';
  }

  menuBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);

  navLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });
}

/* ==========================================================================
   8. Live Social Proof Notification Toast
   ========================================================================== */
function initSocialProofToast() {
  const toast = document.getElementById('social-proof-toast');
  const closeBtn = document.getElementById('close-toast-btn');
  if (!toast) return;

  const notifications = [
    { brand: 'Lumina Apparel', action: 'hit 5.4x ROAS on TikTok Ads', time: '8m ago' },
    { brand: 'VitalGlow Organics', action: 'booked a Free E-Com Audit', time: '14m ago' },
    { brand: 'Zenith Audio', action: 'grew organic search traffic by +340%', time: '29m ago' },
    { brand: 'PureBloom Skincare', action: 'scaled from $42k to $310k/mo', time: '41m ago' }
  ];

  let index = 0;

  function showToast() {
    if (toast.classList.contains('dismissed')) return;
    const item = notifications[index];
    document.getElementById('toast-brand-name').textContent = item.brand;
    document.getElementById('toast-action-text').textContent = item.action;
    document.getElementById('toast-time-text').textContent = item.time;

    toast.classList.remove('translate-y-24', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');

    setTimeout(() => {
      toast.classList.remove('translate-y-0', 'opacity-100');
      toast.classList.add('translate-y-24', 'opacity-0');
      index = (index + 1) % notifications.length;
    }, 6000);
  }

  // Initial delay
  setTimeout(showToast, 4000);
  // Interval
  setInterval(showToast, 18000);

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      toast.classList.add('dismissed', 'translate-y-24', 'opacity-0');
    });
  }
}

/* ==========================================================================
   9. Running Number Stat Counter Animations
   Smooth exponential ease-out counter that animates numbers on scroll into view
   ========================================================================== */
function initStatCounters() {
  const elements = document.querySelectorAll('.stat-counter, [data-counter-target]');
  if (!elements.length) return;

  function parseStat(el) {
    if (el.dataset.counterTarget) {
      return {
        target: parseFloat(el.dataset.counterTarget),
        prefix: el.dataset.prefix || '',
        suffix: el.dataset.suffix || '',
        decimals: parseInt(el.dataset.decimals || (el.dataset.counterTarget.includes('.') ? el.dataset.counterTarget.split('.')[1].length : '0'), 10),
        duration: parseInt(el.dataset.duration || '2000', 10)
      };
    }
    const text = el.textContent.trim();
    const m = text.match(/^([^\d.]*?)([\d]+(?:\.[\d]+)?)([^\d.]*)$/);
    if (!m) return null;
    const decimals = m[2].includes('.') ? m[2].split('.')[1].length : 0;
    return {
      target: parseFloat(m[2]),
      prefix: m[1],
      suffix: m[3],
      decimals: decimals,
      duration: 2000
    };
  }

  const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

  function animate(el) {
    if (el.dataset.counterDone === 'true') return;
    el.dataset.counterDone = 'true';

    const config = parseStat(el);
    if (!config || isNaN(config.target)) return;

    const { target, prefix, suffix, decimals, duration } = config;
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutExpo(progress);
      const current = target * eased;

      el.textContent = prefix + (decimals > 0 ? current.toFixed(decimals) : Math.round(current)) + suffix;

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.textContent = prefix + (decimals > 0 ? target.toFixed(decimals) : target) + suffix;
      }
    }

    requestAnimationFrame(frame);
  }

  if (typeof IntersectionObserver !== 'undefined') {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animate(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -40px 0px'
    });

    elements.forEach(el => observer.observe(el));
  } else {
    elements.forEach(el => animate(el));
  }
}

// Also trigger immediately if document already loaded
if (typeof document !== 'undefined' && document.readyState !== 'loading') {
  initStatCounters();
}
