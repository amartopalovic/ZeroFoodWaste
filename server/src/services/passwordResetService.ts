import { createHash, randomBytes } from 'node:crypto'
import type { ForgotPasswordData, ResetPasswordData } from '@zfw/shared'
import { config } from '../config/config.ts'
import { User } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { hashPassword } from './authService.ts'
import { sendEmail } from './mailService.ts'

const LINK_LIFETIME_MS = 60 * 60 * 1000

// The token is long and random, so unlike a password it needs no slow hash.
const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex')

// Does nothing when no account has this email. The caller does not learn which it was.
export async function sendResetLink({ email }: ForgotPasswordData) {
  const token = randomBytes(32).toString('base64url')
  const user = await User.findOneAndUpdate(
    { email },
    {
      resetTokenHash: hashToken(token),
      resetTokenExpiresAt: new Date(Date.now() + LINK_LIFETIME_MS),
    },
  )
  if (!user) return

  // Nobody waits for the sending: an answer that takes longer would also reveal that the
  // account exists.
  sendEmail({
    to: user.email,
    subject: 'Reset your Zero Food Waste password',
    text: [
      `Hello ${user.name},`,
      'Use this link to set a new password for your Zero Food Waste account:',
      `${config.websiteUrl}/reset-password/${token}`,
      'The link works for one hour. If you did not ask for it, you can ignore this email.',
    ].join('\n\n'),
  }).catch((error: unknown) => {
    console.error('The email with the reset link could not be sent:', error)
  })
}

export async function resetPassword({ token, password }: ResetPasswordData) {
  const withThisLink = () => ({
    resetTokenHash: hashToken(token),
    resetTokenExpiresAt: { $gt: new Date() },
  })
  if (!(await User.exists(withThisLink()))) throw invalidLinkError()

  // Checked again in the same step as the change, so that a link works only once.
  const passwordHash = await hashPassword(password)
  const { matchedCount } = await User.updateOne(withThisLink(), {
    $set: { passwordHash },
    $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
  })
  if (matchedCount === 0) throw invalidLinkError()
}

const invalidLinkError = () =>
  new AppError(400, 'This link is no longer valid. Ask for a new one.')
