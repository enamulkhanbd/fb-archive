import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Clock, Calendar } from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useArchiveData } from '../hooks/useArchiveData';
import type { ArchivePost } from '../types/archive';
import { formatMonthName } from '../utils/format';
import PostCard from '../components/PostCard';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton, EmptyState } from '../components/ui/Skeleton';

const styles = stylex.create({
  feedCol: {
    maxWidth: '680px',
    marginInline: 'auto',
  },
  heroCard: {
    marginBottom: '16px',
    overflow: 'hidden',
  },
  heroBanner: {
    backgroundImage: 'linear-gradient(120deg, #1D4ED8 0%, #0866FF 55%, #0EA5E9 100%)',
    padding: '24px',
    color: '#FFFFFF',
  },
  heroEyebrow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    opacity: 0.9,
    marginBottom: '4px',
  },
  heroTitle: {
    fontSize: '28px',
    fontWeight: 800,
    margin: 0,
    lineHeight: 1.2,
  },
  heroSub: {
    fontSize: '14px',
    opacity: 0.92,
    marginTop: '4px',
    marginBottom: 0,
  },
  pickerBar: {
    padding: '14px 16px',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '10px',
  },
  pickerLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  select: {
    height: '34px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  yearHeading: {
    fontSize: '12px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: colorVars['--color-text-accent'],
    paddingInline: '8px',
    marginBottom: '6px',
  },
});

export default function MemoriesPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [day, setDay] = useState(now.getDate());
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const { data: onThisDay, loading } = useArchiveData<Record<string, ArchivePost[]>>(
    'posts/on-this-day.json'
  );

  const key = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const memories = onThisDay?.[key] || [];

  return (
    <div {...stylex.props(styles.feedCol)}>
      <Card padding={0} elevation="low" xstyle={styles.heroCard}>
        <div {...stylex.props(styles.heroBanner)}>
          <div {...stylex.props(styles.heroEyebrow)}>
            <Clock size={15} />
            <span>On This Day</span>
          </div>
          <h1 {...stylex.props(styles.heroTitle)}>
            {formatMonthName(month)} {day}
          </h1>
          <p {...stylex.props(styles.heroSub)}>
            {memories.length} {memories.length === 1 ? 'memory' : 'memories'} across the years
          </p>
        </div>

        <div {...stylex.props(styles.pickerBar)}>
          <span {...stylex.props(styles.pickerLabel)}>
            <Calendar size={15} color="var(--color-accent)" />
            <Text size="xsm" weight="semibold" color="secondary">
              Browse any date:
            </Text>
          </span>
          <select
            value={month}
            onChange={e => setMonth(Number(e.target.value))}
            aria-label="Month"
            {...stylex.props(styles.select)}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>
                {formatMonthName(m)}
              </option>
            ))}
          </select>
          <select
            value={day}
            onChange={e => setDay(Number(e.target.value))}
            aria-label="Day"
            {...stylex.props(styles.select)}
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant="secondary"
            label="Today"
            onClick={() => {
              const t = new Date();
              setMonth(t.getMonth() + 1);
              setDay(t.getDate());
            }}
          />
        </div>
      </Card>

      {loading ? (
        <PostSkeleton count={2} />
      ) : memories.length === 0 ? (
        <EmptyState
          icon={<Clock size={24} />}
          title={`No posts on ${formatMonthName(month)} ${day}`}
          description="Try picking another month or day above to explore memories across the years."
        />
      ) : (
        <div>
          {memories.map(post => {
            const year = new Date(post.timestamp * 1000).getUTCFullYear();
            const yearsAgo = now.getFullYear() - year;
            return (
              <div key={post.id}>
                <div {...stylex.props(styles.yearHeading)}>
                  {year}{' '}
                  {yearsAgo > 0 ? `· ${yearsAgo} ${yearsAgo === 1 ? 'year' : 'years'} ago` : ''}
                </div>
                <PostCard
                  post={post}
                  onOpenLightbox={(items, index) => setLightbox({ items, index })}
                />
              </div>
            );
          })}
        </div>
      )}

      {lightbox && (
        <MediaLightbox
          items={lightbox.items}
          index={lightbox.index}
          onChangeIndex={index => setLightbox(prev => (prev ? { ...prev, index } : null))}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
