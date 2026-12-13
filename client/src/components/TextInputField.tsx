interface TextInputFieldProps {
  id: string;
  name?: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'number' | 'date' | 'datetime-local';
  autoComplete?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  step?: string;
  disabled?: boolean;
  helperText?: string;
}

export function TextInputField({
  id,
  name,
  label,
  type,
  autoComplete,
  value,
  onChange,
  placeholder,
  min,
  step,
  disabled = false,
  helperText,
}: TextInputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold tracking-wide text-zinc-300">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        min={min}
        step={step}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 transition duration-200 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-400/25 disabled:cursor-not-allowed disabled:opacity-55"
      />
      {helperText ? <p className="mt-1 text-[11px] text-zinc-400">{helperText}</p> : null}
    </div>
  );
}
