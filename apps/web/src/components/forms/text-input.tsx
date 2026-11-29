import type { InputHTMLAttributes } from "react";

interface TextInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export function TextInput({
  error,
  id,
  className = "",
  ...props
}: TextInputProps) {
  return (
    <input
      {...props}
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={error && id ? `${id}-error` : undefined}
      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
        error
          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
          : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
      } ${className}`}
    />
  );
}
