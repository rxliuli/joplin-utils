import { splitProps, type JSX } from 'solid-js'
import { cn } from '$lib/utils'

export type InputProps = JSX.InputHTMLAttributes<HTMLInputElement>

export function Input(props: InputProps) {
  const [local, rest] = splitProps(props, ['class'])
  return (
    <input
      class={cn(
        'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-50',
        local.class,
      )}
      {...rest}
    />
  )
}
