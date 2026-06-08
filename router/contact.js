const express = require('express')
const router = express.Router()
const contactAPI = require('../router_handler/contactAPI')

//获取常用联系人列表
router.get('/contact/:userid', contactAPI.getContactList)

//新增常用联系人
router.post('/contact/newcontact', contactAPI.addContact)

//修改常用联系人信息
router.post('/contact/alterinfo', contactAPI.alterContact)

//删除常用联系人
router.get('/contact/delete/:contact_id', contactAPI.deleteContact)

module.exports = router