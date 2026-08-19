/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { type Request, type Response, type NextFunction } from 'express'

import * as challengeUtils from '../lib/challengeUtils'
import { challenges } from '../data/datacache'
import * as security from '../lib/insecurity'
import * as db from '../data/mongodb'

// vuln-code-snippet start noSqlReviewsChallenge forgedReviewChallenge
export function updateProductReviews () {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = security.authenticatedUsers.from(req) // vuln-code-snippet vuln-line forgedReviewChallenge
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // Validate that the id is a simple string value to prevent NoSQL injection
    if (typeof req.body.id !== 'string' || req.body.id.trim() === '') {
      return res.status(400).json({ error: 'Invalid review id' })
    }

    // First find the review to verify ownership
    db.reviewsCollection.findOne({ _id: req.body.id }).then(
      (review: { author: string } | null) => {
        if (!review) {
          return res.status(404).json({ error: 'Not found' })
        }

        // Ownership check: only the author can update their own review
        if (review.author !== user.data.email) {
          return res.status(403).json({ error: 'Forbidden: only the author can update this review' })
        }

        db.reviewsCollection.update(
          { _id: req.body.id },
          { $set: { message: req.body.message } },
          { multi: false }
        ).then(
          (result: { modified: number, original: Array<{ author: any }> }) => {
            challengeUtils.solveIf(challenges.noSqlReviewsChallenge, () => { return result.modified > 1 }) // vuln-code-snippet hide-line
            challengeUtils.solveIf(challenges.forgedReviewChallenge, () => { return user?.data && result.original[0] && result.original[0].author !== user.data.email && result.modified === 1 }) // vuln-code-snippet hide-line
            res.json(result)
          }, (err: unknown) => {
            res.status(500).json(err)
          })
      },
      (err: unknown) => {
        res.status(400).json({ error: 'Wrong Params' })
      }
    )
  }
}
// vuln-code-snippet end noSqlReviewsChallenge forgedReviewChallenge
