import type { Phase } from './model'

// Every word and figure on the screens. The brand, the people and the numbers are invented.

export const PAYMENT = {
  title: 'Send money',
  clock: '9:41',
  currency: '₹',
  whole: '2,450',
  cents: '.00',
  to: 'to Meera Pillai',
} as const

export interface PhaseCopy {
  heading: string
  body: string
  /** Label and value pairs under the body. */
  facts: readonly (readonly [string, string])[]
  /** The one thing the person can do here, if anything. */
  action: { label: string; does: 'pay' | 'retry' | 'done' | 'cancel'; quiet?: boolean } | null
}

export const COPY: Record<Phase, PhaseCopy> = {
  review: {
    heading: 'Ready to send',
    body: '',
    facts: [
      ['From', 'Savings •• 42'],
      ['Fee', 'None'],
      ['Arrives', 'In seconds'],
    ],
    action: { label: 'Pay ₹2,450.00', does: 'pay' },
  },
  checking: {
    heading: 'Sending',
    body: 'Keep the app open. This takes a few seconds.',
    facts: [],
    action: null,
  },
  paid: {
    heading: 'Paid',
    body: 'Meera has the money.',
    facts: [
      ['Reference', '4821 7730 1196'],
      ['Sent', 'Today, 9:41 AM'],
    ],
    action: { label: 'Done', does: 'done' },
  },
  failed: {
    heading: 'Not sent',
    body: 'Your bank did not answer in time. No money left your account.',
    facts: [],
    action: { label: 'Try again', does: 'retry' },
  },
  offline: {
    heading: 'You are offline',
    body: 'We will send it the moment you are back. Nothing has been taken.',
    facts: [],
    action: { label: 'Cancel payment', does: 'cancel', quiet: true },
  },
}

/** What the bank is doing, shown one after the other while checking. */
export const CHECKING_STEPS = ['Asking your bank', "Confirming with Meera's bank"] as const

export const PHASES: readonly Phase[] = ['review', 'checking', 'paid', 'failed', 'offline']
