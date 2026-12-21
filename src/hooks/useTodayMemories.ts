import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useArchiveData } from './useArchiveData';
import type {
  ArchivePost,
  ArchiveStory,
  ArchiveVideo,
  EventsData,
  FriendsData,
} from '../types/archive';
import {
  computeDayMemories,
  loadMemoriesPreferences,
  type MemoriesPreferences,
} from '../utils/memories';

export const MEMORIES_PREFS_EVENT = 'fb-archive:memories-prefs-changed';

export function emitMemoriesPrefsChanged(): void {
  window.dispatchEvent(new Event(MEMORIES_PREFS_EVENT));
}

export function useTodayMemories() {
  const { manifest, isAdmin, publicSections } = useAuth();
  const canViewMemories = isAdmin || publicSections.memories;
  const { data: onThisDay, loading: postsLoading } = useArchiveData<Record<string, ArchivePost[]>>(
    canViewMemories ? 'posts/on-this-day.json' : null
  );
  const { data: friendsData, loading: friendsLoading } = useArchiveData<FriendsData>(
    isAdmin ? 'friends/index.json' : null
  );
  const { data: stories, loading: storiesLoading } = useArchiveData<ArchiveStory[]>(
    isAdmin || publicSections.stories ? 'media/stories.json' : null
  );
  const { data: videos, loading: videosLoading } = useArchiveData<ArchiveVideo[]>(
    isAdmin || publicSections.videos ? 'media/videos.json' : null
  );
  const { data: eventsData, loading: eventsLoading } = useArchiveData<EventsData>(
    isAdmin || publicSections.events ? 'events/index.json' : null
  );

  const [prefs, setPrefs] = useState<MemoriesPreferences>(() => loadMemoriesPreferences());

  useEffect(() => {
    const onChange = () => setPrefs(loadMemoriesPreferences());
    window.addEventListener(MEMORIES_PREFS_EVENT, onChange);
    return () => window.removeEventListener(MEMORIES_PREFS_EVENT, onChange);
  }, []);

  const now = new Date();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const year = now.getFullYear();

  const result = useMemo(
    () =>
      computeDayMemories(
        month,
        day,
        {
          onThisDay,
          friendsData,
          stories,
          videos,
          eventsData,
          registrationTimestamp: manifest?.profile.registrationTimestamp,
        },
        prefs,
        year
      ),
    [
      month,
      day,
      year,
      onThisDay,
      friendsData,
      stories,
      videos,
      eventsData,
      manifest?.profile.registrationTimestamp,
      prefs,
    ]
  );

  const loading =
    postsLoading && friendsLoading && storiesLoading && videosLoading && eventsLoading;

  return { result, loading, month, day };
}
