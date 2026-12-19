interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  tone?: "fire" | "ink" | "sage";
  size?: "sm" | "md";
  disabled?: boolean;
  id?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  tone = "fire",
  size = "md",
  disabled = false,
  id,
}: ToggleSwitchProps) {
  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => {
          if (!disabled) onChange(!checked);
        }}
        data-checked={checked}
        data-tone={tone}
        data-size={size}
        className="toggle-track"
      >
        <span className="toggle-thumb" />
      </button>
      {(label || description) && (
        <span className="flex flex-col leading-tight">
          {label && (
            <span className="text-[12px] font-medium text-[var(--ink)]">{label}</span>
          )}
          {description && (
            <span className="text-[11px] text-[var(--ink-muted)] mt-0.5">{description}</span>
          )}
        </span>
      )}
    </label>
  );
}
