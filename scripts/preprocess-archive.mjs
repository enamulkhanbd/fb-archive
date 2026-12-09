import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ARCHIVE_DIR = path.join(ROOT, 'Accounts-Center');
const OUT_DIR = path.join(ROOT, '.archive-dist', 'data');

const utf8Decoder = new TextDecoder('utf-8');

function decodeFbString(str) {
  if (typeof str !== 'string' || !str) return '';
  let hasHighByte = false;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code > 0xff) return str;
    if (code >= 0x80) hasHighByte = true;
  }
  if (!hasHighByte) return str;
  try {
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
    return utf8Decoder.decode(bytes);
  } catch {
    return str;
  }
}

function decodeDeep(val) {
  if (typeof val === 'string') return decodeFbString(val);
  if (Array.isArray(val)) return val.map(decodeDeep);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = decodeDeep(v);
    }
    return out;
  }
  return val;
}

function readJson(relPath) {
  const full = path.join(ARCHIVE_DIR, relPath);
  if (!fs.existsSync(full)) return null;
  try {
    return decodeDeep(JSON.parse(fs.readFileSync(full, 'utf8')));
  } catch (err) {
    console.warn(`Warning: Failed to parse ${relPath}:`, err.message);
    return null;
  }
}

function writeJson(relPath, data) {
  const full = path.join(OUT_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, JSON.stringify(data));
}

function toMediaUrl(uri) {
  if (!uri || typeof uri !== 'string') return '';
  if (uri.startsWith('http://') || uri.startsWith('https://')) return uri;
  const clean = uri.replace(/^\/+/, '').replace(/\\/g, '/');
  return `/api/media/${clean}`;
}

function mediaExists(uri) {
  if (!uri || uri.startsWith('http://') || uri.startsWith('https://')) return Boolean(uri);
  const clean = uri.replace(/^\/+/, '').replace(/\\/g, '/');
  return fs.existsSync(path.join(ARCHIVE_DIR, clean));
}

function isVideoUri(uri) {
  return /\.(mp4|mov|webm|m4v|3gp|avi)$/i.test(uri || '');
}

function isAudioUri(uri) {
  return /\.(mp3|m4a|wav|ogg|aac|opus)$/i.test(uri || '');
}

