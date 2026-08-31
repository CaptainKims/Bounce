import type { BodyAssignment } from "../../shared/types/physics-config-view";

interface RoleSelectProps {
  value: BodyAssignment;
  disabled?: boolean;
  onChange: (value: BodyAssignment) => void;
}

const OPTIONS: { value: BodyAssignment; label: string }[] = [
  { value: "none", label: "None" },
  { value: "dynamic", label: "Dynamic" },
  { value: "static", label: "Static" },
  { value: "kinematic", label: "Animated" },
];

export function RoleSelect({ value, disabled = false, onChange }: RoleSelectProps) {
  return (
    <select
      className="role-select"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as BodyAssignment)}
    >
      {OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
