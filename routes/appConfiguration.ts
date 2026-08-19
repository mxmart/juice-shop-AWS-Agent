/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import config from 'config'
import { type Request, type Response } from 'express'

export function retrieveAppConfiguration () {
  return (_req: Request, res: Response) => {
    const safeConfig = structuredClone(config.util.toObject(config))
    if (safeConfig.application?.chatBot) {
      delete safeConfig.application.chatBot.llmApiUrl
    }
    // Remove sensitive security question answers from memories
    if (Array.isArray(safeConfig.memories)) {
      safeConfig.memories = safeConfig.memories.map((memory: any) => {
        const sanitized = { ...memory }
        delete sanitized.geoStalkingMetaSecurityAnswer
        delete sanitized.geoStalkingVisualSecurityAnswer
        delete sanitized.geoStalkingMetaSecurityQuestion
        delete sanitized.geoStalkingVisualSecurityQuestion
        return sanitized
      })
    }
    // Remove challenge-sensitive configuration values
    if (safeConfig.challenges) {
      delete safeConfig.challenges.xssBonusPayload
      delete safeConfig.challenges.overwriteUrlForProductTamperingChallenge
      delete safeConfig.challenges.csafHashValue
    }
    res.json({ config: safeConfig })
  }
}
