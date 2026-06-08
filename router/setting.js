const express = require('express')
const router = express.Router()
const settingAPI = require('../router_handler/settingAPI')

//获取所有设置项
router.get('/settings', settingAPI.getSettings)

module.exports = router