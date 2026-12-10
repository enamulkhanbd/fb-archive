import { Avatar as AstryxAvatar } from '@astryxdesign/core/Avatar';
import type { StyleXStyles } from '@stylexjs/stylex';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  src?: string;
  name: string;
  size?: AvatarSize;
  xstyle?: StyleXStyles;
}

const PIXEL_SIZE: Record<AvatarSize, 28 | 36 | 40 | 60 | 144> = {
  xs: 28,
  sm: 36,
  md: 40,
  lg: 60,
  xl: 144,
};

export default function Avatar({ src, name, size = 'md', xstyle }: AvatarProps) {
  return (
    <AstryxAvatar
      src={src || undefined}
      name={name}
      alt={name}
      size={PIXEL_SIZE[size]}
      shape="circle"
      xstyle={xstyle}
    />
  );
}
