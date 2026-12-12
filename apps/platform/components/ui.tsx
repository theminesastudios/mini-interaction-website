import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Button as NeoButton } from "./neo/ui/button";
import { Input as NeoInput } from "./neo/ui/input";
import { Textarea as NeoTextarea } from "./neo/ui/textarea";
import { NativeSelect } from "./neo/ui/native-select";
import { Card as NeoCard } from "./neo/ui/card";
import { cn } from "./neo/lib/utils";

type LegacyButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export function Button({ className, variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: LegacyButtonVariant }) {
  const neoVariant = variant === "primary" ? "default" : variant === "secondary" ? "outline" : variant === "danger" ? "destructive" : "ghost";
  return <NeoButton variant={neoVariant} className={className} {...props} />;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <NeoInput className={className} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <NeoTextarea className={className} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <NativeSelect className={className} {...props} />;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <NeoCard className={className}>{children}</NeoCard>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="grid gap-1.5 text-13 font-medium text-text-primary">
      <span>{label}</span>
      {children}
      {hint ? <span className="text-sm font-normal text-text-secondary">{hint}</span> : null}
    </label>
  );
}

export function StatusDot({ status }: { status?: string }) {
  const color = status === "live" ? "bg-text-green" : status === "error" ? "bg-text-red" : status === "waiting" || status === "provisioning" ? "bg-text-orange" : "bg-text-disabled";
  return <span className={cn("inline-block size-2 rounded-full", color)} />;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-border-primary bg-bg-elevated p-12 text-center shadow-l1">
      <div>
        <h2 className="text-lg font-semibold text-text-primary-strong">{title}</h2>
        {children ? <div className="mt-2 text-13 text-text-secondary">{children}</div> : null}
      </div>
    </div>
  );
}
