import { createElement, useCallback, useEffect, useState } from 'react';

const NAV_EVENT = 'siagakur:navigate';

function readLocation() {
  return {
    pathname: window.location.pathname || '/',
    hash: window.location.hash || '',
    search: window.location.search || '',
  };
}

export function navigateTo(to, { replace = false } = {}) {
  const target = String(to || '/');
  const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (target.startsWith('#')) {
    const el = document.querySelector(target);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new Event(NAV_EVENT));
    return;
  }

  if (target !== currentFull) {
    if (replace) {
      window.history.replaceState(null, '', target);
    } else {
      window.history.pushState(null, '', target);
    }
  }

  window.dispatchEvent(new Event(NAV_EVENT));

  const hashIdx = target.indexOf('#');
  if (hashIdx >= 0) {
    const hash = target.slice(hashIdx);
    setTimeout(() => {
      const el = document.querySelector(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function useRouter() {
  const [location, setLocation] = useState(readLocation);

  useEffect(() => {
    const sync = () => setLocation(readLocation());
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  const navigate = useCallback((to, opts) => navigateTo(to, opts), []);

  return {
    pathname: location.pathname,
    hash: location.hash,
    search: location.search,
    navigate,
  };
}

export function AppLink({ to, onClick, children, ...rest }) {
  function handleClick(event) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    navigateTo(to);
  }

  return createElement('a', { href: to, onClick: handleClick, ...rest }, children);
}
