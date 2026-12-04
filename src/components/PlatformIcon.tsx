interface PlatformIconProps {
  platform: 'windows' | 'android';
  size?: number;
  className?: string;
}

/**
 * Clean geometric Windows (4-pane) and Android (robot head) vector marks.
 */
export function PlatformIcon({ platform, size = 18, className = '' }: PlatformIconProps) {
  if (platform === 'windows') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={className}
        style={{ flexShrink: 0, display: 'inline-block' }}
      >
        <path d="M3 4.55 10.95 3.45V11.2H3V4.55ZM12.15 3.28 21 2V11.2H12.15V3.28ZM3 12.4H10.95V20.15L3 19.05V12.4ZM12.15 12.4H21V21.6L12.15 20.32V12.4Z" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0, display: 'inline-block' }}
    >
      <path d="M16.61 9.03 18.2 6.28a.6.6 0 1 0-1.04-.6l-1.64 2.84a9.42 9.42 0 0 0-7.04 0L6.84 5.68a.6.6 0 1 0-1.04.6l1.59 2.75C4.78 10.46 3.12 13.06 3 16.1h18c-.12-3.04-1.78-5.64-4.39-7.07ZM8.5 13.6a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Zm7 0a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
    </svg>
  );
}
