/**
 * Control del menú móvil fullscreen con gestión de foco modal (WAI-ARIA),
 * prevención de condiciones de carrera y compatibilidad con Astro ClientRouter.
 */
let listenersAdded = false;
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null
  );
}

function isMenuOpen(): boolean {
  const btn = document.getElementById('mobile-menu-btn');
  return btn?.getAttribute('aria-expanded') === 'true';
}

function openMenu(): void {
  const btn = document.getElementById('mobile-menu-btn');
  const overlay = document.getElementById('mobile-menu-overlay');
  if (!btn || !overlay) return;

  if (closeTimer !== null) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }

  overlay.removeAttribute('inert');
  overlay.setAttribute('aria-hidden', 'false');
  overlay.classList.remove('pointer-events-none');
  overlay.classList.add('pointer-events-auto');
  overlay.querySelector('[data-menu-panel]')?.classList.remove('translate-x-full');
  overlay.querySelector('[data-menu-panel]')?.classList.add('translate-x-0');
  overlay.querySelector('[data-menu-backdrop]')?.classList.remove('opacity-0');
  overlay.querySelector('[data-menu-backdrop]')?.classList.add('opacity-100');
  btn.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';

  requestAnimationFrame(() => {
    const closeBtn = document.getElementById('mobile-menu-close');
    if (closeBtn) {
      closeBtn.focus();
    } else {
      getFocusableElements(overlay)[0]?.focus();
    }
  });
}

function closeMenu(restoreFocusToTrigger = false): void {
  const btn = document.getElementById('mobile-menu-btn');
  const overlay = document.getElementById('mobile-menu-overlay');
  if (!btn || !overlay) return;

  if (closeTimer !== null) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }

  // Evitar que un descendiente conserve el foco al aplicar aria-hidden="true"
  const activeEl = document.activeElement as HTMLElement | null;
  if (activeEl && overlay.contains(activeEl)) {
    if (restoreFocusToTrigger) {
      btn.focus();
    } else {
      activeEl.blur();
    }
  }

  overlay.querySelector('[data-menu-panel]')?.classList.remove('translate-x-0');
  overlay.querySelector('[data-menu-panel]')?.classList.add('translate-x-full');
  overlay.querySelector('[data-menu-backdrop]')?.classList.remove('opacity-100');
  overlay.querySelector('[data-menu-backdrop]')?.classList.add('opacity-0');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('inert', '');
  btn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';

  const disablePointerEvents = () => {
    const currentOverlay = document.getElementById('mobile-menu-overlay');
    if (currentOverlay && currentOverlay.getAttribute('aria-hidden') === 'true') {
      currentOverlay.classList.remove('pointer-events-auto');
      currentOverlay.classList.add('pointer-events-none');
    }
    closeTimer = null;
  };

  if (prefersReducedMotion()) {
    disablePointerEvents();
  } else {
    closeTimer = setTimeout(disablePointerEvents, 300);
  }
}

export function initMobileMenu(): void {
  if (listenersAdded) return;

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    if (target.closest('#mobile-menu-btn')) {
      openMenu();
      return;
    }

    if (target.closest('#mobile-menu-close')) {
      closeMenu(true);
      return;
    }

    if (target.closest('[data-menu-backdrop]')) {
      closeMenu(true);
      return;
    }

    // Cubre tanto los enlaces del <nav> como el enlace del logo en la cabecera del overlay
    const link = target.closest('#mobile-menu-overlay a[href]') as HTMLAnchorElement | null;
    if (link) {
      const href = link.getAttribute('href');
      const isExternal =
        link.target === '_blank' ||
        !href ||
        href.startsWith('http://') ||
        href.startsWith('https://') ||
        href.startsWith('mailto:');

      if (isExternal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        closeMenu(false);
        return;
      }

      e.preventDefault();
      const targetPath = new URL(href, window.location.origin).pathname.replace(/\/$/, '') || '/';
      const currentPath = window.location.pathname.replace(/\/$/, '') || '/';

      if (targetPath === currentPath) {
        closeMenu(true);
        return;
      }

      closeMenu(false);
      const delay = prefersReducedMotion() ? 0 : 300;
      setTimeout(() => {
        import('astro:transitions/client')
          .then(({ navigate }) => {
            navigate(href);
          })
          .catch(() => {
            window.location.href = href;
          });
      }, delay);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!isMenuOpen()) return;

    if (e.key === 'Escape') {
      closeMenu(true);
      return;
    }

    if (e.key === 'Tab') {
      const overlay = document.getElementById('mobile-menu-overlay');
      if (!overlay) return;

      const focusable = getFocusableElements(overlay);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || !overlay.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !overlay.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Garantiza liberar el scroll si el usuario navega con el historial mientras el menú está abierto
  document.addEventListener('astro:before-preparation', () => {
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    document.body.style.overflow = '';
  });

  listenersAdded = true;
}
