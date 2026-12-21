import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import * as stylex from '@stylexjs/stylex';
import {
  Briefcase,
  GraduationCap,
  Home as HomeIcon,
  MapPin,
  Heart,
  Calendar,
  BookOpen,
  Film,
  Globe,
  Clock,
  Plus,
} from 'lucide-react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { colorVars, radiusVars, shadowVars } from '@astryxdesign/core/theme/tokens.stylex';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import { useUserPosts } from '../hooks/useUserPosts';
import type {
  ArchiveProfile,
  ArchivePost,
  ArchivePhoto,
  ArchiveVideo,
  FriendsData,
} from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import FollowButton from '../components/FollowButton';
import PostCard from '../components/PostCard';
import PostComposer, { PostComposerModal } from '../components/PostComposer';
import MediaLightbox, { type LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton } from '../components/ui/Skeleton';
import PillTabs from '../components/ui/PillTabs';
import BottomSheet from '../components/ui/BottomSheet';

type ProfileTab = 'posts' | 'about' | 'friends' | 'photos' | 'videos';

function toLabel(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj.name === 'string') return obj.name;
    if (typeof obj.place === 'string') return obj.place;
    if (typeof obj.address === 'string') return obj.address;
    if (typeof obj.value === 'string') return obj.value;
  }
  return '';
}

