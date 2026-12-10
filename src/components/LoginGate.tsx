import { useState, type FormEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Banner } from '@astryxdesign/core/Banner';
import { Text } from '@astryxdesign/core/Text';
import { Divider } from '@astryxdesign/core/Divider';
import { Stack, HStack } from '@astryxdesign/core/Stack';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const LANGUAGES = [
  'English (US)',
  'বাংলা',
  'हिन्दी',
  'Español',
  'Français (France)',
  'العربية',
  'Deutsch',
  'Português (Brasil)',
];

const ARCHIVE_SECTIONS = [
  'Posts',
  'Memories',
  'Friends',
  'Photos',
  'Videos',
  'Stories',
  'Groups',
  'Messenger',
  'Pages',
  'Events',
  'Saved',
  'Activity Log',
];

const styles = stylex.create({
  page: {
    minHeight: '100dvh',
    paddingTop: 'env(safe-area-inset-top)',
    backgroundColor: colorVars['--color-background-body'],
  },
  mainSection: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBlock: {
      default: '36px',
      '@media (min-width: 900px)': '72px',
    },
    paddingInline: '20px',
  },
  heroGrid: {
    maxWidth: '980px',
    width: '100%',
    display: 'grid',
    gridTemplateColumns: {
      default: '1fr',
      '@media (min-width: 900px)': '1fr 396px',
    },
    columnGap: '48px',
    rowGap: '32px',
    alignItems: 'center',
  },
  brandCol: {
    maxWidth: '500px',
    marginInline: {
      default: 'auto',
      '@media (min-width: 900px)': 0,
    },
    paddingBottom: {
      default: 0,
      '@media (min-width: 900px)': '48px',
    },
    textAlign: {
      default: 'center',
      '@media (min-width: 900px)': 'left',
    },
  },
  wordmark: {
    fontSize: {
      default: '48px',
      '@media (min-width: 900px)': '58px',
    },
    fontWeight: 800,
    letterSpacing: '-0.045em',
    lineHeight: 1.02,
    color: colorVars['--color-accent'],
    margin: 0,
    userSelect: 'none',
  },
  tagline: {
    fontSize: {
      default: '20px',
      '@media (min-width: 900px)': '26px',
    },
    fontWeight: 400,
    lineHeight: 1.28,
    color: colorVars['--color-text-primary'],
    margin: 0,
  },
  cardCol: {
    maxWidth: '396px',
    width: '100%',
    marginInline: 'auto',
  },
  loginCard: {
    borderRadius: radiusVars['--radius-element'],
  },
  passwordFieldWrap: {
    position: 'relative',
    width: '100%',
  },
  passwordControl: {
    paddingRight: '42px',
  },
  eyeToggleWrap: {
    position: 'absolute',
    right: '6px',
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'flex',
    alignItems: 'center',
  },
  cardFootnote: {
    textAlign: 'center',
    paddingInline: '8px',
  },
  footerSurface: {
    backgroundColor: colorVars['--color-background-surface'],
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colorVars['--color-border'],
  },
  footerInner: {
    maxWidth: '980px',
    width: '100%',
    marginInline: 'auto',
    paddingTop: '20px',
    paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
    paddingInline: '20px',
  },
});

export default function LoginGate() {
  const { login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHint, setShowResetHint] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setSubmitting(true);
    setError(null);
    const res = await login(password);
    if (!res.ok) {
      setError(res.error || 'The password you entered is incorrect.');
    }
    setSubmitting(false);
  };

  return (
    <Stack xstyle={styles.page}>
      {/* Main Facebook Split Layout */}
      <Stack as="main" xstyle={styles.mainSection}>
        <Stack xstyle={styles.heroGrid}>
          {/* Left Brand Column */}
          <Stack gap={3} xstyle={styles.brandCol}>
            <Text as="h1" xstyle={styles.wordmark}>
              facebook
            </Text>
            <Text as="p" xstyle={styles.tagline}>
              Revisit your memories, photos, posts, and moments from the people in your life.
            </Text>
          </Stack>

          {/* Right Authentication Card Column */}
          <Stack gap={5} xstyle={styles.cardCol}>
            <Card padding={4} elevation="med" xstyle={styles.loginCard}>
              <Stack as="form" gap={3} onSubmit={handleSubmit}>
                <Stack xstyle={styles.passwordFieldWrap}>
                  <TextInput
                    label="Password"
                    isLabelHidden
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={val => setPassword(val)}
                    placeholder="Password"
                    size="lg"
                    width="100%"
                    autoComplete="current-password"
                    hasAutoFocus
                    controlXstyle={styles.passwordControl}
                  />
                  {password.length > 0 && (
                    <Stack xstyle={styles.eyeToggleWrap}>
                      <Button
                        label={showPassword ? 'Hide password' : 'Show password'}
                        variant="ghost"
                        size="sm"
                        isIconOnly
                        icon={showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                        onClick={() => setShowPassword(s => !s)}
                      />
                    </Stack>
                  )}
                </Stack>

                {error && <Banner status="error" title={error} />}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  width="100%"
                  isLoading={submitting}
                  isDisabled={!password.trim()}
                  label={submitting ? 'Logging in...' : 'Log In'}
                />

                <HStack hAlign="center">
                  <Button
                    variant="ghost"
                    size="sm"
                    label="Forgot password?"
                    onClick={() => setShowResetHint(v => !v)}
                  />
                </HStack>

                {showResetHint && (
                  <Banner
                    status="info"
                    title="Reset your archive password"
                    description="Run `npm run set-password` in the fb-archive project directory to set a new password."
                  />
                )}

                <Divider />

                <HStack hAlign="center">
                  <Button
                    variant="secondary"
                    size="md"
                    icon={resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                    label={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    onClick={toggleTheme}
                  />
                </HStack>
              </Stack>
            </Card>

            <Text size="xsm" color="secondary" xstyle={styles.cardFootnote}>
              <Text as="span" size="xsm" weight="semibold" color="primary">
                Private Archive
              </Text>{' '}
              · Stored securely on Cloudflare R2 and protected by your password.
            </Text>
          </Stack>
        </Stack>
      </Stack>

      {/* Facebook-style Bottom Footer */}
      <Stack as="footer" xstyle={styles.footerSurface}>
        <Stack gap={2} xstyle={styles.footerInner}>
          <HStack gap={3} wrap="wrap">
            {LANGUAGES.map(lang => (
              <Text key={lang} size="2xs" color="secondary">
                {lang}
              </Text>
            ))}
          </HStack>
          <Divider />
          <HStack gap={3} wrap="wrap">
            {ARCHIVE_SECTIONS.map(section => (
              <Text key={section} size="2xs" color="secondary">
                {section}
              </Text>
            ))}
          </HStack>
          <Text size="2xs" color="secondary">
            Personal Facebook Archive · Meta © {new Date().getFullYear()}
          </Text>
        </Stack>
      </Stack>
    </Stack>
  );
}
