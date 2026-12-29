import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function discLabel(disc: number) {
  return disc === 0 ? 'Reference' : `Disc ${String(disc).padStart(2, '0')}`
}
