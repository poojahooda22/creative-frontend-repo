import * as z from 'zod/mini'

/** Shown under the password field before and after a failed submit, so the rule never moves. */
export const PASSWORD_RULE = 'Must be at least 8 characters.'

const name = z.string().check(z.trim(), z.minLength(1, 'Enter your name.'))
const email = z.string().check(z.trim(), z.minLength(1, 'Enter your email.'), z.email('Enter a valid email address.'))
const password = z.string().check(z.minLength(8, PASSWORD_RULE))

export const signUpSchema = z.object({ name, email, password })
export const logInSchema = z.object({ email, password: z.string().check(z.minLength(1, 'Enter your password.')) })

export type SignUpField = keyof z.infer<typeof signUpSchema>
export type LogInField = keyof z.infer<typeof logInSchema>
export type FieldErrors<K extends string> = Partial<Record<K, string>>

export type Validation<K extends string> = { ok: true; values: Record<K, string> } | { ok: false; errors: FieldErrors<K> }

/** Runs a schema over raw form values and keeps the first message per field. */
export function validate<K extends string>(schema: z.ZodMiniType<Record<K, string>>, raw: Record<K, string>): Validation<K> {
  const result = schema.safeParse(raw)
  if (result.success) return { ok: true, values: result.data }
  const errors: FieldErrors<K> = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0]
    if (!isField(raw, key) || errors[key] !== undefined) continue
    errors[key] = issue.message
  }
  return { ok: false, errors }
}

function isField<K extends string>(raw: Record<K, string>, key: PropertyKey | undefined): key is K {
  return typeof key === 'string' && Object.hasOwn(raw, key)
}
