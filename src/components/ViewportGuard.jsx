import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '../core/useStore';
import defaultLogo from '../assets/ibootlogo-cb.png';
import whiteLogo from '../assets/ibootlogo-cw.png';
import iconLogo from '../assets/favicon.png';

function isMobileExemptPath(pathname = '') {
  const path = pathname || (typeof window !== 'undefined' ? window.location.pathname : '');
  return path.startsWith('/s/') || path === '/privacy' || path === '/terms';
}

function getViewportState(pathname = '') {
  if (isMobileExemptPath(pathname)) {
    return { blocked: false, width: 1920, height: 1080 };
  }
  if (typeof window === 'undefined') {
    return { blocked: false, width: 1920, height: 1080 };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  return {
    blocked: width <= height,
    width,
    height,
  };
}

export function ViewportGuard({ children }) {
  const { t } = useTranslation();
  const location = useLocation();
  const theme = useStore((store) => store.theme);
  const [viewport, setViewport] = useState(() => getViewportState(location.pathname));

  useEffect(() => {
    const update = () => setViewport(getViewportState(location.pathname));
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [location.pathname]);

  useEffect(() => {
    document.body.classList.toggle('viewport-blocked', viewport.blocked);
    return () => {
      document.body.classList.remove('viewport-blocked');
    };
  }, [viewport.blocked]);

  if (!viewport.blocked) {
    return children;
  }

  return (
    <div className="viewport-guard" role="alert" aria-live="polite">
      <div className="viewport-guard-card">
        <div className="viewport-guard-brand">
          <img src={iconLogo} alt="iBooth Icon" style={{ width: '30px', height: '30px', borderRadius: '8px', objectFit: 'contain' }} />
          <img src={theme === 'dark' ? whiteLogo : defaultLogo} alt="iBooth" style={{ width: 'auto', height: '24px', objectFit: 'contain' }} />
        </div>

        <h1 className="viewport-guard-title">{t('viewport.landscapeTitle')}</h1>
        <p className="viewport-guard-desc">{t('viewport.landscapeDesc')}</p>

        <div className="viewport-guard-meta">
          <span>
            {t('viewport.current')}: <strong>{viewport.width} × {viewport.height}</strong>
          </span>
          <span className="viewport-guard-dot" aria-hidden="true">•</span>
          <span>
            {t('viewport.minimum')}: <strong>{t('viewport.minDimensions', { width: 1024, height: 576 })}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
