import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

/** `wide` screens use the whole width of an unfolded phone or tablet; the others stay a comfortable reading width. */
const screenWidth = (wide?: boolean) => (wide ? 'max-w-3xl min-[880px]:max-w-5xl' : 'max-w-3xl');

/** The yellow band at the top of every screen. */
export function ScreenHeader({ title, children, action, wide }: { title: ReactNode; children?: ReactNode; action?: ReactNode; wide?: boolean }) {
  return (
    <header className="safe-x bg-brand pt-[env(safe-area-inset-top,0px)]">
      <div className={`mx-auto w-full px-5 pb-5 pt-3 ${screenWidth(wide)}`}>
        <div className="flex min-h-[44px] items-center justify-between gap-3">
          {typeof title === 'string' ? <h1 className="font-display pt-1 text-3xl font-bold leading-none">{title}</h1> : title}
          {action}
        </div>
        {children}
      </div>
    </header>
  );
}

export function ScreenBody({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="safe-x">
      <div className={`mx-auto w-full space-y-6 px-4 pb-10 pt-5 ${screenWidth(wide)}`}>{children}</div>
    </div>
  );
}

/** One column on a phone; side by side, with the gap over the fold, once a foldable is opened. */
export function Columns({ children }: { children: [ReactNode, ReactNode] }) {
  return (
    <div className="space-y-6 min-[880px]:grid min-[880px]:grid-cols-2 min-[880px]:items-start min-[880px]:gap-10 min-[880px]:space-y-0">
      {children.map((column, index) => <div key={index} className="min-w-0 space-y-6 empty:hidden">{column}</div>)}
    </div>
  );
}

export function Panel({ children, className = '', ...rest }: React.ComponentProps<'section'>) {
  return (
    <section className={`rounded-2xl border border-line bg-surface ${className}`} {...rest}>
      {children}
    </section>
  );
}

/** A dialog that fills the screen on phones and floats in the middle on wider ones. */
export function FullSheet({
  open,
  onClose,
  title,
  left,
  children,
  testId,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  left?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50 data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          data-testid={testId}
          // Tapping Undo on the confirmation bar isn't a tap outside the sheet.
          onInteractOutside={(event) => {
            if ((event.target as HTMLElement | null)?.closest?.('[data-snack]')) event.preventDefault();
          }}
          className="safe-x fixed inset-0 z-50 flex flex-col bg-page outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-8 data-[state=open]:fade-in md:inset-y-8 md:left-1/2 md:px-0 md:right-auto md:w-full md:max-w-xl md:-translate-x-1/2 md:overflow-hidden md:rounded-2xl"
        >
          <div className="flex shrink-0 items-center gap-1 px-3 pb-1 pt-[max(env(safe-area-inset-top,0px),0.5rem)]">
            {left}
            <Dialog.Title className="font-display min-w-0 flex-1 truncate px-2 pt-1 text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Close className="flex h-11 w-11 items-center justify-center rounded-full" aria-label="Close" data-testid="button-close-sheet">
              <X className="h-6 w-6" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Choices<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-ink/[0.07] p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-[40px] flex-1 rounded-lg px-1 text-sm font-medium transition-colors ${
            value === option.value ? 'bg-surface text-ink shadow-sm' : 'text-soft'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
