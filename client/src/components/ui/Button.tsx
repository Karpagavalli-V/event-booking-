import {
  useRef,
  type ButtonHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useFinePointer, usePrefersReducedMotion } from '../../utils/motion';
import { playUiSound } from '../../utils/sound';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  magnetic?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-rose-500 text-white shadow-sm shadow-rose-950/40 hover:bg-rose-400 active:bg-rose-600 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none',
  secondary:
    'border border-white/15 bg-zinc-900 text-zinc-100 hover:border-white/25 hover:bg-zinc-800 disabled:opacity-50',
  outline:
    'border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 disabled:opacity-50',
  ghost:
    'text-zinc-300 hover:bg-white/5 hover:text-white disabled:opacity-50',
  danger:
    'bg-red-600 text-white hover:bg-red-500 active:bg-red-700 disabled:bg-zinc-800 disabled:text-zinc-500',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2 text-sm rounded-xl',
  lg: 'px-5 py-2.5 text-sm rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  magnetic = false,
  className = '',
  children,
  onClick,
  onPointerMove,
  onPointerLeave,
  disabled,
  ...rest
}: ButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const enableMagnetic = magnetic && !disabled && !reducedMotion && finePointer;

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    onPointerMove?.(event);
    if (!enableMagnetic || event.pointerType === 'touch') {
      return;
    }
    const el = buttonRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const dx = ((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 4;
    const dy = ((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 3;
    el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLButtonElement>) {
    onPointerLeave?.(event);
    if (buttonRef.current) {
      buttonRef.current.style.transform = '';
    }
  }

  function handleClick(event: ReactMouseEvent<HTMLButtonElement>) {
    if (!disabled) {
      playUiSound('tap');
    }
    onClick?.(event);
  }

  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={disabled}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition duration-150 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
