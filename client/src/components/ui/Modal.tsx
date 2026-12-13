import { useEffect, type ReactNode } from 'react';
import { MOTION_VARIANTS } from '../../utils/motion';
import { CloseIcon } from './Icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  isOpen,
  onClose,
  title,
  maxWidthClass = 'max-w-2xl',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 bg-black/75 backdrop-blur-sm ${MOTION_VARIANTS.modalBackdrop}`}
      />
      <div
        className={`relative z-10 max-h-[90vh] w-full overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#121218] shadow-2xl shadow-black/60 ${MOTION_VARIANTS.modalPanel} ${maxWidthClass}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="absolute right-3.5 top-3.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-zinc-900/95 text-zinc-200 shadow-lg backdrop-blur-md transition hover:border-white/35 hover:bg-zinc-800 hover:text-white"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  );
}
