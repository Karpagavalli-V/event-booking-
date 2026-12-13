import { MOTION_VARIANTS } from '../../utils/motion';
import { AlertCircleIcon, CheckCircleIcon, CloseIcon } from './Icons';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) {
    return null;
  }

  const isSuccess = toast.kind === 'success';

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 max-w-sm">
      <div
        role={isSuccess ? 'status' : 'alert'}
        className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-2xl shadow-black/50 backdrop-blur-xl ${MOTION_VARIANTS.toastPop} ${
          isSuccess
            ? 'border-emerald-500/35 bg-[#0f1d18]/95 text-emerald-200'
            : 'border-red-500/35 bg-[#1f1014]/95 text-red-200'
        }`}
      >
        {isSuccess ? (
          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
        )}
        <p className="flex-1 text-xs font-medium leading-relaxed sm:text-sm">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
