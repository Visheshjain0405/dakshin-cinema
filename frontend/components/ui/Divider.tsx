import { cn } from "@/lib/utils";

interface DividerProps {
  className?: string;
  orientation?: "horizontal" | "vertical";
  weight?: "subtle" | "strong" | "editorial";
}

export function Divider({
  className,
  orientation = "horizontal",
  weight = "subtle",
}: DividerProps) {
  if (orientation === "vertical") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-block w-px self-stretch bg-border",
          weight === "strong" && "bg-border-strong",
          className
        )}
      />
    );
  }

  return (
    <hr
      className={cn(
        "border-0 border-t",
        weight === "subtle" && "border-border",
        weight === "strong" && "border-border-strong",
        weight === "editorial" && "border-t-2 border-foreground",
        className
      )}
    />
  );
}
