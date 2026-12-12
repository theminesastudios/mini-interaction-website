import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function Button({ className = "", variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const styles = {
    primary: "bg-black text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200",
    secondary: "border bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "hover:bg-neutral-100 dark:hover:bg-neutral-900",
  }[variant];
  return <button className={`inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} {...props} />;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`h-9 w-full rounded-md border bg-transparent px-3 text-sm placeholder:text-neutral-500 dark:text-neutral-400 focus:border-neutral-500 ${props.className ?? ""}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`min-h-24 w-full rounded-md border bg-transparent px-3 py-2 text-sm placeholder:text-neutral-500 dark:text-neutral-400 focus:border-neutral-500 ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`h-9 w-full rounded-md border bg-white px-3 text-sm dark:bg-black ${props.className ?? ""}`} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-md border bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:bg-black dark:shadow-none ${className}`}>{children}</div>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="grid gap-1.5 text-sm font-medium">
    <span>{label}</span>
    {children}
    {hint ? <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">{hint}</span> : null}
  </label>;
}

export function StatusDot({ status }: { status?: string }) {
  const color = status === "live" ? "bg-emerald-500" : status === "error" ? "bg-red-500" : status === "waiting" || status === "provisioning" ? "bg-amber-500" : "bg-neutral-400";
  return <span className={`inline-block size-2 rounded-full ${color}`} />;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="grid place-items-center rounded-md border border-dashed p-12 text-center">
    <div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children ? <div className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">{children}</div> : null}
    </div>
  </div>;
}
