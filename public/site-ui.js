(function () {
  // 1. Theme toggle
  var themeButtons = document.querySelectorAll('[data-theme-toggle]');
  function applyTheme(next) {
    document.documentElement.classList.toggle('dark', next === 'dark');
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('izumi-theme', next);
    } catch (e) {
      // ignore storage errors
    }
    themeButtons.forEach(function (btn) {
      btn.setAttribute(
        'aria-label',
        next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
      );
    });
  }

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var isDark = document.documentElement.classList.contains('dark');
      applyTheme(isDark ? 'light' : 'dark');
    });
  });

  // 2. Mobile navigation drawer
  var toggleBtn = document.getElementById('mobile-menu-toggle');
  var menu = document.getElementById('mobile-menu');
  var openIcon = document.getElementById('menu-icon-open');
  var closeIcon = document.getElementById('menu-icon-close');

  function setMenuOpen(open) {
    if (!toggleBtn || !menu || !openIcon || !closeIcon) return;
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('hidden', !open);
    openIcon.classList.toggle('hidden', open);
    closeIcon.classList.toggle('hidden', !open);
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      var isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    });
  }

  // 3. Contact form submission & validation
  var form = document.getElementById('contact-form');
  if (form) {
    var submitBtn = document.getElementById('contact-submit');
    var submitLabel = document.getElementById('contact-submit-label');
    var statusEl = document.getElementById('contact-status');

    function showStatus(kind, text) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className =
        kind === 'success'
          ? 'rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300'
          : 'rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300';
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (!submitBtn || !submitLabel) return;

      var formData = new FormData(form);
      var name = String(formData.get('name') || '').trim();
      var email = String(formData.get('email') || '').trim();
      var topic = String(formData.get('topic') || '').trim();
      var message = String(formData.get('message') || '').trim();
      var honeypot = String(formData.get('company_website') || '').trim();
      var turnstileToken = String(formData.get('cf-turnstile-response') || '').trim();

      if (name.length < 2) {
        showStatus('error', 'Please enter your name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus('error', 'Please enter a valid email address.');
        return;
      }
      if (message.length < 10) {
        showStatus('error', 'Please write a short message (at least 10 characters).');
        return;
      }

      var turnstileWidget = form.querySelector('.cf-turnstile');
      if (turnstileWidget && !turnstileToken) {
        showStatus('error', 'Please complete the human verification check before sending.');
        return;
      }

      submitBtn.disabled = true;
      submitLabel.textContent = 'Sending...';

      try {
        var response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            email: email,
            topic: topic,
            message: message,
            company_website: honeypot,
            turnstileToken: turnstileToken,
          }),
        });

        var payload = await response.json().catch(function () {
          return {};
        });

        if (!response.ok || !payload.ok) {
          showStatus(
            'error',
            payload.error ||
              'Could not send your message right now. Please try again in a moment.'
          );
          return;
        }

        form.reset();
        if (window.turnstile && typeof window.turnstile.reset === 'function') {
          window.turnstile.reset();
        }
        showStatus(
          'success',
          'Thanks — your message has been sent. I will get back to you soon.'
        );
      } catch (err) {
        showStatus(
          'error',
          'Network error while sending your message. Please try again shortly.'
        );
      } finally {
        submitBtn.disabled = false;
        submitLabel.textContent = 'Send message';
      }
    });
  }
})();
