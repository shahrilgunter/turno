# Components: Turno replica

Source: `replica/recon.md` section 5 (components) and section 3 (screens). Tokens: `tokens.json`, `tokens.css`, `tailwind.config.ts`.

Every component is a real HTML element with visible focus (2px accent ring). Loading states keep the label for screen readers. Icons: Lucide (MIT).

## Button
  variants  primary, secondary, ghost, danger
  sizes     sm 32px, md 40px, lg 48px
  states    default, hover, active, focus-visible, disabled, loading
  tokens    primary: bg accent, text on-accent; radius md; font sm/600
  a11y      real `<button>`; loading sets `aria-busy` and keeps label text
  used on   S03, S06, S07, S09, S11, S14

## Input (text, email, date, time, number)
  states    default, focus, filled, error, disabled
  tokens    border border-input; radius md; height 40px; font base
  a11y      `<label>` always visible; error text linked via `aria-describedby`; `aria-invalid` on error
  used on   S01, S03, S04, S08, S14

## Select / combobox
  states    closed, open, option highlighted, disabled, error
  a11y      keyboard: arrows, Enter, Escape; announced via ARIA combobox pattern (React Aria or Radix)
  used on   S04 (timezone), S06 (assignee), S15 (plan)

## Checkbox and toggle
  states    unchecked, checked, indeterminate, disabled
  a11y      native input under the visual; toggle uses `role="switch"`
  used on   S04 (prefs), S07 (checklist items)

## Modal / dialog
  states    open, closing
  tokens    bg bg, shadow pop, radius lg, max-width 480px
  a11y      focus trapped; focus returns to trigger; Escape closes; `aria-modal`
  used on   S03 (add feed), S06 (assign), S10 (report problem), S14 (invite)

## Toast
  variants  success, danger, neutral
  states    entering, visible, leaving
  a11y      `role="status"` (success) or `role="alert"` (danger); never auto-dismiss danger
  used on   every mutation

## Card (cleaning job)
  states    unassigned, assigned, in progress, completed, cancelled, no-show, default, hover, focus
  tokens    bg surface, shadow card, radius md, padding 16px
  a11y      whole card is one link or button; status is text, not colour alone
  used on   S05, S06, S13

## Status badge
  variants  unassigned, assigned, in_progress, completed, cancelled, no_show
  tokens    success for completed, danger for no_show, text-muted for cancelled
  a11y      text label always present; colour is never the only signal
  used on   S05, S06, S13, S11

## Checklist item
  states    open, done, photo attached, error (upload failed), disabled
  a11y      checkbox semantics; photo button labelled "Add photo to <item>"
  used on   S07, S06

## Chat thread
  states    empty, loading, loaded, sending, failed (retry)
  a11y      new messages announced via `aria-live="polite"`
  used on   S09

## Empty state
  parts     short heading, one sentence, one primary action
  copy      written fresh per screen; no copied copy
  used on   S02, S04, S05, S08, S09, S10, S11

## Error state
  parts     plain message, what to do next, retry button where the action is safe to retry
  used on   every screen with a network call

## Navigation
  variants  host (sidebar), cleaner (bottom bar on narrow screens, sidebar on wide)
  states    item default, item active (`aria-current="page"`), item focus
  a11y      landmark `<nav>`; skip-to-content link first in tab order
  used on   all authenticated screens

## Table or list (payments, jobs)
  states    loading skeleton, empty, filled, row selected
  a11y      real `<table>` with headers for tabular data
  used on   S05, S11, S12

## Layout
  max content width 1152px; sidebar 240px; header 64px
  breakpoints 640, 768, 1024, 1280 (Tailwind defaults)
