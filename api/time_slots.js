const db = require('../db/index');

// 定义每天的时间段
const TIME_SLOTS = [
  { start_time: '09:00:00', end_time: '10:00:00' },
  { start_time: '10:00:00', end_time: '11:00:00' },
  { start_time: '14:00:00', end_time: '15:00:00' },
  { start_time: '15:00:00', end_time: '16:00:00' }
];

// 生成时间段的函数
async function generateTimeSlots(days = 1) {
  try {
    // for(let i = 0; i < days; i++){
    const date = new Date();
    date.setDate(date.getDate() + 7);
    const weekday = date.getDay();
    const today = date.toISOString().split('T')[0];
    const sql = 'select count(*) as count from time_slots where date = ?'
    db.query(sql, today, function(err, results){
      if(err){
        return res.send({code: 500, msg: "数据库错误", error: err.message});
      }
      if(results[0].count > 0){
        console.log(`[${today}] 时间段已存在，跳过生成`);
        return;
      }
      // 插入当天的四个时间段
      for (const slot of TIME_SLOTS){
        const insert_sql = 'insert into time_slots set ?'
        db.query(insert_sql, {
          date: today,
          start_time: slot.start_time,
          end_time: slot.end_time,
          weekday: weekday
        })
      }
    })
    // }
  } catch (error) {
    console.error('生成时间段失败:', error.message);
  }
}

module.exports = { generateTimeSlots };