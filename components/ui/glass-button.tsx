import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import "./glass-button.css";

const glassButtonVariants = cva(
  "glass-button relative isolate rounded-full",
  {
    variants: {
      size: {
        default: "glass-size-default",
        sm: "glass-size-sm",
        lg: "glass-size-lg",
        icon: "glass-size-icon",
      },
      tone: {
        glass: "glass-tone-clear",
        accent: "glass-tone-accent",
      },
    },
    defaultVariants: { size: "default", tone: "glass" },
  },
);

interface GlassStyleProps extends VariantProps<typeof glassButtonVariants> {
  contentClassName?: string;
}

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, GlassStyleProps {}

export interface GlassLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement>, GlassStyleProps {}

// Keep the native control as the layout and focus target, including in flex rows.
function GlassLayers({ children, contentClassName }: React.PropsWithChildren<GlassStyleProps>) {
  return (
    <>
      <span aria-hidden="true" className="glass-button-shadow" />
      <span aria-hidden="true" className="glass-button-wrap" />
      <span className={cn("glass-button-text select-none", contentClassName)}>
        {children}
      </span>
    </>
  );
}

const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, children, size, tone, contentClassName, type = "button", ...props }, ref) => (
    <button ref={ref} type={type}
      className={cn(glassButtonVariants({ size, tone }), className)} {...props}>
      <GlassLayers contentClassName={contentClassName}>{children}</GlassLayers>
    </button>
  ),
);
GlassButton.displayName = "GlassButton";

const GlassLink = React.forwardRef<HTMLAnchorElement, GlassLinkProps>(
  ({ className, children, size, tone, contentClassName, ...props }, ref) => (
    <a ref={ref} className={cn(glassButtonVariants({ size, tone }), className)} {...props}>
      <GlassLayers contentClassName={contentClassName}>{children}</GlassLayers>
    </a>
  ),
);
GlassLink.displayName = "GlassLink";

export { GlassButton, GlassLink, glassButtonVariants };
export default GlassButton;
