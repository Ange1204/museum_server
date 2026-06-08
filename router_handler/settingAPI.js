const db = require('../db/index')

exports.getSettings = (req, res) => {
    console.log('setting')
    const sql = 'select * from settings'
    db.query(sql, function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误'})
        }
        res.send({code: 200, msg: '获取成功', data: results})
    })
}