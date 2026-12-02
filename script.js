/**
 * Personal Portfolio Card — Interactive Behavior
 * Modules: Profile Photo Fallback, Theme Toggle, Accessible Tabs,
 * Project Read-More Toggle, Clipboard Toast, and Contact Form Validation.
 */

(function () {
  'use strict';

  const THEME_STORAGE_KEY = 'portfolio-card-theme';

  /**
   * Handle profile photo loading and graceful fallback to initials ("AR").
   */
  function initProfilePhoto() {
    const img = document.getElementById('profile-photo');
    if (!img) return;

    const markLoaded = () => {
      img.classList.add('is-loaded');
      img.classList.remove('is-broken');
    };

    const markBroken = () => {
      img.classList.add('is-broken');
      img.classList.remove('is-loaded');
    };

    img.addEventListener('load', () => {
      if (img.naturalWidth > 0) {
        markLoaded();
      } else {
        markBroken();
      }
    });

    img.addEventListener('error', markBroken);

    // Handle cached/immediate completion before listener attachment
    if (img.complete) {
      if (img.naturalWidth > 0) {
        markLoaded();
      } else {
        markBroken();
      }
    }
  }

  /**
   * Apply and persist dark/light theme, respecting prefers-color-scheme on first visit.
   */
  function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = (theme) => {
      const isDark = theme === 'dark';
      root.setAttribute('data-theme', theme);
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.setAttribute(
        'aria-label',
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      );
    };

    const getInitialTheme = () => {
      try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') {
          return saved;
        }
      } catch (_err) {
        // Ignore storage errors in restricted environments
      }
      return mediaQuery.matches ? 'dark' : 'light';
    };

    applyTheme(getInitialTheme());

    toggleBtn.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch (_err) {
        // Ignore storage errors
      }
    });

    // Follow OS theme changes if the user has not explicitly saved a preference
    mediaQuery.addEventListener('change', (event) => {
      try {
        if (localStorage.getItem(THEME_STORAGE_KEY)) return;
      } catch (_err) {
        // Continue if storage unavailable
      }
      applyTheme(event.matches ? 'dark' : 'light');
    });
  }

  /**
   * Stagger-animate skill chips when the Skills panel is revealed.
   * @param {HTMLElement} panel
   */
  function animateSkillChips(panel) {
    if (!panel || panel.id !== 'panel-skills') return;
    const chips = panel.querySelectorAll('.skill-chip');
    chips.forEach((chip, index) => {
      chip.style.setProperty('--chip-index', String(Math.min(index, 14)));
    });

    panel.classList.remove('is-animating-chips');
    // Force reflow so the animation replays cleanly when revisiting the tab
    void panel.offsetWidth;
    panel.classList.add('is-animating-chips');
  }

  /**
   * Show or hide "Read more" buttons based on whether clamped text overflows.
   */
  function syncReadMoreButtons() {
    const buttons = document.querySelectorAll('.read-more-btn');
    buttons.forEach((btn) => {
      const targetId = btn.getAttribute('aria-controls');
      const summary = targetId ? document.getElementById(targetId) : null;
      if (!summary) return;

      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      if (isExpanded) {
        btn.hidden = false;
        return;
      }

      const overflows = summary.scrollHeight > summary.clientHeight + 2;
      btn.hidden = !overflows;
    });
  }

  /**
   * Initialize accessible tab switching with Arrow/Home/End keyboard support.
   */
  function initTabs() {
    const tablist = document.querySelector('[role="tablist"]');
    if (!tablist) return;

    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = tabs
      .map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
      .filter(Boolean);

    const activateTab = (targetTab, shouldFocus = false) => {
      const targetPanelId = targetTab.getAttribute('aria-controls');

      tabs.forEach((tab) => {
        const isSelected = tab === targetTab;
        tab.classList.toggle('is-active', isSelected);
        tab.setAttribute('aria-selected', String(isSelected));
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');
      });

      panels.forEach((panel) => {
        const isMatch = panel.id === targetPanelId;
        panel.classList.toggle('is-active', isMatch);
        panel.hidden = !isMatch;

        if (isMatch) {
          animateSkillChips(panel);
          if (panel.id === 'panel-projects') {
            window.requestAnimationFrame(syncReadMoreButtons);
          }
        }
      });

      if (shouldFocus) {
        targetTab.focus();
      }

      // Ensure active tab stays visible inside horizontally scrollable mobile tablist
      targetTab.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab, false));

      tab.addEventListener('keydown', (event) => {
        let nextIndex = null;

        switch (event.key) {
          case 'ArrowRight':
            nextIndex = (index + 1) % tabs.length;
            break;
          case 'ArrowLeft':
            nextIndex = (index - 1 + tabs.length) % tabs.length;
            break;
          case 'Home':
            nextIndex = 0;
            break;
          case 'End':
            nextIndex = tabs.length - 1;
            break;
          default:
            return;
        }

        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      });
    });

    // Support CTA buttons inside About panel that switch to another tab
    const quickSwitchButtons = document.querySelectorAll('[data-switch-tab]');
    quickSwitchButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-switch-tab');
        const targetTab = tabId ? document.getElementById(tabId) : null;
        if (targetTab) {
          activateTab(targetTab, true);
        }
      });
    });
  }

  /**
   * Initialize expand/collapse "Read more" toggles on project summaries.
   */
  function initProjectReadMore() {
    const buttons = document.querySelectorAll('.read-more-btn');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('aria-controls');
        const summary = targetId ? document.getElementById(targetId) : null;
        if (!summary) return;

        const isExpanded = btn.getAttribute('aria-expanded') === 'true';
        const nextExpanded = !isExpanded;

        summary.classList.toggle('is-clamped', !nextExpanded);
        btn.setAttribute('aria-expanded', String(nextExpanded));
        btn.textContent = nextExpanded ? 'Show less' : 'Read more';
      });
    });

    window.addEventListener('resize', () => {
      const projectsPanel = document.getElementById('panel-projects');
      if (projectsPanel && !projectsPanel.hidden) {
        syncReadMoreButtons();
      }
    });
  }

  let toastTimer = null;

  /**
   * Display a transient toast notification.
   * @param {string} message
   */
  function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    if (!toast || !toastMessage) return;

    toastMessage.textContent = message;
    toast.hidden = false;

    // Trigger transition on next animation frame
    window.requestAnimationFrame(() => {
      toast.classList.add('is-visible');
    });

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }

    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => {
        if (!toast.classList.contains('is-visible')) {
          toast.hidden = true;
        }
      }, 200);
    }, 2200);
  }

  /**
   * Copy email address to clipboard with fallback for non-HTTPS/file origins.
   */
  function initCopyEmail() {
    const copyBtn = document.getElementById('copy-email-btn');
    if (!copyBtn) return;

    const fallbackCopy = (text) => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (_err) {
        copied = false;
      }
      document.body.removeChild(textarea);
      return copied;
    };

    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-email') || 'aayushirana0106@gmail.com';
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch (_err) {
          copied = fallbackCopy(email);
        }
      } else {
        copied = fallbackCopy(email);
      }

      showToast(copied ? 'Copied!' : 'Email: ' + email);
    });
  }

  /**
   * Client-side validation and inline success feedback for the contact form.
   */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const messageInput = document.getElementById('contact-message');
    const successBox = document.getElementById('form-success');
    const successText = document.getElementById('form-success-text');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const setFieldError = (input, errorMsg) => {
      const errorId = input.getAttribute('aria-describedby');
      const errorEl = errorId ? document.getElementById(errorId) : null;
      if (errorMsg) {
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) errorEl.textContent = errorMsg;
      } else {
        input.removeAttribute('aria-invalid');
        if (errorEl) errorEl.textContent = '';
      }
    };

    const validateField = (input) => {
      const value = input.value.trim();

      if (input === nameInput) {
        if (!value) {
          setFieldError(input, 'Please enter your name.');
          return false;
        }
        if (value.length < 2) {
          setFieldError(input, 'Name should be at least 2 characters.');
          return false;
        }
      }

      if (input === emailInput) {
        if (!value) {
          setFieldError(input, 'Please enter your email address.');
          return false;
        }
        if (!emailRegex.test(value)) {
          setFieldError(input, 'Please enter a valid email address.');
          return false;
        }
      }

      if (input === messageInput) {
        if (!value) {
          setFieldError(input, 'Please write a short message.');
          return false;
        }
        if (value.length < 10) {
          setFieldError(input, 'Message should be at least 10 characters.');
          return false;
        }
      }

      setFieldError(input, '');
      return true;
    };

    [nameInput, emailInput, messageInput].forEach((input) => {
      input.addEventListener('input', () => {
        if (input.hasAttribute('aria-invalid')) {
          validateField(input);
        }
        if (successBox && !successBox.hidden) {
          successBox.hidden = true;
        }
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      if (successBox) {
        successBox.hidden = true;
      }

      const fields = [nameInput, emailInput, messageInput];
      let firstInvalid = null;

      fields.forEach((field) => {
        const isValid = validateField(field);
        if (!isValid && !firstInvalid) {
          firstInvalid = field;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const senderName = nameInput.value.trim();
      form.reset();
      fields.forEach((field) => setFieldError(field, ''));

      if (successBox && successText) {
        successText.textContent =
          `Thank you, ${senderName}! Your message has been validated. ` +
          'Since this is a static portfolio card, please reach me directly at aayushirana0106@gmail.com for immediate replies.';
        successBox.hidden = false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initProfilePhoto();
    initThemeToggle();
    initTabs();
    initProjectReadMore();
    initCopyEmail();
    initContactForm();
  });
})();

