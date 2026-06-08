const express = require('express')
const router = express.Router()
const appointmentAPI = require('../router_handler/appointmentAPI')

//获取预约时间段
router.post('/appointment/timeslot', appointmentAPI.getTimeSlot)

//预约
router.post('/appointment/create', appointmentAPI.makeReservations)

//获取团队预约记录
router.get('/appointment/teamrecord/:userid', appointmentAPI.getTeamRecord)

//获取个人/亲子预约记录
router.get('/appointment/pfrecord/:userid', appointmentAPI.getPFRecord)

//修改预约状态
router.post('/appointment/status', appointmentAPI.changeStatus)

module.exports = router