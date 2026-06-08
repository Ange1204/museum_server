const express = require('express')
const router = express.Router()
const userAPI = require('../router_handler/userAPI')
//导入并配置multer（内存存储）
const multer = require('multer')
const upload = multer({ storage: multer.memoryStorage() })

//上传图片至OSS
router.post('/user/avatar', upload.single('file'), userAPI.uploadPhoto)

//用户登录
router.post('/user/login', userAPI.login)

//获取用户OpenID
router.post('/user/openid', userAPI.getOpenID)

//获取用户信息
router.get('/user/info/:userid', userAPI.getUserInfo)

module.exports = router