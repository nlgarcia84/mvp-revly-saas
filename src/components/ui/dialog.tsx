'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';

// shadcn/ui Dialog adapted to Revly's stone and neutral theme.
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  overlayClassName,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { overlayClassName?: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className={`fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-xs motion-safe:animate-[dialog-overlay-in_140ms_ease-out] ${overlayClassName ?? ''}`}
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={`fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-stone-200 bg-white text-stone-950 shadow-2xl outline-none motion-safe:animate-[dialog-enter_180ms_ease-out] sm:inset-x-4 sm:bottom-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:max-w-4xl sm:-translate-y-1/2 sm:rounded-2xl dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 ${className ?? ''}`}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle(props: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" {...props} />;
}

export function DialogDescription(props: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" {...props} />;
}
