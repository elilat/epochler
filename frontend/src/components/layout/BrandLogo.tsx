import darkIcon from '@/assets/epochler-logo-icon-dark-mode.png';
import lightIcon from '@/assets/epochler-logo-icon-light-mode.png';
import darkText from '@/assets/epochler-logo-text-dark-mode.png';
import lightText from '@/assets/epochler-logo-text-light-mode.png';
import darkFull from '@/assets/epochler-logo-dark-mode.png';
import lightFull from '@/assets/epochler-logo-light-mode.png';

interface BrandLogoProps {
  className?: string;
  variant?: 'compact' | 'full';
}

export function BrandLogo({ className, variant = 'compact' }: BrandLogoProps) {
  if (variant === 'full') {
    return (
      <div className={className}>
        <img src={lightFull} alt="Epochler" className="block h-auto w-full object-contain dark:hidden" />
        <img src={darkFull} alt="Epochler" className="hidden h-auto w-full object-contain dark:block" />
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className ?? ''}`}>
      <img src={lightIcon} alt="Epochler" className="block h-7 w-7 shrink-0 object-contain dark:hidden" />
      <img src={darkIcon} alt="Epochler" className="hidden h-7 w-7 shrink-0 object-contain dark:block" />
      <img src={lightText} alt="Epochler" className="block h-[18px] w-auto shrink-0 object-contain dark:hidden" />
      <img src={darkText} alt="Epochler" className="hidden h-[18px] w-auto shrink-0 object-contain dark:block" />
    </div>
  );
}
