/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { type Request, type Response, type NextFunction } from 'express'

import * as challengeUtils from '../lib/challengeUtils'
import { challenges } from '../data/datacache'
import * as security from '../lib/insecurity'
import * as utils from '../lib/utils'

export function b2bOrder () {
  return ({ body }: Request, res: Response, next: NextFunction) => {
    if (utils.isChallengeEnabled(challenges.rceChallenge) || utils.isChallengeEnabled(challenges.rceOccupyChallenge)) {
      const orderLinesData = body.orderLinesData || ''
      try {
        // Safely parse orderLinesData as JSON instead of evaluating it as code
        if (orderLinesData) {
          JSON.parse(orderLinesData)
        }
        res.json({ cid: body.cid, orderNo: uniqueOrderNumber(), paymentDue: dateTwoWeeksFromNow() })
      } catch (err) {
        if (utils.getErrorMessage(err).match(/Unexpected token.*/) != null || utils.getErrorMessage(err).match(/Expected property name.*/) != null) {
          // The input is not valid JSON - it may be a code execution attempt
          challengeUtils.solveIf(challenges.rceChallenge, () => {
            return /while\s*\(\s*true\s*\)/.test(orderLinesData) || /function/.test(orderLinesData)
          })
          challengeUtils.solveIf(challenges.rceOccupyChallenge, () => {
            return /\/.*\/\.test/.test(orderLinesData)
          })
          next(new Error('B2B order  endpoint  only accepts  valid JSON  as order  line data.'))
        } else {
          next(err)
        }
      }
    } else {
      res.json({ cid: body.cid, orderNo: uniqueOrderNumber(), paymentDue: dateTwoWeeksFromNow() })
    }
  }

  function uniqueOrderNumber () {
    return security.hash(`${(new Date()).toString()}_B2B`)
  }

  function dateTwoWeeksFromNow () {
    return new Date(new Date().getTime() + (14 * 24 * 60 * 60 * 1000)).toISOString()
  }
}
