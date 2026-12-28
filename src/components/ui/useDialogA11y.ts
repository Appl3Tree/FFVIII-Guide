import { useLayoutEffect, useRef, type RefObject } from 'react'

export interface UseDialogA11yOptions {
  open: boolean
  dialogRef: RefObject<HTMLElement | null>
  onClose?: () => void
  closeBlocked?: boolean
  modal?: boolean
  returnFocusRef?: RefObject<HTMLElement | null>
}

interface DialogActivation {
  container: HTMLElement
  previousFocus: HTMLElement | null
  opener: DialogActivation | undefined
  returnFocus: (within?: HTMLElement) => boolean
}

const activeDialogStack: DialogActivation[] = []

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'iframe',
  'object',
  'embed',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function isAvailable(element: HTMLElement): boolean {
  if (
    !element.isConnected ||
    element.matches(':disabled') ||
    element.closest('[hidden], [inert], [aria-hidden="true"]')
  ) {
    return false
  }
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const style = window.getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') return false
  }
  return true
}

function getActiveModal(): HTMLElement | undefined {
  for (let index = activeDialogStack.length - 1; index >= 0; index--) {
    const { container } = activeDialogStack[index]
    if (isAvailable(container)) return container
  }
}

function getTabStops(container: HTMLElement): HTMLElement[] {
  const stops: HTMLElement[] = []
  let hasPositiveTabIndex = false
  for (const element of container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) {
    if (element.tabIndex < 0 || !isAvailable(element)) continue
    hasPositiveTabIndex ||= element.tabIndex > 0
    stops.push(element)
  }
  if (hasPositiveTabIndex) stops.sort((left, right) => (left.tabIndex || Infinity) - (right.tabIndex || Infinity))
  return stops
}

function focusContainer(container: HTMLElement) {
  if (!container.hasAttribute('tabindex')) container.tabIndex = -1
  container.focus({ preventScroll: true })
}

function tryFocus(element: HTMLElement | null | undefined, within?: HTMLElement): boolean {
  if (!element || (within && !within.contains(element)) || !isAvailable(element)) return false
  element.focus({ preventScroll: true })
  return document.activeElement === element
}

function focusDialog(container: HTMLElement) {
  if (tryFocus(container.querySelector<HTMLElement>('[data-autofocus]'))) return
  const first = getTabStops(container)[0]
  if (first) first.focus({ preventScroll: true })
  else focusContainer(container)
}

export function useDialogA11y({
  open,
  dialogRef,
  onClose,
  closeBlocked = false,
  modal = true,
  returnFocusRef,
}: UseDialogA11yOptions): void {
  const onCloseRef = useRef(onClose)
  const closeBlockedRef = useRef(closeBlocked)
  const returnTargetRef = useRef(returnFocusRef)
  const activationRef = useRef<DialogActivation | null>(null)
  onCloseRef.current = onClose
  closeBlockedRef.current = closeBlocked
  returnTargetRef.current = returnFocusRef

  useLayoutEffect(() => {
    const container = dialogRef.current
    if (!open || !container) return

    const active = document.activeElement
    const previousActivation = activationRef.current
    const previousFocus = previousActivation?.container === container
      ? previousActivation.previousFocus
      : active instanceof HTMLElement && active !== document.body && !container.contains(active) ? active : null
    const activation: DialogActivation = {
      container,
      previousFocus,
      opener: modal ? activeDialogStack[activeDialogStack.length - 1] : undefined,
      returnFocus: within => tryFocus(returnTargetRef.current?.current, within) || tryFocus(previousFocus, within),
    }
    activationRef.current = activation

    if (modal) activeDialogStack.push(activation)
    if (isAvailable(container) && (modal || !getActiveModal())) focusDialog(container)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || (event.key !== 'Escape' && (!modal || event.key !== 'Tab'))) return
      const activeModal = getActiveModal()
      if (modal ? activeModal !== container : activeModal || !container.contains(document.activeElement) || !isAvailable(container)) return

      if (event.key === 'Escape') {
        event.preventDefault()
        if (!closeBlockedRef.current) onCloseRef.current?.()
        return
      }

      const stops = getTabStops(container)
      const first = stops[0]
      const last = stops[stops.length - 1]
      const focused = document.activeElement as HTMLElement | null
      if (!focused || !stops.includes(focused) || focused === (event.shiftKey ? first : last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        if (target) target.focus({ preventScroll: true })
        else focusContainer(container)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const focusedOnClose = document.activeElement
      const shouldRestore = modal
        ? activeDialogStack[activeDialogStack.length - 1] === activation
        : container.contains(focusedOnClose) || focusedOnClose === document.body
      if (modal) activeDialogStack.splice(activeDialogStack.lastIndexOf(activation), 1)

      // App clears inert in layout effects, after this cleanup. Also skip stale
      // cleanups when the dialog reopens or its layout effect is replayed.
      queueMicrotask(() => {
        if (activationRef.current !== activation) return
        activationRef.current = null
        if (!shouldRestore) return

        const activeModal = getActiveModal()
        if (activeModal && !modal) return
        const focused = document.activeElement
        if (focused instanceof HTMLElement && focused !== document.body &&
            !container.contains(focused) && (!activeModal || activeModal.contains(focused)) && isAvailable(focused)) return

        // An underlying portal may have unmounted first in the same commit.
        for (let dialog: DialogActivation | undefined = activation; dialog; dialog = dialog.opener) {
          if (dialog.returnFocus(activeModal)) return
        }
        if (activeModal) focusDialog(activeModal)
      })
    }
  }, [open, dialogRef, modal])
}
