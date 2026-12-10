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
  const { manifest } = useAuth();
  const { data: onThisDay, loading: postsLoading } = useArchiveData<Record<string, ArchivePost[]>>(
    'posts/on-this-day.json'
  );
  const { data: friendsData, loading: friendsLoading } =
    useArchiveData<FriendsData>('friends/index.json');
  const { data: stories, loading: storiesLoading } =
    useArchiveData<ArchiveStory[]>('media/stories.json');
  const { data: videos, loading: videosLoading } =
    useArchiveData<ArchiveVideo[]>('media/videos.json');
  const { data: eventsData, loading: eventsLoading } =
    useArchiveData<EventsData>('events/index.json');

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
