import { afterEach, describe, expect, it, vi } from 'vitest'

const send = vi.hoisted(() => vi.fn().mockResolvedValue({ status: 'sent' }))
vi.mock('@lovable.dev/email-js', () => ({
  sendLovableEmail: send,
  cancelLovableEmail: vi.fn(),
  EmailAPIError: class extends Error {},
}))

import { sendTemplateEmail } from './send-email'

afterEach(() => {
  vi.unstubAllEnvs()
  send.mockClear()
})

describe('Crumb owner notifications', () => {
  for (const template of ['owner-contact-alert', 'owner-subscription-alert']) {
    it(`${template} sends only to the dedicated Crumb inbox`, async () => {
      vi.stubEnv('LOVABLE_API_KEY', 'unit-test-only')
      await sendTemplateEmail(template, 'ignored@example.com', {
        idempotencyKey: `test-${template}`,
      })
      expect(send).toHaveBeenCalledTimes(1)
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'c74221918@gmail.com',
          label: template,
          idempotency_key: `test-${template}`,
        }),
        expect.any(Object),
      )
    })
  }
})