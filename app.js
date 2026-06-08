require('dotenv').config();

const express = require('express')
const app = express()
const cron = require('node-cron')
const time = require('./api/time_slots')

//导入并注册cors中间件
const cors = require('cors')
app.use(cors())

//配置解析表单数据的中间件
app.use(express.json())
app.use(express.urlencoded({ extended: false }))

//导入并使用路由模块
const userRouter = require('./router/user')
app.use(userRouter)
const appointmentRouter = require('./router/appointment')
app.use(appointmentRouter)
const contactRouter = require('./router/contact')
app.use(contactRouter)
const shopRouter = require('./router/shop')
app.use(shopRouter)
const settingRouter = require('./router/setting')
app.use(settingRouter)

// 定时任务：每天0点运行
cron.schedule('0 0 0 * * *', () => {
    console.log('运行定时任务：生成当天时间段');
    time.generateTimeSlots();
});
// 可选：启动时立即运行一次（用于测试）
time.generateTimeSlots();

app.listen(3174, () => {
    console.log('api server running at http://127.0.0.1:3174')
})