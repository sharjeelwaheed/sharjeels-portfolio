const express = require('express')
const { plan } = require('../controllers/agentController')
const rateLimit = require('express-rate-limit')

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  message: { error: 'Too many requests, please slow down.' },
})

const router = express.Router()
router.post('/', limiter, plan)

module.exports = router
