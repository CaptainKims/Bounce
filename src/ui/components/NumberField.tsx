import { useEffect, useState } from "react";
import {
  formatNumberForInput,
  parseDecimalInput,
} from "../utils/number-input";

interface NumberFieldProps {
  label: string;
  value: number;
  /** Applied when the field is left empty on blur. */
  defaultValue: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function NumberField({
  label,
  value,
  defaultValue,
  disabled = false,
  onChange,
}: NumberFieldProps) {
  const [text, setText] = useState(() => formatNumberForInput(value));

  useEffect(() => {
    setText(formatNumberForInput(value));
  }, [value]);

  function commit(): void {
    const parsed = parseDecimalInput(text);
    const next = parsed ?? defaultValue;
    onChange(next);
    setText(formatNumberForInput(next));
  }

  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <input
        className="field-input"
        type="text"
        inputMode="decimal"
        value={text}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
      />
    </label>
  );
}
