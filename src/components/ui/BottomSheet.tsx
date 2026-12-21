import { useEffect, type ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { X } from 'lucide-react';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';

const styles = stylex.create({
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 1100,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: {
      default: 'flex-end',
      '@media (min-width: 768px)': 'center',
    },
    justifyContent: 'center',
    padding: {
      default: 0,
      '@media (min-width: 768px)': '16px',
    },
  },
  sheet: {
    width: '100%',
    maxWidth: {
      default: '100%',
      '@media (min-width: 768px)': '480px',
    },
    maxHeight: {
      default: '88dvh',
      '@media (min-width: 768px)': '84dvh',
    },
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: colorVars['--color-background-surface'],
    boxShadow: shadowVars['--shadow-high'],
    borderTopLeftRadius: '20px',
    borderTopRightRadius: '20px',
    borderBottomLeftRadius: {
      default: 0,
      '@media (min-width: 768px)': '16px',
    },
    borderBottomRightRadius: {
      default: 0,
      '@media (min-width: 768px)': '16px',
    },
    paddingBottom: {
      default: 'env(safe-area-inset-bottom)',
      '@media (min-width: 768px)': 0,
    },
    overflow: 'hidden',
  },
  handleWrap: {
    display: {
      default: 'flex',
      '@media (min-width: 768px)': 'none',
    },
    justifyContent: 'center',
    paddingTop: '10px',
    paddingBottom: '2px',
  },
  handle: {
    width: '36px',
    height: '4px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-border-emphasized'],
  },
  header: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '48px',
    paddingBlock: '10px',
    paddingInline: '52px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  closeBtn: {
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '32px',
    height: '32px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    filter: {
      default: 'none',
      ':hover': 'brightness(0.95)',
    },
  },
  body: {
    padding: '12px 16px 16px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  footer: {
    padding: '10px 16px 16px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
  },
});

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export default function BottomSheet({ isOpen, onClose, title, children, footer }: BottomSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-fb-backdrop=""
      {...stylex.props(styles.backdrop)}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Sheet'}
    >
      <div data-fb-sheet="" {...stylex.props(styles.sheet)}>
        <div {...stylex.props(styles.handleWrap)}>
          <span {...stylex.props(styles.handle)} />
        </div>

        {title && (
          <div {...stylex.props(styles.header)}>
            <Text size="lg" weight="bold" color="primary">
              {title}
            </Text>
            <button type="button" aria-label="Close" onClick={onClose} {...stylex.props(styles.closeBtn)}>
              <X size={18} />
            </button>
          </div>
        )}

        <div {...stylex.props(styles.body)}>{children}</div>

        {footer && <div {...stylex.props(styles.footer)}>{footer}</div>}
      </div>
    </div>
  );
}