function slugify(str) {
  const base = (str || 'unknown')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  let hash = 0;
  for (let i = 0; i < (str || '').length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return `${base || 'group'}-${Math.abs(hash).toString(36)}`;
}

function extractLabelValue(labelValues, labelName) {
  if (!Array.isArray(labelValues)) return '';
  const found = labelValues.find(lv => lv.label === labelName);
  return found?.value || '';
}

function extractGroupNameFromTitle(title) {
  if (!title) return '';
  // e.g. "Enamul Khan posted in Kushtia Club."
  const postedIn = title.match(/\bposted in\s+(.+?)\.?$/i);
  if (postedIn) return postedIn[1].trim();
  const sharedTo = title.match(/\bto the group:?\s+(.+?)\.?$/i);
  if (sharedTo) return sharedTo[1].trim();
  const inGroup = title.match(/\bin\s+(.+?)\.?$/i);
  if (inGroup) return inGroup[1].trim();
  return '';
}

function cleanOutDir() {
  if (fs.existsSync(OUT_DIR)) {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

function main() {
  if (!fs.existsSync(ARCHIVE_DIR)) {
    console.error(`Error: Accounts-Center directory not found at ${ARCHIVE_DIR}`);
    process.exit(1);
  }

  console.log('Starting Facebook archive preprocessing...');
  const t0 = Date.now();
  cleanOutDir();

  // ---------------------------------------------------------------------------
  // 1. ALBUMS (also used to resolve real Profile Picture & Cover Photo)
  // ---------------------------------------------------------------------------
  const albumDir = path.join(ARCHIVE_DIR, 'your_facebook_activity/posts/album');
  const albums = [];
  let profileAvatarUrl = '';
  let coverPhotoUrl = '';

  if (fs.existsSync(albumDir)) {
    const albumFiles = fs.readdirSync(albumDir).filter(f => f.endsWith('.json'));
    for (const file of albumFiles) {
      const raw = readJson(`your_facebook_activity/posts/album/${file}`);
      if (!raw) continue;
      const photos = (raw.photos || [])
        .filter(p => p.uri)
        .map((p, idx) => ({
          id: `${file.replace('.json', '')}-${idx}`,
          uri: toMediaUrl(p.uri),
          rawUri: p.uri,
          timestamp: p.creation_timestamp || 0,
          title: p.title || '',
          description: p.description || '',
          exists: mediaExists(p.uri),
        }))
        .sort((a, b) => b.timestamp - a.timestamp);

      const cover = raw.cover_photo?.uri
        ? toMediaUrl(raw.cover_photo.uri)
        : photos[0]?.uri || '';

      const albumName = raw.name || 'Untitled Album';
      const lastModified = raw.last_modified_timestamp || photos[0]?.timestamp || 0;

      if (!profileAvatarUrl && /profile\s*picture/i.test(albumName) && photos.length > 0) {
        profileAvatarUrl = photos[0].uri;
      }
      if (!coverPhotoUrl && /cover\s*photo/i.test(albumName) && photos.length > 0) {
        coverPhotoUrl = photos[0].uri;
      }

      albums.push({
        id: slugify(albumName),
        name: albumName,
        description: raw.description || '',
        coverPhoto: cover,
        lastModified,
        photoCount: photos.length,
        photos,
      });
    }
  }
  albums.sort((a, b) => b.lastModified - a.lastModified);
  writeJson('media/albums.json', albums);
  console.log(`  [Albums] ${albums.length} albums processed`);

  // ---------------------------------------------------------------------------
  // 2. PROFILE & ABOUT
  // ---------------------------------------------------------------------------
  const rawProfile = readJson('personal_information/profile_information/profile_information.json')?.profile_v2 || {};
  const rawBooks = readJson('personal_information/profile_information/books.json')?.profile_books || [];
  const rawMovies = readJson('personal_information/profile_information/movies_and_tv.json')?.profile_movies_tv || [];
  const rawUpdates = readJson('personal_information/profile_information/profile_update_history.json')?.profile_updates_v2 || [];

  const profile = {
    name: rawProfile.name?.full_name || 'Facebook User',
    firstName: rawProfile.name?.first_name || '',
    lastName: rawProfile.name?.last_name || '',
    otherNames: (rawProfile.other_names || []).map(n => n.name).filter(Boolean),
    username: rawProfile.username || '',
    bio: rawProfile.intro_bio || rawProfile.about_me || '',
    aboutMe: rawProfile.about_me || '',
    favoriteQuotes: rawProfile.favorite_quotes || '',
    birthday: rawProfile.birthday || null,
    gender: rawProfile.gender?.gender_option || '',
    currentCity: rawProfile.current_city?.name || '',
    hometown: rawProfile.hometown?.name || '',
    placesLived: (rawProfile.places_lived || []).map(p => ({
      place: p.place || p.name || '',
      startTimestamp: p.start_timestamp || 0,
    })),
    relationship: rawProfile.relationship?.status
      ? {
          status: rawProfile.relationship.status,
          partner: rawProfile.relationship.partner || '',
          timestamp: rawProfile.relationship.timestamp || 0,
        }
      : null,
    work: (rawProfile.work_experiences || []).map(w => ({
      employer: w.employer || '',
      title: w.title || '',
      location: w.location || '',
      description: w.description || '',
      startTimestamp: w.start_timestamp || 0,
      endTimestamp: w.end_timestamp || 0,
    })),
    education: (rawProfile.education_experiences || []).map(e => ({
      name: e.name || '',
      schoolType: e.school_type || '',
      concentrations: e.concentrations || [],
      startTimestamp: e.start_timestamp || 0,
      endTimestamp: e.end_timestamp || 0,
      graduated: Boolean(e.graduated),
    })),
    languages: (rawProfile.languages || []).map(l => l.name || l).filter(Boolean),
    websites: (rawProfile.websites || []).map(w => w.address || w).filter(Boolean),
    registrationTimestamp: rawProfile.registration_timestamp || 0,
    avatar: profileAvatarUrl,
    coverPhoto: coverPhotoUrl,
    books: rawBooks.map(b => ({ name: b.name || b.title || '', timestamp: b.timestamp || 0 })).filter(b => b.name),
    moviesAndTv: rawMovies.map(m => ({ name: m.name || m.title || '', timestamp: m.timestamp || 0 })).filter(m => m.name),
    profileUpdates: rawUpdates
      .slice(0, 200)
      .map(u => ({
        title: u.title || '',
        timestamp: u.timestamp || 0,
        attachments: (u.attachments || []).flatMap(a =>
          (a.data || []).map(d => d.text || d.name || '').filter(Boolean)
        ),
      }))
      .sort((a, b) => b.timestamp - a.timestamp),
  };
  writeJson('profile.json', profile);
  console.log(`  [Profile] ${profile.name} (avatar: ${profile.avatar ? 'found' : 'fallback'}, cover: ${profile.coverPhoto ? 'found' : 'fallback'})`);

  // ---------------------------------------------------------------------------
  // 3. POSTS (Timeline + Posts on other pages/profiles)
  // ---------------------------------------------------------------------------
  const rawPosts = readJson('your_facebook_activity/posts/your_posts__check_ins__photos_and_videos_1.json') || [];
  const rawOtherPosts = readJson('your_facebook_activity/posts/posts_on_other_pages_and_profiles.json') || [];

  const allPosts = [];
  const postPhotos = [];

  rawPosts.forEach((raw, idx) => {
    const text = (raw.data || []).find(d => d.post)?.post?.trim() || '';
    const title = raw.title || '';
    const media = [];
    const places = [];
    const events = [];
    const links = [];

    for (const att of raw.attachments || []) {
      for (const d of att.data || []) {
        if (d.media?.uri) {
          const url = toMediaUrl(d.media.uri);
          const item = {
            uri: url,
            type: isVideoUri(d.media.uri) ? 'video' : 'photo',
            title: d.media.title || '',
            description: d.media.description || '',
            timestamp: d.media.creation_timestamp || raw.timestamp || 0,
          };
          media.push(item);
          if (item.type === 'photo') {
            postPhotos.push({
              uri: url,
              timestamp: item.timestamp,
              description: item.description || text.slice(0, 100),
            });
          }
        }
        if (d.place) {
          places.push({
            name: d.place.name || '',
            address: d.place.address || '',
            url: d.place.url || '',
          });
        }
        if (d.event) {
          events.push({
            name: d.event.name || '',
            startTimestamp: d.event.start_timestamp || 0,
            endTimestamp: d.event.end_timestamp || 0,
          });
        }
        if (d.external_context?.url) {
          links.push({
            url: d.external_context.url,
            name: d.external_context.name || '',
          });
        }
      }
    }

    if (!text && media.length === 0 && places.length === 0 && events.length === 0 && links.length === 0) {
      return;
    }

    const ts = raw.timestamp || 0;
    const isMemory = title.toLowerCase().includes('memory');
    allPosts.push({
      id: `post-${ts}-${idx}`,
      timestamp: ts,
      title,
      text,
      media,
      places,
      events,
      links,
      isMemory,
      source: 'timeline',
    });
  });

  rawOtherPosts.forEach((raw, idx) => {
    const text = extractLabelValue(raw.label_values, 'Message').trim();
    const target = extractLabelValue(raw.label_values, 'Target');
    if (!text) return;
    const ts = raw.timestamp || 0;
    allPosts.push({
      id: `other-post-${ts}-${idx}`,
      timestamp: ts,
      title: target ? `${profile.name} posted on ${target}` : `${profile.name} posted on another timeline`,
      text,
      media: [],
      places: [],
      events: [],
      links: [],
      isMemory: false,
      source: 'other_timeline',
    });
  });

  allPosts.sort((a, b) => b.timestamp - a.timestamp);

  // Split posts by year and build On-This-Day index
  const postsByYear = {};
  const onThisDay = {};

  for (const post of allPosts) {
    const d = new Date(post.timestamp * 1000);
    const year = post.timestamp > 0 ? String(d.getUTCFullYear()) : 'unknown';
    if (!postsByYear[year]) postsByYear[year] = [];
    postsByYear[year].push(post);

    if (post.timestamp > 0) {
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const key = `${mm}-${dd}`;
      if (!onThisDay[key]) onThisDay[key] = [];
      onThisDay[key].push(post);
    }
  }

  const yearsIndex = Object.entries(postsByYear)
    .map(([year, list]) => ({
      year,
      count: list.length,
      months: Array.from(
        new Set(list.map(p => new Date(p.timestamp * 1000).getUTCMonth() + 1))
      ).sort((a, b) => b - a),
    }))
    .sort((a, b) => (b.year === 'unknown' ? -1 : Number(b.year) - Number(a.year)));

  writeJson('posts/index.json', { total: allPosts.length, years: yearsIndex });
  for (const [year, list] of Object.entries(postsByYear)) {
    writeJson(`posts/years/${year}.json`, list);
  }
  writeJson('posts/on-this-day.json', onThisDay);
  console.log(`  [Posts] ${allPosts.length} posts across ${yearsIndex.length} years`);

  // ---------------------------------------------------------------------------
  // 4. PHOTOS (deduplicated), VIDEOS, STORIES
  // ---------------------------------------------------------------------------
  const rawUncatPhotos = readJson('your_facebook_activity/posts/your_uncategorized_photos.json')?.other_photos_v2 || [];
  const photoMap = new Map();

  for (const album of albums) {
    for (const ph of album.photos) {
      if (!photoMap.has(ph.uri)) {
        photoMap.set(ph.uri, {
          uri: ph.uri,
          timestamp: ph.timestamp,
          description: ph.description || album.name,
          album: album.name,
        });
      }
    }
  }
  for (const ph of postPhotos) {
    if (!photoMap.has(ph.uri)) {
      photoMap.set(ph.uri, {
        uri: ph.uri,
        timestamp: ph.timestamp,
        description: ph.description || '',
        album: 'Timeline Photos',
      });
    }
  }
  for (const ph of rawUncatPhotos) {
    if (!ph.uri) continue;
    const uri = toMediaUrl(ph.uri);
    if (!photoMap.has(uri)) {
      photoMap.set(uri, {
        uri,
        timestamp: ph.creation_timestamp || 0,
        description: ph.description || ph.title || '',
        album: 'Uncategorized',
      });
    }
  }

  const allPhotos = Array.from(photoMap.values()).sort((a, b) => b.timestamp - a.timestamp);
  const PHOTOS_PAGE_SIZE = 120;
  const photoTotalPages = Math.max(1, Math.ceil(allPhotos.length / PHOTOS_PAGE_SIZE));
  writeJson('media/photos-index.json', {
    total: allPhotos.length,
    pageSize: PHOTOS_PAGE_SIZE,
    totalPages: photoTotalPages,
  });
  for (let p = 0; p < photoTotalPages; p++) {
    writeJson(`media/photos-page-${p + 1}.json`, allPhotos.slice(p * PHOTOS_PAGE_SIZE, (p + 1) * PHOTOS_PAGE_SIZE));
  }

  const rawVideos = readJson('your_facebook_activity/posts/your_videos.json')?.videos_v2 || [];
  const videos = rawVideos
    .filter(v => v.uri)
    .map((v, idx) => ({
      id: `video-${idx}`,
      uri: toMediaUrl(v.uri),
      timestamp: v.creation_timestamp || 0,
      title: v.title || '',
      description: v.description || '',
    }))
    .sort((a, b) => b.timestamp - a.timestamp);
  writeJson('media/videos.json', videos);

  const rawStories = readJson('your_facebook_activity/stories/archived_stories.json')?.archived_stories_v2 || [];
  const stories = rawStories
    .map((s, idx) => {
      const media = (s.attachments || [])
        .flatMap(a => a.data || [])
        .map(d => d.media)
        .filter(m => m?.uri)[0];
      if (!media) return null;
      return {
        id: `story-${idx}`,
        uri: toMediaUrl(media.uri),
        type: isVideoUri(media.uri) ? 'video' : 'photo',
        timestamp: s.timestamp || media.creation_timestamp || 0,
        title: s.title || '',
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.timestamp - a.timestamp);
  writeJson('media/stories.json', stories);
  console.log(`  [Media] ${allPhotos.length} photos, ${videos.length} videos, ${stories.length} stories`);

  // ---------------------------------------------------------------------------
  // 5. GROUPS (Admined, Joined, 4,361 Group Posts, 2,739 Group Comments)
  // ---------------------------------------------------------------------------
  const rawAdmined = readJson('your_facebook_activity/groups/your_groups.json')?.groups_admined_v2 || [];
  const rawJoined = readJson('your_facebook_activity/groups/your_group_membership_activity.json')?.groups_joined_v2 || [];
  const rawGroupPosts = readJson('your_facebook_activity/groups/group_posts_and_comments.json')?.group_posts_v2 || [];
  const rawGroupComments = readJson('your_facebook_activity/groups/your_comments_in_groups.json')?.group_comments_v2 || [];

  const groupsMap = new Map();
  function ensureGroup(name) {
    const clean = (name || 'Other Group Activity').trim();
    if (!groupsMap.has(clean)) {
      groupsMap.set(clean, {
        name: clean,
        slug: slugify(clean),
        isAdmin: false,
        joinedAt: 0,
        posts: [],
        comments: [],
      });
    }
    return groupsMap.get(clean);
  }

  for (const g of rawAdmined) {
    const entry = ensureGroup(g.name);
    entry.isAdmin = true;
    if (!entry.joinedAt || (g.timestamp && g.timestamp < entry.joinedAt)) {
      entry.joinedAt = g.timestamp || 0;
    }
  }

  for (const g of rawJoined) {
    const name = g.data?.[0]?.name || g.title?.replace(/^You became a member of\s+/i, '').replace(/\.$/, '') || '';
    if (!name) continue;
    const entry = ensureGroup(name);
    if (g.timestamp && (!entry.joinedAt || g.timestamp < entry.joinedAt)) {
      entry.joinedAt = g.timestamp;
    }
  }

  const allGroupPosts = [];
  rawGroupPosts.forEach((raw, idx) => {
    const text = (raw.data || []).find(d => d.post)?.post?.trim() || '';
    const title = raw.title || '';
    const groupName = extractGroupNameFromTitle(title) || 'Other Group Posts';
    const media = [];
    const links = [];

    for (const att of raw.attachments || []) {
      for (const d of att.data || []) {
        if (d.media?.uri) {
          media.push({
            uri: toMediaUrl(d.media.uri),
            type: isVideoUri(d.media.uri) ? 'video' : 'photo',
            description: d.media.description || '',
          });
        }
        if (d.external_context?.url) {
          links.push({ url: d.external_context.url, name: d.external_context.name || '' });
        }
      }
    }

    if (!text && media.length === 0 && links.length === 0 && !title) return;

    const grp = ensureGroup(groupName);
    const postObj = {
      id: `gpost-${raw.timestamp || 0}-${idx}`,
      timestamp: raw.timestamp || 0,
      groupName: grp.name,
      groupSlug: grp.slug,
      title,
      text,
      media,
      links,
    };
    grp.posts.push(postObj);
    allGroupPosts.push(postObj);
  });

  rawGroupComments.forEach((raw, idx) => {
    const c = (raw.data || []).find(d => d.comment)?.comment;
    const commentText = c?.comment?.trim() || '';
    const groupName = c?.group || extractGroupNameFromTitle(raw.title) || 'Other Group Comments';
    if (!commentText && !raw.title) return;
    const grp = ensureGroup(groupName);
    grp.comments.push({
      id: `gcomment-${raw.timestamp || 0}-${idx}`,
      timestamp: c?.timestamp || raw.timestamp || 0,
      groupName: grp.name,
      author: c?.author || profile.name,
      text: commentText,
      title: raw.title || '',
    });
  });

  allGroupPosts.sort((a, b) => b.timestamp - a.timestamp);

  const groupsList = Array.from(groupsMap.values())
    .map(g => {
      g.posts.sort((a, b) => b.timestamp - a.timestamp);
      g.comments.sort((a, b) => b.timestamp - a.timestamp);
      if (g.posts.length > 0 || g.comments.length > 0) {
        writeJson(`groups/by-group/${g.slug}.json`, {
          name: g.name,
          slug: g.slug,
          isAdmin: g.isAdmin,
          joinedAt: g.joinedAt,
          posts: g.posts,
          comments: g.comments,
        });
      }
      return {
        name: g.name,
        slug: g.slug,
        isAdmin: g.isAdmin,
        joinedAt: g.joinedAt,
        postCount: g.posts.length,
        commentCount: g.comments.length,
        lastActivity: Math.max(g.posts[0]?.timestamp || 0, g.comments[0]?.timestamp || 0, g.joinedAt || 0),
      };
    })
    .sort((a, b) => (b.postCount + b.commentCount) - (a.postCount + a.commentCount) || b.lastActivity - a.lastActivity);

  writeJson('groups/index.json', {
    totalGroups: groupsList.length,
    totalPosts: allGroupPosts.length,
    totalComments: rawGroupComments.length,
    groups: groupsList,
  });

  const GPOSTS_PAGE_SIZE = 80;
  const gFeedPages = Math.max(1, Math.ceil(allGroupPosts.length / GPOSTS_PAGE_SIZE));
  writeJson('groups/feed-index.json', {
    total: allGroupPosts.length,
    pageSize: GPOSTS_PAGE_SIZE,
    totalPages: gFeedPages,
  });
  for (let p = 0; p < gFeedPages; p++) {
    writeJson(`groups/feed-page-${p + 1}.json`, allGroupPosts.slice(p * GPOSTS_PAGE_SIZE, (p + 1) * GPOSTS_PAGE_SIZE));
  }
  console.log(`  [Groups] ${groupsList.length} groups, ${allGroupPosts.length} group posts, ${rawGroupComments.length} comments`);

  // ---------------------------------------------------------------------------
  // 6. FRIENDS & FOLLOWERS
  // ---------------------------------------------------------------------------
  const friends = (readJson('connections/friends/your_friends.json')?.friends_v2 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }))
    .sort((a, b) => b.timestamp - a.timestamp);
  const followers = (readJson('connections/followers/people_who_followed_you.json')?.followers_v3 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }));
  const following = (readJson("connections/followers/who_you've_followed.json")?.following_v3 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }))
    .sort((a, b) => b.timestamp - a.timestamp);
  const removedFriends = (readJson('connections/friends/removed_friends.json')?.deleted_friends_v2 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }))
    .sort((a, b) => b.timestamp - a.timestamp);
  const receivedRequests = (readJson('connections/friends/received_friend_requests.json')?.received_requests_v2 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }))
    .sort((a, b) => b.timestamp - a.timestamp);
  const sentRequests = (readJson('connections/friends/sent_friend_requests.json')?.sent_requests_v2 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }))
    .sort((a, b) => b.timestamp - a.timestamp);
  const rejectedRequests = (readJson('connections/friends/rejected_friend_requests.json')?.rejected_requests_v2 || [])
    .map(f => ({ name: f.name || '', timestamp: f.timestamp || 0 }))
    .sort((a, b) => b.timestamp - a.timestamp);

  writeJson('friends/index.json', {
    friends,
    followers,
    following,
    removedFriends,
    receivedRequests,
    sentRequests,
    rejectedRequests,
  });
  console.log(`  [Friends] ${friends.length} friends, ${followers.length} followers, ${following.length} following`);

  // ---------------------------------------------------------------------------
  // 7. MESSENGER (inbox, e2ee_cutover, filtered_threads, legacy_threads, message_requests)
  // ---------------------------------------------------------------------------
  const msgFolders = [
    { dir: 'inbox', label: 'inbox' },
    { dir: 'e2ee_cutover', label: 'e2ee' },
    { dir: 'message_requests', label: 'requests' },
    { dir: 'filtered_threads', label: 'filtered' },
    { dir: 'legacy_threads', label: 'legacy' },
  ];

  const threadSummaries = [];
  let totalMessagesCount = 0;

  for (const folder of msgFolders) {
    const folderPath = path.join(ARCHIVE_DIR, 'your_facebook_activity/messages', folder.dir);
    if (!fs.existsSync(folderPath)) continue;

    for (const threadDirName of fs.readdirSync(folderPath)) {
      const threadPath = path.join(folderPath, threadDirName);
      if (!fs.statSync(threadPath).isDirectory()) continue;

      const msgFiles = fs
        .readdirSync(threadPath)
        .filter(f => /^message_\d+\.json$/.test(f))
        .sort((a, b) => {
          const na = Number(a.match(/\d+/)[0]);
          const nb = Number(b.match(/\d+/)[0]);
          return na - nb;
        });

      if (msgFiles.length === 0) continue;

      let title = threadDirName;
      let participants = [];
      const messages = [];

      for (const mf of msgFiles) {
        const data = readJson(`your_facebook_activity/messages/${folder.dir}/${threadDirName}/${mf}`);
        if (!data) continue;
        if (data.title) title = data.title;
        if (Array.isArray(data.participants) && participants.length === 0) {
          participants = data.participants.map(p => p.name).filter(Boolean);
        }
        for (const m of data.messages || []) {
          messages.push({
            sender: m.sender_name || '',
            timestampMs: m.timestamp_ms || 0,
            content: m.content || '',
            photos: (m.photos || []).map(p => toMediaUrl(p.uri)).filter(Boolean),
            videos: (m.videos || []).map(v => toMediaUrl(v.uri)).filter(Boolean),
            audio: (m.audio_files || []).map(a => toMediaUrl(a.uri)).filter(Boolean),
            gifs: (m.gifs || []).map(g => toMediaUrl(g.uri)).filter(Boolean),
            sticker: m.sticker?.uri ? toMediaUrl(m.sticker.uri) : '',
            share: m.share?.link ? { link: m.share.link, text: m.share.share_text || '' } : null,
            reactions: (m.reactions || []).map(r => ({ reaction: r.reaction || '', actor: r.actor || '' })),
          });
        }
      }

      // Chronological order (oldest -> newest)
      messages.sort((a, b) => a.timestampMs - b.timestampMs);
      totalMessagesCount += messages.length;

      const threadId = `${folder.label}__${threadDirName}`;
      const lastMsg = messages[messages.length - 1];
      const lastPreview =
        lastMsg?.content ||
        (lastMsg?.photos?.length ? '📷 Sent a photo' : '') ||
        (lastMsg?.videos?.length ? '🎬 Sent a video' : '') ||
        (lastMsg?.audio?.length ? '🎤 Sent a voice message' : '') ||
        (lastMsg?.sticker ? 'Sent a sticker' : '') ||
        (lastMsg?.share ? '🔗 Shared a link' : '');

      writeJson(`messages/threads/${threadId}.json`, {
        id: threadId,
        folder: folder.label,
        title,
        participants,
        messageCount: messages.length,
        messages,
      });

      threadSummaries.push({
        id: threadId,
        folder: folder.label,
        title,
        participants,
        messageCount: messages.length,
        lastTimestampMs: lastMsg?.timestampMs || 0,
        lastSender: lastMsg?.sender || '',
        lastPreview: lastPreview.slice(0, 120),
      });
    }
  }

  threadSummaries.sort((a, b) => b.lastTimestampMs - a.lastTimestampMs);
  writeJson('messages/index.json', {
    totalThreads: threadSummaries.length,
    totalMessages: totalMessagesCount,
    threads: threadSummaries,
  });
  console.log(`  [Messenger] ${threadSummaries.length} threads, ${totalMessagesCount} messages`);

  // ---------------------------------------------------------------------------
  // 8. PAGES, EVENTS, SAVED
  // ---------------------------------------------------------------------------
  const pagesLiked = (readJson("your_facebook_activity/pages/pages_you've_liked.json")?.page_likes_v2 || [])
    .map(p => ({ name: p.name || '', timestamp: p.timestamp || 0, url: p.url || '' }))
    .sort((a, b) => b.timestamp - a.timestamp);
  const pagesFollowed = (readJson('your_facebook_activity/pages/pages_and_profiles_you_follow.json')?.pages_followed_v2 || [])
    .map(p => ({ name: p.title || p.data?.[0]?.name || '', timestamp: p.timestamp || 0 }))
    .filter(p => p.name)
    .sort((a, b) => b.timestamp - a.timestamp);
  const yourPages = (readJson('your_facebook_activity/pages/your_pages.json')?.pages_v2 || [])
    .map(p => ({ name: p.name || '', timestamp: p.timestamp || 0, url: p.url || '' }))
    .sort((a, b) => b.timestamp - a.timestamp);
  writeJson('pages/index.json', { liked: pagesLiked, followed: pagesFollowed, owned: yourPages });

  const hostedEvents = (readJson('your_facebook_activity/events/your_events.json')?.your_events_v2 || [])
    .map(e => ({
      name: e.name || '',
      startTimestamp: e.start_timestamp || 0,
      endTimestamp: e.end_timestamp || 0,
      place: e.place?.name || '',
      description: e.description || '',
    }))
    .sort((a, b) => b.startTimestamp - a.startTimestamp);
  const invitedEvents = (readJson('your_facebook_activity/events/event_invitations.json')?.events_invited_v2 || [])
    .map(e => ({ name: e.name || '', startTimestamp: e.start_timestamp || 0, endTimestamp: e.end_timestamp || 0 }))
    .sort((a, b) => b.startTimestamp - a.startTimestamp);
  const rawResponses = readJson('your_facebook_activity/events/your_event_responses.json')?.event_responses_v2 || {};
  const mapEvt = arr =>
    (arr || [])
      .map(e => ({ name: e.name || '', startTimestamp: e.start_timestamp || 0, endTimestamp: e.end_timestamp || 0 }))
      .sort((a, b) => b.startTimestamp - a.startTimestamp);
  writeJson('events/index.json', {
    hosted: hostedEvents,
    joined: mapEvt(rawResponses.events_joined),
    interested: mapEvt(rawResponses.events_interested),
    declined: mapEvt(rawResponses.events_declined),
    invited: invitedEvents,
  });

  const savedItems = (readJson('your_facebook_activity/saved_items_and_collections/your_saved_items.json')?.saves_v2 || [])
    .map((s, idx) => {
      const ext = (s.attachments || []).flatMap(a => a.data || []).find(d => d.external_context)?.external_context;
      return {
        id: `saved-${idx}`,
        timestamp: s.timestamp || 0,
        title: s.title || '',
        name: ext?.name || '',
        url: ext?.url || '',
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
  const rawCollections = readJson('your_facebook_activity/saved_items_and_collections/collections.json') || [];
  const collections = rawCollections.map((c, idx) => ({
    id: `col-${idx}`,
    timestamp: c.timestamp || 0,
    name: extractLabelValue(c.label_values, 'Name') || extractLabelValue(c.label_values, 'Title') || `Collection ${idx + 1}`,
  }));
  writeJson('saved/index.json', { items: savedItems, collections });
  console.log(`  [Pages/Events/Saved] ${pagesLiked.length} liked pages, ${hostedEvents.length + invitedEvents.length} events, ${savedItems.length} saved`);

  // ---------------------------------------------------------------------------
  // 9. ACTIVITY LOG (Comments, Likes/Reactions, Notifications, Search History)
  // ---------------------------------------------------------------------------
  const rawComments = readJson('your_facebook_activity/comments_and_reactions/comments.json')?.comments_v2 || [];
  const comments = rawComments
    .map((c, idx) => {
      const inner = (c.data || []).find(d => d.comment)?.comment;
      return {
        id: `comment-${idx}`,
        timestamp: inner?.timestamp || c.timestamp || 0,
        title: c.title || '',
        text: inner?.comment || '',
        author: inner?.author || profile.name,
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);

  const COMMENTS_PAGE_SIZE = 200;
  const commentPages = Math.max(1, Math.ceil(comments.length / COMMENTS_PAGE_SIZE));
  writeJson('activity/comments-index.json', {
    total: comments.length,
    pageSize: COMMENTS_PAGE_SIZE,
    totalPages: commentPages,
  });
  for (let p = 0; p < commentPages; p++) {
    writeJson(`activity/comments-page-${p + 1}.json`, comments.slice(p * COMMENTS_PAGE_SIZE, (p + 1) * COMMENTS_PAGE_SIZE));
  }

  // Reactions across all likes_and_reactions_*.json files
  const reactionsDir = path.join(ARCHIVE_DIR, 'your_facebook_activity/comments_and_reactions');
  const reactionFiles = fs.existsSync(reactionsDir)
    ? fs.readdirSync(reactionsDir).filter(f => /^likes_and_reactions_\d+\.json$/.test(f))
    : [];

  const reactions = [];
  const reactionBreakdown = {};
  for (const rf of reactionFiles) {
    const arr = readJson(`your_facebook_activity/comments_and_reactions/${rf}`) || [];
    for (const r of arr) {
      const type = r.data?.[0]?.reaction?.reaction || 'LIKE';
      reactionBreakdown[type] = (reactionBreakdown[type] || 0) + 1;
      reactions.push({
        timestamp: r.timestamp || 0,
        reaction: type,
        title: r.title || '',
      });
    }
  }
  reactions.sort((a, b) => b.timestamp - a.timestamp);

  const REACTIONS_PAGE_SIZE = 500;
  const reactionPages = Math.max(1, Math.ceil(reactions.length / REACTIONS_PAGE_SIZE));
  writeJson('activity/reactions-index.json', {
    total: reactions.length,
    pageSize: REACTIONS_PAGE_SIZE,
    totalPages: reactionPages,
    breakdown: reactionBreakdown,
  });
  for (let p = 0; p < reactionPages; p++) {
    writeJson(`activity/reactions-page-${p + 1}.json`, reactions.slice(p * REACTIONS_PAGE_SIZE, (p + 1) * REACTIONS_PAGE_SIZE));
  }

  const notifications = (readJson('logged_information/notifications/notifications.json')?.notifications_v2 || [])
    .map((n, idx) => ({
      id: `notif-${idx}`,
      timestamp: n.timestamp || 0,
      text: n.text || '',
      unread: Boolean(n.unread),
      href: n.href || '',
    }))
    .sort((a, b) => b.timestamp - a.timestamp);
  writeJson('activity/notifications.json', notifications);

  const searches = (readJson('logged_information/search/your_search_history.json')?.searches_v2 || [])
    .map((s, idx) => ({
      id: `search-${idx}`,
      timestamp: s.timestamp || 0,
      query: s.data?.[0]?.text || s.attachments?.[0]?.data?.[0]?.text || '',
    }))
    .filter(s => s.query)
    .sort((a, b) => b.timestamp - a.timestamp);
  writeJson('activity/search-history.json', searches);
  console.log(`  [Activity] ${comments.length} comments, ${reactions.length} reactions, ${notifications.length} notifications, ${searches.length} searches`);

  // ---------------------------------------------------------------------------
  // 10. COMPACT GLOBAL SEARCH INDEX
  // ---------------------------------------------------------------------------
  const searchIndex = {
    posts: allPosts
      .filter(p => p.text || p.places.length > 0 || p.events.length > 0)
      .map(p => ({
        id: p.id,
        y: p.timestamp > 0 ? new Date(p.timestamp * 1000).getUTCFullYear() : 0,
        t: p.timestamp,
        s: (p.text || p.places.map(x => x.name).join(' ') || p.events.map(x => x.name).join(' ')).slice(0, 220),
      })),
    groupPosts: allGroupPosts
      .filter(p => p.text)
      .map(p => ({
        id: p.id,
        g: p.groupName,
        gs: p.groupSlug,
        t: p.timestamp,
        s: p.text.slice(0, 180),
      })),
    groups: groupsList.map(g => ({ n: g.name, sl: g.slug, pc: g.postCount, cc: g.commentCount })),
    friends: friends.map(f => ({ n: f.name, t: f.timestamp })),
    pages: [...yourPages, ...pagesLiked, ...pagesFollowed].slice(0, 2500).map(p => ({ n: p.name, t: p.timestamp })),
    threads: threadSummaries.map(t => ({ id: t.id, n: t.title, p: t.lastPreview, t: t.lastTimestampMs })),
  };
  writeJson('search/index.json', searchIndex);

  // ---------------------------------------------------------------------------
  // 11. MANIFEST
  // ---------------------------------------------------------------------------
  const manifest = {
    generatedAt: new Date().toISOString(),
    profile: {
      name: profile.name,
      avatar: profile.avatar,
      coverPhoto: profile.coverPhoto,
      bio: profile.bio,
      currentCity: profile.currentCity,
      hometown: profile.hometown,
      registrationTimestamp: profile.registrationTimestamp,
    },
    counts: {
      posts: allPosts.length,
      albums: albums.length,
      photos: allPhotos.length,
      videos: videos.length,
      stories: stories.length,
      groups: groupsList.length,
      groupPosts: allGroupPosts.length,
      groupComments: rawGroupComments.length,
      friends: friends.length,
      followers: followers.length,
      following: following.length,
      messageThreads: threadSummaries.length,
      messages: totalMessagesCount,
      pagesLiked: pagesLiked.length,
      pagesFollowed: pagesFollowed.length,
      pagesOwned: yourPages.length,
      events: hostedEvents.length + invitedEvents.length + (rawResponses.events_joined?.length || 0),
      savedItems: savedItems.length,
      comments: comments.length,
      reactions: reactions.length,
      notifications: notifications.length,
    },
    years: yearsIndex,
    isAudioUriCount: 0,
  };
  writeJson('manifest.json', manifest);

  // Silence unused helper warning
  void isAudioUri;

  const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
  console.log(`\nDone in ${elapsed}s! Output written to ${OUT_DIR}`);
}

main();