const styles = stylex.create({
  loadingWrap: {
    maxWidth: '1024px',
    marginInline: 'auto',
    paddingInline: '16px',
    paddingTop: '24px',
  },
  topBand: {
    backgroundColor: colorVars['--color-background-surface'],
    boxShadow: shadowVars['--shadow-low'],
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  innerContainer: {
    maxWidth: '1024px',
    marginInline: 'auto',
  },
  coverWrap: {
    position: 'relative',
    height: {
      default: '180px',
      '@media (min-width: 640px)': '280px',
      '@media (min-width: 768px)': '340px',
    },
    borderBottomLeftRadius: {
      default: '0px',
      '@media (min-width: 768px)': '12px',
    },
    borderBottomRightRadius: {
      default: '0px',
      '@media (min-width: 768px)': '12px',
    },
    overflow: 'hidden',
    backgroundImage: 'linear-gradient(135deg, #0866FF 0%, #3730A3 100%)',
  },
  coverImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    cursor: 'pointer',
    display: 'block',
  },
  identitySection: {
    paddingInline: {
      default: '16px',
      '@media (min-width: 640px)': '32px',
    },
  },
  identityRow: {
    display: 'flex',
    flexDirection: {
      default: 'column',
      '@media (min-width: 640px)': 'row',
    },
    alignItems: {
      default: 'flex-start',
      '@media (min-width: 640px)': 'flex-end',
    },
    gap: {
      default: '10px',
      '@media (min-width: 640px)': '16px',
    },
    marginTop: {
      default: '-56px',
      '@media (min-width: 640px)': '-48px',
    },
    position: 'relative',
    zIndex: 10,
    paddingBottom: '16px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  avatarFrame: {
    borderRadius: radiusVars['--radius-full'],
    borderWidth: '4px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-background-surface'],
    backgroundColor: colorVars['--color-background-surface'],
    width: 'fit-content',
    cursor: 'pointer',
    display: 'flex',
  },
  nameBlock: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    overflowWrap: 'anywhere',
    paddingBottom: {
      default: '0px',
      '@media (min-width: 640px)': '8px',
    },
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  tabRow: {
    display: 'flex',
    gap: '4px',
    paddingTop: '4px',
    overflowX: 'auto',
  },
  tabBtn: {
    position: 'relative',
    paddingBlock: '12px',
    paddingInline: '16px',
    fontSize: '14px',
    fontWeight: 600,
    borderRadius: radiusVars['--radius-element'],
    borderWidth: 0,
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: 'transparent',
      ':hover': colorVars['--color-overlay-hover'],
    },
    color: colorVars['--color-text-secondary'],
  },
  tabBtnActive: {
    color: colorVars['--color-accent'],
    backgroundColor: {
      default: 'transparent',
      ':hover': 'transparent',
    },
  },
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: '8px',
    right: '8px',
    height: '3px',
    borderTopLeftRadius: '3px',
    borderTopRightRadius: '3px',
    backgroundColor: colorVars['--color-accent'],
  },
  contentWrap: {
    maxWidth: '1024px',
    marginInline: 'auto',
    paddingInline: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    paddingTop: {
      default: '6px',
      '@media (min-width: 768px)': '16px',
    },
  },
  dualActionRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
    width: '100%',
    paddingTop: '10px',
  },
  filterTextBtn: {
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: colorVars['--color-text-accent'],
    fontSize: '15px',
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: 'pointer',
    paddingBlock: '4px',
    paddingInline: '6px',
  },
  postsGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'minmax(0, 1fr)',
      '@media (min-width: 1024px)': 'minmax(0, 5fr) minmax(0, 7fr)',
    },
    gap: '16px',
    alignItems: 'start',
  },
  leftStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minWidth: 0,
  },
  introList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    fontSize: '14px',
    color: colorVars['--color-text-primary'],
    overflowWrap: 'anywhere',
    minWidth: 0,
  },
  introItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
  },
  bioCenter: {
    textAlign: 'center',
    paddingBottom: '10px',
    marginBottom: '10px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  sectionHeader: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    marginBottom: '12px',
  },
  accentBtn: {
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: colorVars['--color-text-accent'],
    fontSize: '14px',
    fontWeight: 500,
    cursor: 'pointer',
    textDecoration: {
      default: 'none',
      ':hover': 'underline',
    },
  },
  photoPreviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '6px',
    borderRadius: radiusVars['--radius-element'],
    overflow: 'hidden',
  },
  squareImg: {
    width: '100%',
    aspectRatio: '1 / 1',
    objectFit: 'cover',
    cursor: 'pointer',
    display: 'block',
  },
  friendsPreviewGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '10px',
  },
  friendTile: {
    textAlign: 'center',
    minWidth: 0,
  },
  friendAvatarBox: {
    aspectRatio: '1 / 1',
    borderRadius: radiusVars['--radius-element'],
    backgroundColor: colorVars['--color-background-muted'],
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '4px',
  },
  yearBarCard: {
    marginBottom: {
      default: '0px',
      '@media (min-width: 768px)': '16px',
    },
    borderRadius: {
      default: '0px',
      '@media (min-width: 768px)': radiusVars['--radius-element'],
    },
    boxShadow: {
      default: 'none',
      '@media (min-width: 768px)': shadowVars['--shadow-low'],
    },
    borderBottomWidth: {
      default: '1px',
      '@media (min-width: 768px)': '0px',
    },
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
  },
  yearStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    overflowX: 'auto',
  },
  pill: {
    paddingBlock: '6px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-full'],
    borderWidth: 0,
    fontSize: '12px',
    fontWeight: 600,
    flexShrink: 0,
    cursor: 'pointer',
    backgroundColor: {
      default: colorVars['--color-background-muted'],
      ':hover': colorVars['--color-neutral'],
    },
    color: colorVars['--color-text-primary'],
  },
  pillActive: {
    backgroundColor: {
      default: colorVars['--color-accent'],
      ':hover': colorVars['--color-accent'],
    },
    color: colorVars['--color-on-accent'],
  },
  aboutGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'minmax(0, 1fr)',
      '@media (min-width: 768px)': 'minmax(0, 1fr) minmax(0, 1fr)',
    },
    gap: '16px',
  },
  aboutItem: {
    paddingBottom: '10px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colorVars['--color-border'],
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  chipWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  chipWrapScroll: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    maxHeight: '256px',
    overflowY: 'auto',
  },
  chip: {
    paddingBlock: '6px',
    paddingInline: '12px',
    borderRadius: radiusVars['--radius-full'],
    backgroundColor: colorVars['--color-background-muted'],
    color: colorVars['--color-text-primary'],
    fontSize: '12px',
    fontWeight: 600,
  },
  friendsFullGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'minmax(0, 1fr)',
      '@media (min-width: 640px)': 'repeat(2, minmax(0, 1fr))',
      '@media (min-width: 768px)': 'repeat(3, minmax(0, 1fr))',
    },
    gap: '12px',
  },
  friendCardRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    borderRadius: radiusVars['--radius-element'],
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colorVars['--color-border'],
    minWidth: 0,
  },
  photosFullGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(3, minmax(0, 1fr))',
      '@media (min-width: 640px)': 'repeat(4, minmax(0, 1fr))',
      '@media (min-width: 768px)': 'repeat(5, minmax(0, 1fr))',
    },
    gap: {
      default: '3px',
      '@media (min-width: 640px)': '8px',
    },
  },
  videosGrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'minmax(0, 1fr)',
      '@media (min-width: 768px)': 'repeat(2, minmax(0, 1fr))',
    },
    gap: '16px',
  },
  videoEl: {
    width: '100%',
    maxHeight: '288px',
    backgroundColor: '#000000',
    display: 'block',
  },
  centerWrap: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '16px',
  },
});

