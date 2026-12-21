export interface ArchiveManifest {
  generatedAt: string;
  profile: {
    name: string;
    avatar: string;
    coverPhoto: string;
    bio: string;
    currentCity: string;
    hometown: string;
    registrationTimestamp: number;
  };
  counts: {
    posts: number;
    albums: number;
    photos: number;
    videos: number;
    stories: number;
    groups: number;
    groupPosts: number;
    groupComments: number;
    friends: number;
    followers: number;
    following: number;
    messageThreads: number;
    messages: number;
    pagesLiked: number;
    pagesFollowed: number;
    pagesOwned: number;
    events: number;
    savedItems: number;
    comments: number;
    reactions: number;
    notifications: number;
  };
  years: Array<{
    year: string;
    count: number;
    months: number[];
  }>;
}

export interface PublicSections {
  posts: boolean;
  photos: boolean;
  videos: boolean;
  stories: boolean;
  groups: boolean;
  pages: boolean;
  events: boolean;
  memories: boolean;
}

export interface PublicConfig {
  sections: PublicSections;
  followerCount: number;
  isFollowing: boolean;
}

export interface VisibilityConfig {
  sections: PublicSections;
  hiddenPostIds: string[];
  hiddenMediaUris: string[];
}

export interface ArchiveProfile {
  name: string;
  firstName: string;
  lastName: string;
  otherNames: string[];
  username: string;
  bio: string;
  aboutMe: string;
  favoriteQuotes: string;
  birthday: { year?: number; month?: number; day?: number } | null;
  gender: string;
  currentCity: string;
  hometown: string;
  placesLived: Array<{ place: string; startTimestamp: number }>;
  relationship: { status: string; partner: string; timestamp: number } | null;
  work: Array<{
    employer: string;
    title: string;
    location: string;
    description: string;
    startTimestamp: number;
    endTimestamp: number;
  }>;
  education: Array<{
    name: string;
    schoolType: string;
    concentrations: string[];
    startTimestamp: number;
    endTimestamp: number;
    graduated: boolean;
  }>;
  languages: string[];
  websites: string[];
  registrationTimestamp: number;
  avatar: string;
  coverPhoto: string;
  books: Array<{ name: string; timestamp: number }>;
  moviesAndTv: Array<{ name: string; timestamp: number }>;
  profileUpdates: Array<{ title: string; timestamp: number; attachments: string[] }>;
}

export interface MediaItem {
  uri: string;
  type: 'photo' | 'video';
  title?: string;
  description?: string;
  timestamp?: number;
}

export interface ArchivePost {
  id: string;
  timestamp: number;
  updatedAt?: number;
  title: string;
  text: string;
  media: MediaItem[];
  places: Array<{ name: string; address: string; url: string }>;
  events: Array<{ name: string; startTimestamp: number; endTimestamp: number }>;
  links: Array<{ url: string; name: string }>;
  isMemory: boolean;
  source: 'timeline' | 'other_timeline' | 'user';
}

export interface AlbumPhoto {
  id: string;
  uri: string;
  timestamp: number;
  title: string;
  description: string;
  exists: boolean;
}

export interface ArchiveAlbum {
  id: string;
  name: string;
  description: string;
  coverPhoto: string;
  lastModified: number;
  photoCount: number;
  photos: AlbumPhoto[];
}

export interface ArchivePhoto {
  uri: string;
  timestamp: number;
  description: string;
  album: string;
}

export interface ArchiveVideo {
  id: string;
  uri: string;
  timestamp: number;
  title: string;
  description: string;
}

export interface ArchiveStory {
  id: string;
  uri: string;
  type: 'photo' | 'video';
  timestamp: number;
  title: string;
}

export interface GroupSummary {
  name: string;
  slug: string;
  isAdmin: boolean;
  joinedAt: number;
  postCount: number;
  commentCount: number;
  lastActivity: number;
}

export interface GroupPost {
  id: string;
  timestamp: number;
  groupName: string;
  groupSlug: string;
  title: string;
  text: string;
  media: MediaItem[];
  links: Array<{ url: string; name: string }>;
}

export interface GroupComment {
  id: string;
  timestamp: number;
  groupName: string;
  author: string;
  text: string;
  title: string;
}

export interface GroupDetail {
  name: string;
  slug: string;
  isAdmin: boolean;
  joinedAt: number;
  posts: GroupPost[];
  comments: GroupComment[];
}

export interface PersonItem {
  name: string;
  timestamp: number;
}

export interface FriendsData {
  friends: PersonItem[];
  followers: PersonItem[];
  following: PersonItem[];
  removedFriends: PersonItem[];
  receivedRequests: PersonItem[];
  sentRequests: PersonItem[];
  rejectedRequests: PersonItem[];
}

export interface ThreadSummary {
  id: string;
  folder: 'inbox' | 'e2ee' | 'requests' | 'filtered' | 'legacy';
  title: string;
  participants: string[];
  messageCount: number;
  lastTimestampMs: number;
  lastSender: string;
  lastPreview: string;
}

export interface ChatMessage {
  sender: string;
  timestampMs: number;
  content: string;
  photos: string[];
  videos: string[];
  audio: string[];
  gifs: string[];
  sticker: string;
  share: { link: string; text: string } | null;
  reactions: Array<{ reaction: string; actor: string }>;
}

export interface MessageThread {
  id: string;
  folder: string;
  title: string;
  participants: string[];
  messageCount: number;
  messages: ChatMessage[];
}

export interface PagesData {
  liked: Array<{ name: string; timestamp: number; url?: string }>;
  followed: Array<{ name: string; timestamp: number; url?: string }>;
  owned: Array<{ name: string; timestamp: number; url?: string }>;
}

export interface EventItem {
  name: string;
  startTimestamp: number;
  endTimestamp: number;
  place?: string;
  description?: string;
}

export interface EventsData {
  hosted: EventItem[];
  joined: EventItem[];
  interested: EventItem[];
  declined: EventItem[];
  invited: EventItem[];
}

export interface SavedData {
  items: Array<{ id: string; timestamp: number; title: string; name: string; url: string }>;
  collections: Array<{ id: string; timestamp: number; name: string }>;
}

export interface ActivityComment {
  id: string;
  timestamp: number;
  title: string;
  text: string;
  author: string;
}

export interface ActivityReaction {
  timestamp: number;
  reaction: string;
  title: string;
}

export interface OwnPostComment {
  id: string;
  timestamp: number;
  title: string;
  text: string;
}

export interface TopInteractedPerson {
  name: string;
  total: number;
  reactions: number;
  comments: number;
  topReaction: string;
}

export interface ActivityYearStat {
  year: number;
  comments: number;
  reactions: number;
}

export interface ActivityInsights {
  totalComments: number;
  totalReactions: number;
  ownPostCommentsCount: number;
  reactionBreakdown: Record<string, number>;
  topPeople: TopInteractedPerson[];
  byYear: ActivityYearStat[];
}

export interface ArchiveNotification {
  id: string;
  timestamp: number;
  text: string;
  unread: boolean;
  href: string;
}

export interface SearchHistoryItem {
  id: string;
  timestamp: number;
  query: string;
}

export interface SearchIndex {
  posts: Array<{ id: string; y: number; t: number; s: string }>;
  groupPosts: Array<{ id: string; g: string; gs: string; t: number; s: string }>;
  groups: Array<{ n: string; sl: string; pc: number; cc: number }>;
  friends: Array<{ n: string; t: number }>;
  pages: Array<{ n: string; t: number }>;
  threads: Array<{ id: string; n: string; p: string; t: number }>;
}
