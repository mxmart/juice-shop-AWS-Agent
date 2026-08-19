/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { describe, it, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import type { Express } from 'express'
import * as utils from '../../lib/utils'
import { createTestApp } from './helpers/setup'
import { login } from './helpers/auth'
import config from 'config'

let app: Express

before(async () => {
  const result = await createTestApp()
  app = result.app
}, { timeout: 60000 })

void describe('/support/logs/:file', () => {
  void it('GET access log file requires authentication', async () => {
    const res = await request(app)
      .get('/support/logs/access.log.' + utils.toISO8601(new Date()))

    assert.equal(res.status, 401)
  })

  void it('GET access log file for the current day with valid token', async () => {
    const { token } = await login(app, {
      email: 'admin@' + config.get<string>('application.domain'),
      password: 'admin123'
    })

    const res = await request(app)
      .get('/support/logs/access.log.' + utils.toISO8601(new Date()))
      .set({ Authorization: 'Bearer ' + token })

    assert.ok(res.status === 200 || res.status === 404)
  })

  void it('GET log file whose name contains a forward slash fails with a 403 error', async () => {
    const { token } = await login(app, {
      email: 'admin@' + config.get<string>('application.domain'),
      password: 'admin123'
    })

    const res = await request(app)
      .get('/support/logs/%2fetc%2fpasswd')
      .set({ Authorization: 'Bearer ' + token })

    assert.equal(res.status, 403)
    assert.ok(res.text.includes('Error: File names cannot contain forward slashes!'))
  })
})
