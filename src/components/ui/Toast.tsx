import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as stylex from '@stylexjs/stylex';
import { radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastState {
  id: number;
  message: string;
  action?: ToastAction;
}

interface ToastContextValue {
  showToast: (message: string, action?: ToastAction, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

const styles = stylex.create({
  anchor: {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    bottom: {
      default: 'calc(68px + env(safe-area-inset-bottom))',
      '@media (min-width: 768px)': '24px',
    },
    zIndex: 1300,
    width: 'calc(100% - 24px)',
    maxWidth: '420px',
    pointerEvents: 'none',
  },
  bar: {
    pointerEvents: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBlock: '12px',
    paddingInline: '16px',
    borderRadius: radiusVars['--radius-page'],
    backgroundColor: 'rgba(28, 30, 33, 0.96)',
    color: '#FFFFFF',
    boxShadow: shadowVars['--shadow-high'],
    fontSize: '14px',
    fontWeight: 600,
  },
  message: {
    flex: 1,
    minWidth: 0,
    lineHeight: 1.35,
  },
  actionBtn: {
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: '#4599FF',
    fontSize: '14px',
    fontWeight: 700,
    fontFamily: 'inherit',
    cursor: 'pointer',
    paddingBlock: '2px',
    paddingInline: '4px',
    flexShrink: 0,
  },
});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, action?: ToastAction, durationMs = 2800) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    const id = Date.now();
    setToast({ id, message, action });
    timerRef.current = window.setTimeout(() => {
      setToast(curr => (curr?.id === id ? null : curr));
      timerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div data-fb-toast="" {...stylex.props(styles.anchor)} role="status" aria-live="polite">
          <div {...stylex.props(styles.bar)}>
            <span {...stylex.props(styles.message)}>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  setToast(null);
                }}
                {...stylex.props(styles.actionBtn)}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
