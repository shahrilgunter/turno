import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "danger";

const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:opacity-90",
  secondary: "bg-bg text-text border border-border hover:bg-surface",
  danger: "bg-danger text-on-accent hover:opacity-90",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      {...props}
      className={`inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-semibold transition duration-fast ease-standard disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
    />
  );
}

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-text">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "h-10 rounded-md border border-border-input bg-bg px-3 text-base text-text placeholder:text-text-muted";

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

const badgeTone: Record<string, string> = {
  unassigned: "bg-surface text-text-muted border border-border",
  assigned: "bg-surface text-text border border-border",
  in_progress: "bg-surface text-text border border-border",
  completed: "bg-success text-on-accent",
  cancelled: "bg-surface text-text-muted border border-border",
  no_show: "bg-danger text-on-accent",
};

const badgeLabel: Record<string, string> = {
  unassigned: "Unassigned",
  assigned: "Assigned",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-medium ${badgeTone[status] ?? ""}`}>
      {badgeLabel[status] ?? status}
    </span>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md border border-danger px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-6 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-text-muted">{body}</p>
    </div>
  );
}
