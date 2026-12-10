import { useState, type FormEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Banner } from '@astryxdesign/core/Banner';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';

const styles = stylex.create({
  page: {
    minHeight: '100vh',
    backgroundColor: colorVars['--color-background-body'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
  },
  container: {
    maxWidth: '940px',
    width: '100%',
    display: 'grid',
    gridTemplateColumns: {
      default: '1fr',
      '@media (min-width: 768px)': '1fr 1fr',
    },
    gap: '40px',
    alignItems: 'center',
  },
  brandCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    textAlign: {
      default: 'center',
      '@media (min-width: 768px)': 'left',
    },
  },
  wordmark: {
    fontSize: '56px',
    fontWeight: 800,
    letterSpacing: '-0.04em',
    lineHeight: 1.05,
    color: colorVars['--color-accent'],
    fontFamily: 'inherit',
  },
  tagline: {
    fontSize: '22px',
    lineHeight: 1.3,
    color: colorVars['--color-text-primary'],
  },
  cardOuter: {
    maxWidth: '420px',
    width: '100%',
    marginInline: 'auto',
  },
  cardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: colorVars['--color-accent'],
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  passwordRow: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  inputFlex: {
    flex: 1,
    minWidth: 0,
  },
});

export default function LoginGate() {
  const { login } = useAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setSubmitting(true);
    setError(null);
    const res = await login(password);
    if (!res.ok) {
      setError(res.error || 'Incorrect password');
    }
    setSubmitting(false);
  };

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.container)}>
        {/* Brand Column */}
        <div {...stylex.props(styles.brandCol)}>
          <div {...stylex.props(styles.wordmark)}>facebook</div>
          <p {...stylex.props(styles.tagline)}>
            Your personal, private Facebook archive — preserved forever.
          </p>
          <Text size="sm" color="secondary">
            Protected by password authentication and private Cloudflare R2 storage.
          </Text>
        </div>

        {/* Login Card */}
        <div {...stylex.props(styles.cardOuter)}>
          <Card padding={6} elevation="med">
            <div {...stylex.props(styles.cardBody)}>
              <div {...stylex.props(styles.cardHeader)}>
                <Lock size={20} />
                <Heading level={2} weight="bold">
                  Unlock Archive
                </Heading>
              </div>

              <form onSubmit={handleSubmit} {...stylex.props(styles.form)}>
                <div {...stylex.props(styles.passwordRow)}>
                  <div {...stylex.props(styles.inputFlex)}>
                    <TextInput
                      label="Archive password"
                      isLabelHidden
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={val => setPassword(val)}
                      placeholder="Enter archive password"
                      size="lg"
                      width="100%"
                      hasAutoFocus
                    />
                  </div>
                  <Button
                    label={showPassword ? 'Hide password' : 'Show password'}
                    variant="secondary"
                    size="lg"
                    isIconOnly
                    icon={showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    onClick={() => setShowPassword(s => !s)}
                  />
                </div>

                {error && <Banner status="error" title={error} />}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={submitting}
                  isDisabled={!password.trim()}
                  label={submitting ? 'Unlocking...' : 'Log In'}
                />
              </form>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
