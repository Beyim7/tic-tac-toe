import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useSettings } from '../state/SettingsContext.jsx';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal dialog: portal, focus trap, Escape to close, focus
 * restore, scroll lock and enter/exit animations.
 */
export default function Modal({
  open,
  onClose,
  title,
  icon: Icon,
  children,
  footer,
  size = 'md',
  className = '',
  dismissible = true,
  hideHeader = false,
  labelledBy,
  initialFocus,
}) {
  const { motion } = useSettings();
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef(null);
  const restoreRef = useRef(null);
  const titleId = useId();

  // Mount / animate out.
  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return undefined;
    }
    if (!mounted) return undefined;
    setClosing(true);
    const t = setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, motion ? 200 : 0);
    return () => clearTimeout(t);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus management + scroll lock.
  useEffect(() => {
    if (!open) return undefined;
    restoreRef.current = document.activeElement;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const target =
        (initialFocus && panel.querySelector(initialFocus)) ||
        panel.querySelector('[data-autofocus]') ||
        panel.querySelector(FOCUSABLE) ||
        panel;
      target.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(raf);
      html.style.overflow = prevOverflow;
      const el = restoreRef.current;
      if (el && typeof el.focus === 'function' && document.contains(el)) {
        el.focus({ preventScroll: true });
      }
    };
  }, [open, initialFocus]);

  // Escape + focus containment at document level, handled only by the
  // top-most open dialog (dialogs can briefly overlap during transitions).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const isTop = () => {
      const roots = [...document.querySelectorAll('.modal-root.is-open')];
      return roots[roots.length - 1]?.contains(panelRef.current);
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissible && isTop()) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    const onFocusIn = (e) => {
      const panel = panelRef.current;
      if (panel && isTop() && !panel.contains(e.target)) {
        (panel.querySelector('[data-autofocus]') || panel.querySelector(FOCUSABLE) || panel).focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [open, dismissible]);

  const onKeyDown = (e) => {
    if (e.key !== 'Tab') return;
    const nodes = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter(
      (n) => n.offsetParent !== null || n === document.activeElement,
    );
    if (!nodes.length) {
      e.preventDefault();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className={`modal-root ${closing ? 'is-closing' : 'is-open'}`}
      onKeyDown={onKeyDown}
    >
      <div
        className="modal-backdrop"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className={`modal-panel modal-${size} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy || titleId}
        tabIndex={-1}
      >
        {!hideHeader && (
          <header className="modal-header">
            <h2 id={titleId} className="modal-title">
              {Icon && (
                <span className="modal-title-icon" aria-hidden="true">
                  <Icon strokeWidth={2.2} />
                </span>
              )}
              {title}
            </h2>
            {dismissible && (
              <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close">
                <X aria-hidden="true" strokeWidth={2.2} />
              </button>
            )}
          </header>
        )}
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
