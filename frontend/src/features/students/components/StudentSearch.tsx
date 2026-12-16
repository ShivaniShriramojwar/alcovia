import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";

interface StudentSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function StudentSearch({ value, onChange }: StudentSearchProps) {
  return (
    <div className="relative w-full">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by name, email, phone or ID..."
        className="pl-9 pr-9"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
