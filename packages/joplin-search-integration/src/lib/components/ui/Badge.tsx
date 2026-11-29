import { splitProps, type JSX } from 'solid-js'
import { cn } from '$lib/utils'

type BadgeVariant = 'default' | 'secondary' | 'outline' | 'success' | 'destructive'

export interface BadgeProps extends JSX.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'border-transparent bg-primary text-primary-foreground',
  secondary: 'border-transparent bg-secondary text-secondary-foreground',
  outline: 'border-border bg-transparent text-foreground',
  success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  destructive: 'border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400',
}

export function Badge(props: BadgeProps) {
  const [local, rest] = splitProps(props, ['variant', 'class'])
  return (
    <span
      class={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variantClasses[local.variant ?? 'secondary'],
        local.class,
      )}
      {...rest}
    />
  )
}
