import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from '../hooks/useArchiveData';
import {
  ArchiveProfile,
  ArchivePost,
  ArchivePhoto,
  ArchiveVideo,
  FriendsData,
} from '../types/archive';
import { formatShortDate, formatCount } from '../utils/format';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import MediaLightbox, { LightboxItem } from '../components/MediaLightbox';
import { PostSkeleton } from '../components/ui/Skeleton';

type ProfileTab = 'posts' | 'about' | 'friends' | 'photos' | 'videos';

export default function ProfilePage() {
  const { manifest } = useAuth();
  const [tab, setTab] = useState<ProfileTab>('posts');
  const [selectedYear, setSelectedYear] = useState<string>(manifest?.years?.[0]?.year || '');
  const [visiblePosts, setVisiblePosts] = useState(15);
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null);

  const { data: profile } = useArchiveData<ArchiveProfile>('profile.json');
  const activeYear = selectedYear || manifest?.years?.[0]?.year || '';
  const { data: yearPosts, loading: postsLoading } = useArchiveData<ArchivePost[]>(
    tab === 'posts' && activeYear ? `posts/years/${activeYear}.json` : null
  );
  const { data: friendsData } = useArchiveData<FriendsData>(
    tab === 'posts' || tab === 'friends' ? 'friends/index.json' : null
  );
  const { data: photosPage1 } = useArchiveData<ArchivePhoto[]>(
    tab === 'posts' || tab === 'photos' ? 'media/photos-page-1.json' : null
  );
  const { data: videos } = useArchiveData<ArchiveVideo[]>(
    tab === 'videos' ? 'media/videos.json' : null
  );

  const joinedDate = useMemo(() => {
    if (!profile?.registrationTimestamp) return '';
    return new Date(profile.registrationTimestamp * 1000).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [profile]);

  if (!profile) {
    return (
      <div className="max-w-5xl mx-auto px-4 pt-6">
        <PostSkeleton count={2} />
      </div>
    );
  }

  return (
    <div>
      {/* Full-Bleed White Top Band (Authentic Present-Day Facebook Profile Header) */}
      <div className="bg-white dark:bg-fb-dm-card shadow-fb-card border-b fb-divider">
        <div className="max-w-5xl mx-auto">
          {/* Cover Photo */}
          <div className="relative h-56 sm:h-72 md:h-80 md:rounded-b-xl overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-700">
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
                className="w-full h-full object-cover cursor-pointer"
              />
            )}
          </div>

          {/* Avatar + Identity + Tabs */}
          <div className="px-4 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-16 sm:-mt-12 relative z-10 pb-4 border-b fb-divider">
              <div
                className="rounded-full border-4 border-white dark:border-fb-dm-card bg-white dark:bg-fb-dm-card w-fit cursor-pointer"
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

              <div className="flex-1 min-w-0 sm:pb-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-fb-text dark:text-fb-dm-text">
                  {profile.name}
                  {profile.otherNames.length > 0 && (
                    <span className="text-lg font-normal fb-muted ml-2">
                      ({profile.otherNames[0]})
                    </span>
                  )}
                </h1>
                <p className="text-sm font-semibold fb-muted mt-0.5">
                  {formatCount(manifest?.counts.friends || 0)} friends ·{' '}
                  {formatCount(manifest?.counts.posts || 0)} posts
                </p>
                {profile.bio && (
                  <p className="text-sm text-fb-text dark:text-fb-dm-text mt-1">{profile.bio}</p>
                )}
              </div>
            </div>

            {/* Unified Underline Profile Tabs */}
            <div className="flex gap-1 pt-1 overflow-x-auto">
              {([
                { id: 'posts', label: 'Posts' },
                { id: 'about', label: 'About' },
                { id: 'friends', label: 'Friends' },
                { id: 'photos', label: 'Photos' },
                { id: 'videos', label: 'Videos' },
              ] as const).map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative px-4 py-3 text-sm font-semibold rounded-lg transition-colors shrink-0 ${
                    tab === t.id
                      ? 'text-fb-blue'
                      : 'fb-muted hover:bg-fb-gray dark:hover:bg-fb-dm-hover'
                  }`}
                >
                  {t.label}
                  {tab === t.id && (
                    <span className="absolute bottom-0 left-2 right-2 h-[3px] bg-fb-blue rounded-t-full" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Profile Content */}
      <div className="max-w-5xl mx-auto px-3 sm:px-4 pt-4">
        {/* TAB: POSTS */}
        {tab === 'posts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Column: Intro + Photos + Friends */}
            <div className="lg:col-span-5 space-y-4">
              <div className="fb-card p-4 space-y-3">
                <h2 className="text-lg font-bold text-fb-text dark:text-fb-dm-text">Intro</h2>
                {profile.bio && (
                  <p className="text-sm text-center text-fb-text dark:text-fb-dm-text pb-2 border-b fb-divider">
                    {profile.bio}
                  </p>
                )}
                <div className="space-y-2.5 text-sm">
                  {profile.work.slice(0, 2).map((w, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <Briefcase className="w-5 h-5 fb-muted shrink-0 mt-0.5" />
                      <span>
                        {w.title ? `${w.title} at ` : 'Works at '}
                        <strong>{w.employer}</strong>
                      </span>
                    </div>
                  ))}
                  {profile.education.slice(0, 2).map((e, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <GraduationCap className="w-5 h-5 fb-muted shrink-0 mt-0.5" />
                      <span>
                        Studied at <strong>{e.name}</strong>
                      </span>
                    </div>
                  ))}
                  {profile.currentCity && (
                    <div className="flex items-center gap-2.5">
                      <HomeIcon className="w-5 h-5 fb-muted shrink-0" />
                      <span>
                        Lives in <strong>{profile.currentCity}</strong>
                      </span>
                    </div>
                  )}
                  {profile.hometown && (
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-5 h-5 fb-muted shrink-0" />
                      <span>
                        From <strong>{profile.hometown}</strong>
                      </span>
                    </div>
                  )}
                  {profile.relationship && (
                    <div className="flex items-center gap-2.5">
                      <Heart className="w-5 h-5 fb-muted shrink-0" />
                      <span>
                        {profile.relationship.status}
                        {profile.relationship.partner ? ` to ${profile.relationship.partner}` : ''}
                      </span>
                    </div>
                  )}
                  {joinedDate && (
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-5 h-5 fb-muted shrink-0" />
                      <span>Joined {joinedDate}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Photos 3x3 Preview */}
              <div className="fb-card p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-bold text-fb-text dark:text-fb-dm-text">Photos</h2>
                  <button
                    onClick={() => setTab('photos')}
                    className="text-sm font-medium text-fb-blue hover:underline"
                  >
                    See all photos
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg overflow-hidden">
                  {(photosPage1 || []).slice(0, 9).map((ph, idx) => (
                    <img
                      key={ph.uri}
                      src={ph.uri}
                      alt={ph.description || 'Photo'}
                      loading="lazy"
                      onClick={() =>
                        setLightbox({
                          items: (photosPage1 || []).slice(0, 9).map(p => ({
                            uri: p.uri,
                            type: 'photo',
                            caption: p.description,
                            timestamp: p.timestamp,
                          })),
                          index: idx,
                        })
                      }
                      className="w-full aspect-square object-cover cursor-pointer hover:brightness-90 transition"
                    />
                  ))}
                </div>
              </div>

              {/* Friends Preview */}
              <div className="fb-card p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-fb-text dark:text-fb-dm-text">Friends</h2>
                    <p className="text-xs fb-muted">
                      {formatCount(friendsData?.friends.length || 0)} friends
                    </p>
                  </div>
                  <Link to="/friends" className="text-sm font-medium text-fb-blue hover:underline">
                    See all friends
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(friendsData?.friends || []).slice(0, 9).map((fr, idx) => (
                    <div key={idx} className="text-center">
                      <div className="aspect-square rounded-lg overflow-hidden mb-1 flex items-center justify-center bg-fb-gray dark:bg-fb-dm-hover">
                        <Avatar name={fr.name} size="lg" />
                      </div>
                      <p className="text-xs font-semibold text-fb-text dark:text-fb-dm-text truncate">
                        {fr.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Year Selector + Posts */}
            <div className="lg:col-span-7">
              <div className="fb-card p-3 mb-4 flex items-center gap-1.5 overflow-x-auto">
                <span className="text-xs font-semibold fb-muted shrink-0 mr-1">Year:</span>
                {(manifest?.years || []).map(y => (
                  <button
                    key={y.year}
                    onClick={() => {
                      setSelectedYear(y.year);
                      setVisiblePosts(15);
                    }}
                    className={
                      activeYear === y.year
                        ? 'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 bg-fb-blue text-white'
                        : 'fb-pill'
                    }
                  >
                    {y.year}
                  </button>
                ))}
              </div>

              {postsLoading ? (
                <PostSkeleton count={3} />
              ) : (
                <>
                  {(yearPosts || []).slice(0, visiblePosts).map(post => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onOpenLightbox={(items, index) => setLightbox({ items, index })}
                    />
                  ))}

                  {yearPosts && visiblePosts < yearPosts.length && (
                    <div className="text-center mt-4">
                      <button
                        onClick={() => setVisiblePosts(v => v + 15)}
                        className="fb-btn-primary px-6"
                      >
                        Load More ({yearPosts.length - visiblePosts} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB: ABOUT */}
        {tab === 'about' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="fb-card p-5 space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-fb-blue" /> Work & Education
                </h2>
                {profile.work.map((w, i) => (
                  <div key={`w-${i}`} className="text-sm border-b fb-divider pb-2 last:border-0">
                    <p className="font-semibold">
                      {w.title || 'Worked'} {w.employer ? `at ${w.employer}` : ''}
                    </p>
                    {w.location && <p className="text-xs fb-muted">{w.location}</p>}
                    {w.description && <p className="text-xs mt-1">{w.description}</p>}
                  </div>
                ))}
                {profile.education.map((e, i) => (
                  <div key={`e-${i}`} className="text-sm border-b fb-divider pb-2 last:border-0">
                    <p className="font-semibold">{e.name}</p>
                    <p className="text-xs fb-muted">
                      {[e.schoolType, ...e.concentrations].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                ))}
              </div>

              <div className="fb-card p-5 space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Globe className="w-5 h-5 text-fb-blue" /> Basic Info & Places
                </h2>
                <div className="space-y-2 text-sm">
                  {profile.currentCity && <p><strong>Current City:</strong> {profile.currentCity}</p>}
                  {profile.hometown && <p><strong>Hometown:</strong> {profile.hometown}</p>}
                  {profile.birthday && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 fb-muted" />
                      <span>
                        <strong>Birthday:</strong> {profile.birthday.month}/{profile.birthday.day}/{profile.birthday.year}
                      </span>
                    </p>
                  )}
                  {profile.gender && <p><strong>Gender:</strong> {profile.gender}</p>}
                  {profile.languages.length > 0 && (
                    <p><strong>Languages:</strong> {profile.languages.join(', ')}</p>
                  )}
                  {profile.websites.length > 0 && (
                    <p><strong>Websites:</strong> {profile.websites.join(', ')}</p>
                  )}
                  {profile.favoriteQuotes && (
                    <div className="pt-2 border-t fb-divider">
                      <p className="font-semibold mb-1">Favorite Quotes</p>
                      <p className="italic fb-muted whitespace-pre-wrap">{profile.favoriteQuotes}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {profile.books.length > 0 && (
              <div className="fb-card p-5">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
                  <BookOpen className="w-5 h-5 text-fb-blue" /> Books ({profile.books.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  {profile.books.map((b, i) => (
                    <span key={i} className="fb-pill">
                      {b.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {profile.moviesAndTv.length > 0 && (
              <div className="fb-card p-5">
                <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
                  <Film className="w-5 h-5 text-fb-blue" /> Movies & TV ({profile.moviesAndTv.length})
                </h2>
                <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
                  {profile.moviesAndTv.map((m, i) => (
                    <span key={i} className="fb-pill">
                      {m.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: FRIENDS */}
        {tab === 'friends' && (
          <div className="fb-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Friends ({formatCount(friendsData?.friends.length || 0)})</h2>
              <Link to="/friends" className="text-sm font-semibold text-fb-blue hover:underline">
                Open Full Friends Page →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {(friendsData?.friends || []).slice(0, 60).map((fr, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border fb-divider">
                  <Avatar name={fr.name} size="md" />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{fr.name}</p>
                    <p className="text-xs fb-muted">Since {formatShortDate(fr.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: PHOTOS */}
        {tab === 'photos' && (
          <div className="fb-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Recent Photos</h2>
              <Link to="/photos" className="text-sm font-semibold text-fb-blue hover:underline">
                Open All Photos & Albums →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {(photosPage1 || []).slice(0, 40).map((ph, idx) => (
                <img
                  key={ph.uri}
                  src={ph.uri}
                  alt={ph.description || 'Photo'}
                  loading="lazy"
                  onClick={() =>
                    setLightbox({
                      items: (photosPage1 || []).slice(0, 40).map(p => ({
                        uri: p.uri,
                        type: 'photo',
                        caption: p.description,
                        timestamp: p.timestamp,
                      })),
                      index: idx,
                    })
                  }
                  className="w-full aspect-square object-cover rounded-lg cursor-pointer hover:brightness-90 transition"
                />
              ))}
            </div>
          </div>
        )}

        {/* TAB: VIDEOS */}
        {tab === 'videos' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(videos || []).slice(0, 20).map(v => (
              <div key={v.id} className="fb-card overflow-hidden">
                <video src={v.uri} controls preload="metadata" className="w-full max-h-72 bg-black" />
                <div className="p-3">
                  <p className="text-sm font-semibold line-clamp-2">{v.description || v.title || 'Video'}</p>
                  <p className="text-xs fb-muted mt-1">{formatShortDate(v.timestamp)}</p>
                </div>
              </div>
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
    </div>
  );
}