export default function ProfilePage() {
  const { manifest, isAdmin, publicSections, followerCount } = useAuth();
  const [tab, setTab] = useState<ProfileTab>('posts');
  const [selectedYear, setSelectedYear] = useState<string>(manifest?.years?.[0]?.year || '');
  const [visiblePosts, setVisiblePosts] = useState(15);
  const [yearSheetOpen, setYearSheetOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const { data: profile } = useArchiveData<ArchiveProfile>('profile.json');
  const { posts: userPosts } = useUserPosts();

  const availableYears = useMemo(() => {
    const yearSet = new Set((manifest?.years || []).map(y => y.year));
    for (const p of userPosts) {
      if (p.timestamp > 0) yearSet.add(String(new Date(p.timestamp * 1000).getUTCFullYear()));
    }
    return Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  }, [manifest?.years, userPosts]);

  const activeYear = selectedYear || availableYears[0] || '';
  const hasArchiveYear = useMemo(
    () => Boolean(manifest?.years?.some(y => y.year === activeYear)),
    [manifest?.years, activeYear]
  );

  const { data: yearPosts, loading: postsLoading } = useArchiveData<ArchivePost[]>(
    tab === 'posts' && activeYear && hasArchiveYear ? `posts/years/${activeYear}.json` : null
  );
  const { data: friendsData } = useArchiveData<FriendsData>(
    isAdmin && (tab === 'posts' || tab === 'friends') ? 'friends/index.json' : null
  );
  const { data: photosPage1 } = useArchiveData<ArchivePhoto[]>(
    (isAdmin || publicSections.photos) && (tab === 'posts' || tab === 'photos') ? 'media/photos-page-1.json' : null
  );
  const { data: videos } = useArchiveData<ArchiveVideo[]>(
    (isAdmin || publicSections.videos) && tab === 'videos' ? 'media/videos.json' : null
  );

  const mergedYearPosts = useMemo(() => {
    const userForYear = userPosts.filter(
      p => p.timestamp > 0 && String(new Date(p.timestamp * 1000).getUTCFullYear()) === activeYear
    );
    return [...userForYear, ...(yearPosts || [])].sort((a, b) => b.timestamp - a.timestamp);
  }, [userPosts, yearPosts, activeYear]);

  const mergedPhotosPage1 = useMemo<ArchivePhoto[]>(() => {
    const userPhotos: ArchivePhoto[] = [];
    for (const p of userPosts) {
      for (const m of p.media || []) {
        if (m.type === 'photo') {
          userPhotos.push({
            uri: m.uri,
            timestamp: m.timestamp || p.timestamp,
            description: m.description || (p.text || '').slice(0, 120),
            album: 'Your Posts',
          });
        }
      }
    }
    const base = photosPage1 || [];
    if (userPhotos.length === 0) return base;
    const seen = new Set(userPhotos.map(p => p.uri));
    return [...userPhotos, ...base.filter(p => !seen.has(p.uri))];
  }, [userPosts, photosPage1]);

  const mergedVideos = useMemo<ArchiveVideo[]>(() => {
    const userVids: ArchiveVideo[] = [];
    for (const p of userPosts) {
      for (let i = 0; i < (p.media || []).length; i++) {
        const m = p.media[i];
        if (m.type === 'video') {
          userVids.push({
            id: `${p.id}-vid-${i}`,
            uri: m.uri,
            timestamp: m.timestamp || p.timestamp,
            title: m.title || '',
            description: m.description || p.text || '',
          });
        }
      }
    }
    const base = videos || [];
    if (userVids.length === 0) return base;
    const seen = new Set(userVids.map(v => v.uri));
    return [...userVids, ...base.filter(v => !seen.has(v.uri))];
  }, [userPosts, videos]);

  const joinedDate = useMemo(() => {
    if (!profile?.registrationTimestamp) return '';
    return new Date(profile.registrationTimestamp * 1000).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [profile]);

  if (!profile) {
    return (
      <div {...stylex.props(styles.loadingWrap)}>
        <PostSkeleton count={2} />
      </div>
    );
  }

  return (
    <div>
      {/* Full-Bleed Facebook Profile Header */}
      <div {...stylex.props(styles.topBand)}>
        <div {...stylex.props(styles.innerContainer)}>
          <div {...stylex.props(styles.coverWrap)}>
            {profile.coverPhoto && (
              <img
                src={profile.coverPhoto}
                alt="Cover"
                onClick={() =>
                  setLightbox({
                    items: [{ uri: profile.coverPhoto, type: 'photo', caption: 'Cover Photo' }],
                    index: 0,
                  })
                }
                {...stylex.props(styles.coverImg)}
              />
            )}
          </div>

          <div {...stylex.props(styles.identitySection)}>
            <div {...stylex.props(styles.identityRow)}>
              <div
                {...stylex.props(styles.avatarFrame)}
                onClick={() =>
                  profile.avatar &&
                  setLightbox({
                    items: [{ uri: profile.avatar, type: 'photo', caption: 'Profile Picture' }],
                    index: 0,
                  })
                }
              >
                <Avatar src={profile.avatar} name={profile.name} size="xl" />
              </div>

              <div {...stylex.props(styles.nameBlock)}>
                <Heading level={1} weight="bold">
                  {profile.name}
                  {profile.otherNames.length > 0 && toLabel(profile.otherNames[0]) && (
                    <Text size="lg" color="secondary" weight="normal">
                      {' '}({toLabel(profile.otherNames[0])})
                    </Text>
                  )}
                </Heading>
                <Text size="sm" weight="semibold" color="secondary">
                  {formatCount(followerCount)} {followerCount === 1 ? 'follower' : 'followers'}
                  {isAdmin && ` · ${formatCount(manifest?.counts.friends || 0)} friends`}
                  {' · '}
                  {formatCount((manifest?.counts.posts || 0) + userPosts.length)} posts
                </Text>
                {toLabel(profile.bio) && (
                  <Text size="sm" color="primary">
                    {toLabel(profile.bio)}
                  </Text>
                )}
                <div {...stylex.props(styles.dualActionRow)}>
                  {isAdmin ? (
                    <Button
                      variant="primary"
                      icon={<Plus size={16} />}
                      label="Create post"
                      onClick={() => setComposerOpen(true)}
                    />
                  ) : (
                    <FollowButton fullWidth />
                  )}
                  <Button
                    variant="secondary"
                    label="About"
                    onClick={() => setTab('about')}
                  />
                </div>
              </div>
            </div>

            <div style={{ paddingBlock: '8px' }}>
              <PillTabs
                items={[
                  { id: 'posts', label: 'Posts' },
                  { id: 'about', label: 'About' },
                  ...(isAdmin ? [{ id: 'friends' as ProfileTab, label: 'Friends' }] : []),
                  ...(isAdmin || publicSections.photos ? [{ id: 'photos' as ProfileTab, label: 'Photos' }] : []),
                  ...(isAdmin || publicSections.videos ? [{ id: 'videos' as ProfileTab, label: 'Videos' }] : []),
                ]}
                activeId={tab}
                onChange={setTab}
                ariaLabel="Profile sections"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div {...stylex.props(styles.contentWrap)}>
        {tab === 'posts' && (
          <div {...stylex.props(styles.postsGrid)}>
            <div {...stylex.props(styles.leftStack)}>
              <Card padding={4} elevation="low">
                <Heading level={2} weight="bold" style={{ marginBottom: '12px' }}>
                  Intro
                </Heading>
                {toLabel(profile.bio) && (
                  <div {...stylex.props(styles.bioCenter)}>
                    <Text size="sm" color="primary">
                      {toLabel(profile.bio)}
                    </Text>
                  </div>
                )}
                <div {...stylex.props(styles.introList)}>
                  {profile.work.slice(0, 2).map((w, i) => (
                    <div key={i} {...stylex.props(styles.introItem)}>
                      <Briefcase size={18} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
                      <span>
                        {w.title ? `${w.title} at ` : 'Works at '}
                        <strong>{w.employer}</strong>
                      </span>
                    </div>
                  ))}
                  {profile.education.slice(0, 2).map((e, i) => (
                    <div key={i} {...stylex.props(styles.introItem)}>
                      <GraduationCap size={18} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
                      <span>
                        Studied at <strong>{e.name}</strong>
                      </span>
                    </div>
                  ))}
                  {profile.currentCity && (
                    <div {...stylex.props(styles.introItem)}>
                      <HomeIcon size={18} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
                      <span>
                        Lives in <strong>{profile.currentCity}</strong>
                      </span>
                    </div>
                  )}
                  {profile.hometown && (
                    <div {...stylex.props(styles.introItem)}>
                      <MapPin size={18} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
                      <span>
                        From <strong>{profile.hometown}</strong>
                      </span>
                    </div>
                  )}
                  {profile.relationship && (
                    <div {...stylex.props(styles.introItem)}>
                      <Heart size={18} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
                      <span>
                        {profile.relationship.status}
                        {profile.relationship.partner ? ` to ${profile.relationship.partner}` : ''}
                      </span>
                    </div>
                  )}
                  {joinedDate && (
                    <div {...stylex.props(styles.introItem)}>
                      <Clock size={18} color="var(--color-icon-secondary)" style={{ flexShrink: 0 }} />
                      <span>Joined {joinedDate}</span>
                    </div>
                  )}
                </div>
              </Card>

              {(isAdmin || publicSections.photos) && (
                <Card padding={4} elevation="low">
                  <div {...stylex.props(styles.sectionHeader)}>
                    <Heading level={2} weight="bold">
                      Photos
                    </Heading>
                    <button type="button" onClick={() => setTab('photos')} {...stylex.props(styles.accentBtn)}>
                      See all photos
                    </button>
                  </div>
                  <div {...stylex.props(styles.photoPreviewGrid)}>
                    {mergedPhotosPage1.slice(0, 9).map((ph, idx) => (
                      <img
                        key={ph.uri}
                        src={ph.uri}
                        alt={ph.description || 'Photo'}
                        loading="lazy"
                        onClick={() =>
                          setLightbox({
                            items: mergedPhotosPage1.slice(0, 9).map(p => ({
                              uri: p.uri,
                              type: 'photo',
                              caption: p.description,
                              timestamp: p.timestamp,
                            })),
                            index: idx,
                          })
                        }
                        {...stylex.props(styles.squareImg)}
                      />
                    ))}
                  </div>
                </Card>
              )}

              {isAdmin && (
                <Card padding={4} elevation="low">
                  <div {...stylex.props(styles.sectionHeader)}>
                    <div>
                      <Heading level={2} weight="bold">
                        Friends
                      </Heading>
                      <Text size="xsm" color="secondary">
                        {formatCount(friendsData?.friends.length || 0)} friends
                      </Text>
                    </div>
                    <Link to="/friends" {...stylex.props(styles.accentBtn)}>
                      See all friends
                    </Link>
                  </div>
                  <div {...stylex.props(styles.friendsPreviewGrid)}>
                    {(friendsData?.friends || []).slice(0, 9).map((fr, idx) => (
                      <div key={idx} {...stylex.props(styles.friendTile)}>
                        <div {...stylex.props(styles.friendAvatarBox)}>
                          <Avatar name={fr.name} size="lg" />
                        </div>
                        <Text size="xsm" weight="semibold" color="primary" maxLines={1} display="block">
                          {fr.name}
                        </Text>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            <div style={{ minWidth: 0 }}>
              {isAdmin && <PostComposer />}

              <Card padding={3} elevation="low" xstyle={styles.yearBarCard}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <Text size="base" weight="bold" color="primary">
                    {activeYear ? `All posts · ${activeYear}` : 'All posts'}
                  </Text>
                  <button
                    type="button"
                    onClick={() => setYearSheetOpen(true)}
                    {...stylex.props(styles.filterTextBtn)}
                  >
                    Filters
                  </button>
                </div>
              </Card>

              <BottomSheet
                isOpen={yearSheetOpen}
                onClose={() => setYearSheetOpen(false)}
                title="Filter posts by year"
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {availableYears.map(yr => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setSelectedYear(yr);
                        setVisiblePosts(15);
                        setYearSheetOpen(false);
                      }}
                      {...stylex.props(styles.pill, activeYear === yr && styles.pillActive)}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </BottomSheet>

              {postsLoading && hasArchiveYear ? (
                <PostSkeleton count={3} />
              ) : (
                <>
                  {mergedYearPosts.slice(0, visiblePosts).map(post => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onOpenLightbox={(items, index) => setLightbox({ items, index })}
                    />
                  ))}

                  {visiblePosts < mergedYearPosts.length && (
                    <div {...stylex.props(styles.centerWrap)}>
                      <Button
                        variant="primary"
                        size="lg"
                        label={`Load More (${mergedYearPosts.length - visiblePosts} remaining)`}
                        onClick={() => setVisiblePosts(v => v + 15)}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'about' && (
          <div {...stylex.props(styles.leftStack)}>
            <div {...stylex.props(styles.aboutGrid)}>
              <Card padding={5} elevation="low">
                <div {...stylex.props(styles.leftStack)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Briefcase size={18} color="var(--color-accent)" />
                    <Heading level={2} weight="bold">
                      Work &amp; Education
                    </Heading>
                  </div>
                  {profile.work.map((w, i) => (
                    <div key={`w-${i}`} {...stylex.props(styles.aboutItem)}>
                      <Text size="sm" weight="semibold" color="primary">
                        {w.title || 'Worked'} {w.employer ? `at ${w.employer}` : ''}
                      </Text>
                      {w.location && <Text size="xsm" color="secondary">{w.location}</Text>}
                      {w.description && <Text size="xsm" color="primary">{w.description}</Text>}
                    </div>
                  ))}
                  {profile.education.map((e, i) => (
                    <div key={`e-${i}`} {...stylex.props(styles.aboutItem)}>
                      <Text size="sm" weight="semibold" color="primary">{e.name}</Text>
                      <Text size="xsm" color="secondary">
                        {[toLabel(e.schoolType), ...(e.concentrations || []).map(toLabel)].filter(Boolean).join(' · ')}
                      </Text>
                    </div>
                  ))}
                </div>
              </Card>

              <Card padding={5} elevation="low">
                <div {...stylex.props(styles.leftStack)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={18} color="var(--color-accent)" />
                    <Heading level={2} weight="bold">
                      Basic Info &amp; Places
                    </Heading>
                  </div>
                  <div {...stylex.props(styles.introList)}>
                    {profile.currentCity && <p style={{ margin: 0 }}><strong>Current City:</strong> {profile.currentCity}</p>}
                    {profile.hometown && <p style={{ margin: 0 }}><strong>Hometown:</strong> {profile.hometown}</p>}
                    {profile.birthday && (
                      <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={15} color="var(--color-icon-secondary)" />
                        <span>
                          <strong>Birthday:</strong> {profile.birthday.month}/{profile.birthday.day}/{profile.birthday.year}
                        </span>
                      </p>
                    )}
                    {profile.gender && <p style={{ margin: 0 }}><strong>Gender:</strong> {profile.gender}</p>}
                    {profile.otherNames.length > 1 && (
                      <p style={{ margin: 0 }}>
                        <strong>Other Names:</strong>{' '}
                        {profile.otherNames.map(toLabel).filter(Boolean).join(', ')}
                      </p>
                    )}
                    {profile.placesLived.length > 0 && (
                      <p style={{ margin: 0 }}>
                        <strong>Places Lived:</strong>{' '}
                        {profile.placesLived.map(p => toLabel(p?.place ?? p)).filter(Boolean).join(', ')}
                      </p>
                    )}
                    {profile.languages.length > 0 && (
                      <p style={{ margin: 0 }}>
                        <strong>Languages:</strong>{' '}
                        {profile.languages.map(toLabel).filter(Boolean).join(', ')}
                      </p>
                    )}
                    {profile.websites.length > 0 && (
                      <p style={{ margin: 0 }}>
                        <strong>Websites:</strong>{' '}
                        {profile.websites.map(toLabel).filter(Boolean).join(', ')}
                      </p>
                    )}
                    {profile.favoriteQuotes && (
                      <div style={{ paddingTop: '8px', borderTop: '1px solid var(--color-border)' }}>
                        <Text size="sm" weight="semibold" display="block">Favorite Quotes</Text>
                        <Text size="sm" color="secondary" display="block">{profile.favoriteQuotes}</Text>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>

            {profile.books.length > 0 && (
              <Card padding={5} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <BookOpen size={18} color="var(--color-accent)" />
                  <Heading level={2} weight="bold">
                    Books ({profile.books.length})
                  </Heading>
                </div>
                <div {...stylex.props(styles.chipWrap)}>
                  {profile.books.map((b, i) => (
                    <span key={i} {...stylex.props(styles.chip)}>{b.name}</span>
                  ))}
                </div>
              </Card>
            )}

            {profile.moviesAndTv.length > 0 && (
              <Card padding={5} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <Film size={18} color="var(--color-accent)" />
                  <Heading level={2} weight="bold">
                    Movies &amp; TV ({profile.moviesAndTv.length})
                  </Heading>
                </div>
                <div {...stylex.props(styles.chipWrapScroll)}>
                  {profile.moviesAndTv.map((m, i) => (
                    <span key={i} {...stylex.props(styles.chip)}>{m.name}</span>
                  ))}
                </div>
              </Card>
            )}

            {profile.profileUpdates && profile.profileUpdates.length > 0 && (
              <Card padding={5} elevation="low">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <Clock size={18} color="var(--color-accent)" />
                  <Heading level={2} weight="bold">
                    Profile Updates ({profile.profileUpdates.length})
                  </Heading>
                </div>
                <div {...stylex.props(styles.introList)}>
                  {profile.profileUpdates.slice(0, 30).map((u, i) => (
                    <div key={i} {...stylex.props(styles.aboutItem)}>
                      <Text size="sm" weight="semibold" color="primary">{u.title || 'Profile update'}</Text>
                      {u.attachments.length > 0 && (
                        <Text size="xsm" color="secondary">{u.attachments.join(' · ')}</Text>
                      )}
                      {u.timestamp > 0 && (
                        <Text size="2xs" color="secondary">{formatShortDate(u.timestamp)}</Text>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {tab === 'friends' && (
          <Card padding={4} elevation="low">
            <div {...stylex.props(styles.sectionHeader)}>
              <Heading level={2} weight="bold">
                Friends ({formatCount(friendsData?.friends.length || 0)})
              </Heading>
              <Link to="/friends" {...stylex.props(styles.accentBtn)}>
                Open Full Friends Page →
              </Link>
            </div>
            <div {...stylex.props(styles.friendsFullGrid)}>
              {(friendsData?.friends || []).slice(0, 60).map((fr, idx) => (
                <div key={idx} {...stylex.props(styles.friendCardRow)}>
                  <Avatar name={fr.name} size="md" />
                  <div style={{ minWidth: 0 }}>
                    <Text size="sm" weight="semibold" color="primary" maxLines={1} display="block">
                      {fr.name}
                    </Text>
                    <Text size="xsm" color="secondary" display="block">
                      Since {formatShortDate(fr.timestamp)}
                    </Text>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === 'photos' && (
          <Card padding={4} elevation="low">
            <div {...stylex.props(styles.sectionHeader)}>
              <Heading level={2} weight="bold">
                Recent Photos
              </Heading>
              <Link to="/photos" {...stylex.props(styles.accentBtn)}>
                Open All Photos &amp; Albums →
              </Link>
            </div>
            <div {...stylex.props(styles.photosFullGrid)}>
              {mergedPhotosPage1.slice(0, 40).map((ph, idx) => (
                <img
                  key={ph.uri}
                  src={ph.uri}
                  alt={ph.description || 'Photo'}
                  loading="lazy"
                  onClick={() =>
                    setLightbox({
                      items: mergedPhotosPage1.slice(0, 40).map(p => ({
                        uri: p.uri,
                        type: 'photo',
                        caption: p.description,
                        timestamp: p.timestamp,
                      })),
                      index: idx,
                    })
                  }
                  style={{ borderRadius: '8px' }}
                  {...stylex.props(styles.squareImg)}
                />
              ))}
            </div>
          </Card>
        )}

        {tab === 'videos' && (
          <div {...stylex.props(styles.videosGrid)}>
            {mergedVideos.slice(0, 20).map(v => (
              <Card key={v.id} padding={0} elevation="low" style={{ overflow: 'hidden' }}>
                <video src={v.uri} controls preload="metadata" {...stylex.props(styles.videoEl)} />
                <div style={{ padding: '12px' }}>
                  <Text size="sm" weight="semibold" color="primary" maxLines={2} display="block">
                    {v.description || v.title || 'Video'}
                  </Text>
                  <Text size="xsm" color="secondary" display="block">
                    {formatShortDate(v.timestamp)}
                  </Text>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {lightbox && (
        <MediaLightbox
          items={lightbox.items}
          index={lightbox.index}
          onChangeIndex={index => setLightbox(prev => (prev ? { ...prev, index } : null))}
          onClose={() => setLightbox(null)}
        />
      )}
      {isAdmin && <PostComposerModal isOpen={composerOpen} onClose={() => setComposerOpen(false)} />}
    </div>
  );
}
