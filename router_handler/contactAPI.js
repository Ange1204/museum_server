const db = require('../db/index')

//获取常用联系人列表
exports.getContactList = (req, res) => {
    const user_id = req.params.userid
    if(!user_id){
        return res.send({code: 400, msg: '缺少用户id'})
    }

    const sql = 'select * from contacts where user_id = ? and is_common = 1'
    db.query(sql, user_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: "数据库错误", error: err.message})
        }
        res.send({code: 200, msg: '获取成功', data: results})
    })
}

//新增联系人
exports.addContact = (req, res) => {
    const data = req.body

    if(!data.user_id){
        return res.send({code: 400, msg: '缺少用户id'})
    }
    if(!data.phone || !data.ID_num){
        return res.send({code: 400, msg: '信息不完整'})
    }
    // 手机号格式校验
    let reg1 = /^1(3[0-9]|4[5-9]|5[0-35-9]|6[2567]|7[0-8]|8[0-9]|9[0-35-9])\d{8}$/
    if(!reg1.test(data.phone)){
        return res.send({code: 400, msg: '手机号格式错误'})
    }
    // 身份证格式校验
    let reg2 = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dX]$/
    if(!reg2.test(data.ID_num)){
        return res.send({code: 400, msg: '身份证号格式错误'})
    }

    const sql = 'insert into contacts set ?'
    db.query(sql, {
        user_id: data.user_id,
        name: data.name,
        phone: data.phone,
        ID_num: data.ID_num,
        is_common: data.is_common ? data.is_common : 0
    }, function(err, results){
        if(err){
            return res.send({code: 500, msg: "数据库错误", error: err.message})
        }
        if(results.affectedRows !== 1){
            return res.send({code: 500, msg: "新增常用联系人失败", error: err.message})
        }
        res.send({code: 200, msg: '新增成功', data: results.insertId})
    })
}

//修改常用联系人
exports.alterContact = (req, res) => {
    const data = req.body
    console.log(data)

    if(!data.contact_id){
        return res.send({code: 400, msg: '缺少联系人id'})
    }
    if(!data.phone || !data.ID_num){
        return res.send({code: 400, msg: '信息不完整'})
    }
    // 手机号格式校验
    let reg1 = /^1(3[0-9]|4[5-9]|5[0-35-9]|6[2567]|7[0-8]|8[0-9]|9[0-35-9])\d{8}$/
    if(!reg1.test(data.phone)){
        return res.send({code: 400, msg: '手机号格式错误'})
    }
    // 身份证格式校验
    let reg2 = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dX]$/
    if(!reg2.test(data.ID_num)){
        return res.send({code: 400, msg: '身份证号格式错误'})
    }

    const sql = 'update contacts set ? where contact_id = ?'
    db.query(sql, [{
        name: data.name,
        phone: data.phone,
        ID_num: data.ID_num,
        is_common: data.is_common
    }, data.contact_id], function(err, results){
        if(err){
            return res.send({code: 500, msg: "数据库错误", error: err.message})
        }
        if(results.affectedRows !== 1){
            return res.send({code: 500, msg: "修改常用联系人失败", error: err.message})
        }
        res.send({code: 200, msg: '修改成功'})
    })
}

//删除常用联系人
exports.deleteContact = (req, res) => {
    const contact_id = req.params.contact_id

    if(!contact_id) return res.send({code: 400, msg: '缺少联系人id'})
    const sql = 'update contacts set is_common = 0 where contact_id = ?'
    db.query(sql, contact_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: "数据库错误", error: err.message})
        }
        if(results.affectedRows !== 1){
            return res.send({code: 500, msg: "删除常用联系人失败", error: err.message})
        }
        res.send({code: 200, msg: '删除成功'})
    })
}