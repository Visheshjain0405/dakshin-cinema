import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  label: string;
  variant?: "ghost" | "outline";
  size?: "sm" | "md";
}

export function IconButton({
  children,
  label,
  className,
  variant = "ghost",
  size = "md",
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center rounded-xs text-foreground transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "ghost" && "hover:bg-muted",
        variant === "outline" &&
          "border border-border hover:border-foreground hover:bg-muted/60",
        size === "sm" && "h-9 w-9",
        size === "md" && "h-11 w-11",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
