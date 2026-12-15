import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

export function CoffeeEmblem(props: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" {...props}>
      {/* Steam curves shaped subtly like code brackets */}
      <path
        d="M11 10C9.5 8.5 9.5 6.5 11 5M18 9C16.5 7.5 16.5 5.5 18 4M25 10C26.5 8.5 26.5 6.5 25 5"
        stroke="#F5B73B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Diner Mug */}
      <rect x="7" y="13" width="18" height="16" rx="4" fill="#162033" stroke="#F8F4E6" strokeWidth="2.4" />
      <path
        d="M25 16H28.5C30.4 16 32 17.6 32 19.5C32 21.4 30.4 23 28.5 23H25"
        stroke="#F8F4E6"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Coffee Fill Accent */}
      <rect x="10.5" y="17" width="11" height="8.5" rx="2" fill="#F5B73B" />
      {/* Saucer */}
      <path d="M5 32H27" stroke="#2EC4B6" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function BugCritterIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="6" y="7" width="12" height="11" rx="5" fill="#F25F5C" />
      <circle cx="9.5" cy="11.5" r="1.4" fill="#0F172A" />
      <circle cx="14.5" cy="11.5" r="1.4" fill="#0F172A" />
      <path
        d="M9 7L7 4M15 7L17 4M6 12H3M21 12H18M6.5 16L4 18M17.5 16L20 18"
        stroke="#F8F4E6"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TipCoinIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" fill="#F5B73B" stroke="#0F172A" strokeWidth="2" />
      <circle cx="12" cy="12" r="5.5" stroke="#0F172A" strokeWidth="1.6" strokeDasharray="2 2" />
      <path d="M12 8.5V15.5M10 10.5H14" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7.1 7.1M16.9 16.9L18.7 18.7M18.7 5.3L16.9 7.1M7.1 16.9L5.3 18.7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SoundIcon({ muted, ...props }: IconProps & { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 9.5H8L13 5.5V18.5L8 14.5H4V9.5Z"
        fill="currentColor"
      />
      {muted ? (
        <path d="M16.5 9L21 15M21 9L16.5 15" stroke="#F25F5C" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path
          d="M16.5 8.5C18 10 18 14 16.5 15.5M19 6C21.5 9 21.5 15 19 18"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function DashBoltIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M13 2L4.5 13H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M7 4H17V10C17 12.8 14.8 15 12 15C9.2 15 7 12.8 7 10V4Z"
        fill="#F5B73B"
      />
      <path
        d="M7 6H4.5C4.5 9 5.5 11 7 11M17 6H19.5C19.5 9 18.5 11 17 11M12 15V19M8.5 19H15.5"
        stroke="#F8F4E6"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function EyeIcon({ visible, ...props }: IconProps & { visible: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M2.5 12C4.6 7.8 8 5.5 12 5.5C16 5.5 19.4 7.8 21.5 12C19.4 16.2 16 18.5 12 18.5C8 18.5 4.6 16.2 2.5 12Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      {!visible && (
        <path d="M4 4L20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

/* Custom Retro Diner Brew Illustrations */
export function BrewIllustration({
  brewId,
  ...props
}: IconProps & { brewId: 'double_espresso' | 'matcha_fizz' | 'caramel_latte' | 'nitro_cold_brew' }) {
  if (brewId === 'double_espresso') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" {...props}>
        <path d="M13 10C12 8.5 12 7 13 5.5M19 9C18 7.5 18 6 19 4.5" stroke="#F5B73B" strokeWidth="2" strokeLinecap="round" />
        <path d="M8 14H24V22C24 26 21 28.5 16 28.5C11 28.5 8 26 8 22V14Z" fill="#162033" stroke="#F8F4E6" strokeWidth="2.2" />
        <path d="M24 16.5H27C28.7 16.5 30 17.8 30 19.5C30 21.2 28.7 22.5 27 22.5H24" stroke="#F8F4E6" strokeWidth="2.2" />
        <rect x="11" y="17.5" width="10" height="7" rx="2" fill="#F5B73B" />
        <path d="M6 31H26" stroke="#F5B73B" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (brewId === 'matcha_fizz') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" {...props}>
        <path d="M21 5L18 13" stroke="#F5B73B" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M10 12H26L23.5 30H12.5L10 12Z" fill="#162033" stroke="#F8F4E6" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12.2 18H23.8L22.3 28H13.7L12.2 18Z" fill="#2EC4B6" />
        <circle cx="15.5" cy="21.5" r="1.4" fill="#F8F4E6" />
        <circle cx="20" cy="24.5" r="1.2" fill="#F8F4E6" />
        <circle cx="18" cy="15.5" r="1.3" fill="#2EC4B6" />
      </svg>
    );
  }
  if (brewId === 'caramel_latte') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" {...props}>
        <path d="M9 13C9 10.5 11.5 9 14 9.5C15.2 7.5 18.8 7.5 20 9.5C22.5 9 25 10.5 25 13" fill="#F8F4E6" />
        <rect x="8" y="13" width="18" height="16.5" rx="3.5" fill="#162033" stroke="#F8F4E6" strokeWidth="2.2" />
        <path d="M26 16.5H29C30.6 16.5 31.5 17.8 31.5 19.5C31.5 21.2 30.6 22.5 29 22.5H26" stroke="#F8F4E6" strokeWidth="2.2" />
        <rect x="11" y="16.5" width="12" height="4.5" rx="1.5" fill="#F25F5C" />
        <rect x="11" y="22.5" width="12" height="4" rx="1.5" fill="#F5B73B" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" {...props}>
      <rect x="10" y="9" width="16" height="22" rx="3" fill="#162033" stroke="#F8F4E6" strokeWidth="2.2" />
      <rect x="12.5" y="12.5" width="11" height="4.5" rx="1.5" fill="#F8F4E6" />
      <rect x="12.5" y="18.5" width="11" height="9.5" rx="1.5" fill="#2EC4B6" opacity="0.85" />
      <rect x="14.5" y="20.5" width="3.5" height="3.5" rx="0.8" fill="#0F172A" />
      <rect x="19" y="23" width="3" height="3" rx="0.8" fill="#0F172A" />
      <path d="M13 6H23" stroke="#F5B73B" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/* Custom Diner Upgrade Gear Icons */
export function DinerGearIcon({
  gearId,
  ...props
}: IconProps & { gearId: 'espresso_machine' | 'counter_shield' | 'neon_sign' | 'turbo_grinder' }) {
  if (gearId === 'espresso_machine') {
    return (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
        <rect x="4" y="4" width="20" height="7" rx="2" fill="#F5B73B" />
        <path d="M6 11V22H22V11" stroke="#F8F4E6" strokeWidth="2" />
        <rect x="10" y="15" width="8" height="6" rx="1.5" fill="#2EC4B6" />
        <path d="M4 23.5H24" stroke="#F8F4E6" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (gearId === 'counter_shield') {
    return (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
        <path
          d="M14 3.5L23 7V13.5C23 19 19.2 22.8 14 24.5C8.8 22.8 5 19 5 13.5V7L14 3.5Z"
          fill="#162033"
          stroke="#2EC4B6"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M14 9V18M9.5 13.5H18.5" stroke="#F8F4E6" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (gearId === 'neon_sign') {
    return (
      <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
        <rect x="3.5" y="7" width="21" height="14" rx="3" fill="#162033" stroke="#F5B73B" strokeWidth="2.2" />
        <path d="M8 14H20M11 11V17M17 11V17" stroke="#F25F5C" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
      <path d="M8 5H20L17.5 13H10.5L8 5Z" fill="#F5B73B" />
      <rect x="7" y="13" width="14" height="10" rx="2.5" fill="#162033" stroke="#F8F4E6" strokeWidth="2.2" />
      <circle cx="14" cy="18" r="2.3" fill="#2EC4B6" />
    </svg>
  );
}

/* Expressive Diner Customer Portrait Badge */
export function CustomerAvatar({ day, ...props }: IconProps & { day: number }) {
  const accent = day === 5 ? '#F25F5C' : day % 2 === 0 ? '#2EC4B6' : '#F5B73B';
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" {...props}>
      <rect width="40" height="40" rx="10" fill="#0F172A" stroke={accent} strokeWidth="2" />
      {/* Shoulders */}
      <path d="M10 35C10 29.5 14.5 26 20 26C25.5 26 30 29.5 30 35" fill={accent} />
      {/* Head */}
      <circle cx="20" cy="17.5" r="7.5" fill="#F8F4E6" />
      {/* Eyes */}
      <circle cx="17.5" cy="17" r="1.4" fill="#0F172A" />
      <circle cx="22.5" cy="17" r="1.4" fill="#0F172A" />
      {/* Smile or panicked mouth on Day 5 */}
      {day === 5 ? (
        <circle cx="20" cy="21" r="2" fill="#F25F5C" />
      ) : (
        <path d="M17.5 20.5C18.5 22 21.5 22 22.5 20.5" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}
