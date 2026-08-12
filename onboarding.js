/* ============================================================
   UnitSnap — Onboarding Script
   Handles step navigation and completion.
   ============================================================ */

'use strict';

(() => {
  const steps = document.querySelectorAll('.step');
  const dots = document.querySelectorAll('.dot');

  function goToStep(stepNum) {
    steps.forEach(s => {
      s.classList.toggle('active', parseInt(s.dataset.step) === stepNum);
    });
    dots.forEach(d => {
      d.classList.toggle('active', parseInt(d.dataset.step) === stepNum);
    });
  }

  // Navigation buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-next]');
    if (btn) {
      goToStep(parseInt(btn.dataset.next));
      return;
    }

    const finishBtn = e.target.closest('[data-action="finish"]');
    if (finishBtn) {
      // Close onboarding tab
      window.close();
    }

    const dot = e.target.closest('.dot');
    if (dot) {
      goToStep(parseInt(dot.dataset.step));
    }
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    const currentStep = document.querySelector('.step.active');
    const current = parseInt(currentStep?.dataset.step || 1);

    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      if (current < 3) goToStep(current + 1);
      else window.close();
    } else if (e.key === 'ArrowLeft') {
      if (current > 1) goToStep(current - 1);
    } else if (e.key === 'Escape') {
      window.close();
    }
  });
})();
