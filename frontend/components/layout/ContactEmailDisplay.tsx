import { getContactEmail } from "@/config/site";

interface ContactEmailDisplayProps {
  subject?: string;
}

export function ContactEmailDisplay({ subject }: ContactEmailDisplayProps) {
  const { address, isConfigured } = getContactEmail();

  if (isConfigured) {
    const href = subject
      ? `mailto:${address}?subject=${encodeURIComponent(subject)}`
      : `mailto:${address}`;

    return (
      <a
        href={href}
        className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
      >
        {address}
      </a>
    );
  }

  return (
    <span className="inline-flex items-center border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
      {address} (configure NEXT_PUBLIC_CONTACT_EMAIL before production)
    </span>
  );
}
