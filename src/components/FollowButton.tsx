import { UserPlus, UserCheck } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ui/Toast';
import { formatCount } from '../utils/format';

interface FollowButtonProps {
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  fullWidth?: boolean;
}

export default function FollowButton({
  size = 'md',
  showCount = false,
  fullWidth = false,
}: FollowButtonProps) {
  const { isFollowing, followerCount, followLoading, toggleFollow } = useAuth();
  const { showToast } = useToast();

  const handleClick = async () => {
    const res = await toggleFollow();
    if (!res.ok) {
      showToast(res.error || 'Could not update follow status.');
      return;
    }
    showToast(res.isFollowing ? 'Following!' : 'Unfollowed.');
  };

  const baseLabel = isFollowing ? 'Following' : 'Follow';
  const label = showCount && followerCount > 0 ? `${baseLabel} · ${formatCount(followerCount)}` : baseLabel;

  return (
    <Button
      variant={isFollowing ? 'secondary' : 'primary'}
      size={size}
      width={fullWidth ? '100%' : undefined}
      icon={isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
      label={label}
      isLoading={followLoading}
      onClick={handleClick}
    />
  );
}
