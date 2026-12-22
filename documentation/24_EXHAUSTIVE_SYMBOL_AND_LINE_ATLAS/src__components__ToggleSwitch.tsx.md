# Line-by-Line Atlas: `src/components/ToggleSwitch.tsx`

- **File**: [`src/components/ToggleSwitch.tsx`](../../src/components/ToggleSwitch.tsx)
- **Total Lines**: `58`
- **Imports**: `0` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
*(none)*

## Types, Interfaces & Enums
### interface `ToggleSwitchProps` (`L1–L10`)
- **Body (8 lines)**: `checked: boolean;`, `onChange: (checked: boolean) => void;`, `label?: string;`, `description?: string;`, `tone?: "fire" \| "ink" \| "sage";`, `size?: "sm" \| "md";`, `disabled?: boolean;`, `id?: string;`

## Function, Class & Component Breakdown
### export function `ToggleSwitch` (`L12–L21`, 10 lines)
```ts
export function ToggleSwitch(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | interface ToggleSwitchProps {
   2 |   checked: boolean;
   3 |   onChange: (checked: boolean) => void;
   4 |   label?: string;
   5 |   description?: string;
   6 |   tone?: "fire" | "ink" | "sage";
   7 |   size?: "sm" | "md";
   8 |   disabled?: boolean;
   9 |   id?: string;
  10 | }
  11 | 
  12 | export function ToggleSwitch({
  13 |   checked,
  14 |   onChange,
  15 |   label,
  16 |   description,
  17 |   tone = "fire",
  18 |   size = "md",
  19 |   disabled = false,
  20 |   id,
  21 | }: ToggleSwitchProps) {
  22 |   return (
  23 |     <label
  24 |       htmlFor={id}
  25 |       className={`inline-flex items-center gap-2.5 select-none ${
  26 |         disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
  27 |       }`}
  28 |     >
  29 |       <button
  30 |         id={id}
  31 |         type="button"
  32 |         role="switch"
  33 |         aria-checked={checked}
  34 |         disabled={disabled}
  35 |         onClick={() => {
  36 |           if (!disabled) onChange(!checked);
  37 |         }}
  38 |         data-checked={checked}
  39 |         data-tone={tone}
  40 |         data-size={size}
  41 |         className="toggle-track"
  42 |       >
  43 |         <span className="toggle-thumb" />
  44 |       </button>
  45 |       {(label || description) && (
  46 |         <span className="flex flex-col leading-tight">
  47 |           {label && (
  48 |             <span className="text-[12px] font-medium text-[var(--ink)]">{label}</span>
  49 |           )}
  50 |           {description && (
  51 |             <span className="text-[11px] text-[var(--ink-muted)] mt-0.5">{description}</span>
  52 |           )}
  53 |         </span>
  54 |       )}
  55 |     </label>
  56 |   );
  57 | }
  58 | 
```
