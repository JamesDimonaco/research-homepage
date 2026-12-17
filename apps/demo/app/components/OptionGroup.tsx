import type { ReactNode } from "react";

interface Option<T extends string> {
  value: T;
  label: ReactNode;
}

interface OptionGroupProps<T extends string> {
  legend: string;
  /** Radio group name. Must be unique on the page. */
  name: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of pill-shaped radio buttons. Native radios, so arrow keys work. */
export function OptionGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: OptionGroupProps<T>) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 cursor-pointer opacity-0"
            />
            <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-control bg-background px-3 text-sm peer-checked:border-foreground peer-checked:ring-1 peer-checked:ring-foreground peer-checked:ring-inset peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
