import { smoothScrollToSection } from '../hooks/useMotion';
import { GameIcon, type GameIconName } from './GameIcon';

interface MobileBottomNavProps {
  activeSection: string;
}

const MOBILE_NAV_ITEMS: ReadonlyArray<{
  id: string;
  label: string;
  icon: GameIconName;
}> = [
  { id: 'top', label: 'Đầu trang', icon: 'home' },
  { id: 'download', label: 'Tải về', icon: 'update' },
  { id: 'guide', label: 'Hướng dẫn', icon: 'unlock' },
  { id: 'changelog', label: 'Cập nhật', icon: 'notice' },
  { id: 'faq', label: 'Hỏi đáp', icon: 'info' },
];

/**
 * Dedicated Android / Mobile bottom command dock modeled on Chaos Zero Nightmare's
 * authentic in-game option tab bar (high-contrast white-active flip + vermilion top stripe).
 */
export function MobileBottomNav({ activeSection }: MobileBottomNavProps) {
  return (
    <nav
      className="czn-mobile-dock"
      aria-label="Điều hướng nhanh trên điện thoại"
      data-testid="czn-mobile-dock"
    >
      <div className="czn-mobile-dock-inner">
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`czn-mobile-tab ${isActive ? 'czn-mobile-tab--active' : ''}`}
              aria-current={isActive ? 'location' : undefined}
              onClick={() => smoothScrollToSection(item.id)}
            >
              <GameIcon name={item.icon} size={18} />
              <span className="czn-mobile-tab-label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
