import type { CSSProperties } from 'react';

export type GameIconName =
  | 'back'
  | 'chat'
  | 'check'
  | 'check_glow'
  | 'copy'
  | 'folder'
  | 'gift'
  | 'home'
  | 'info'
  | 'language'
  | 'link'
  | 'lock'
  | 'notice'
  | 'play'
  | 'reset'
  | 'setting'
  | 'shield'
  | 'unlock'
  | 'update'
  | 'warning'
  | 'wifi';

interface GameIconProps {
  name: GameIconName;
  size?: number;
  className?: string;
}

export function GameIcon({ name, size = 18, className = '' }: GameIconProps) {
  const url = `url('./assets/ui/icons/icon_${name}.png')`;
  const style: CSSProperties = {
    width: size,
    height: size,
    WebkitMaskImage: url,
    maskImage: url,
  };
  return <span aria-hidden="true" className={`czn-game-icon ${className}`} style={style} />;
}
