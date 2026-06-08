const db = require('../db/index')
const commonAPI = require('../commonAPI')

// 获取预约时间段
exports.getTimeSlot = (req, res) => {
    const data = req.body
    const sql = "SELECT t.slot_id, DATE_FORMAT(t.date, '%Y-%c-%e') as date, DATE_FORMAT(t.date, '%e') as day, " +
                "t.weekday, DATE_FORMAT(t.start_time, '%H:%i') as start_time, DATE_FORMAT(t.end_time, '%H:%i') as end_time, " +
                "t.capacity, t.locked, " +
                // "(t.capacity - COALESCE(SUM(r.total_people + COALESCE(r.minor_people, 0)), 0)) as tickets_left " +
                "(t.capacity - COALESCE(SUM(r.total_people), 0)) as tickets_left " +
                "FROM time_slots t " +
                "LEFT JOIN reservations r ON t.slot_id = r.slot_id AND r.status != 'canceled' " +
                "WHERE t.date BETWEEN ? AND ? " +
                "GROUP BY t.slot_id, t.date, t.weekday, t.start_time, t.end_time, t.capacity, t.locked " +
                "ORDER BY t.date, t.start_time;"
    db.query(sql, [data.startDate, data.endDate], function(err, results){
        if(err){
            return res.send({code: 500, msg: "数据库错误", error: err.message})
        }
        return res.send({code: 200, msg: '获取成功', data: results})
    })
}

// 预约接口
exports.makeReservations = (req, res) => {
    const data = req.body;
    console.log(data);

    // 参数校验
    if (!data.user_id) {
        return res.send({ code: 400, msg: '缺少用户ID' });
    }
    if (!data.slot_id || !data.type || !['personal', 'family', 'team'].includes(data.type)) {
        return res.send({ code: 400, msg: '无效的slot_id或type' });
    }
    if (data.type !== 'team' && (!data.contacts || !Array.isArray(data.contacts))) {
        return res.send({ code: 400, msg: 'contacts 必须是数组' });
    }
    if (data.type === 'team' && (!data.unit_name || !data.total_people || !Number.isInteger(data.total_people))) {
        return res.send({ code: 400, msg: '团队预约需要 unit_name 和 total_people' });
    }
    if (data.contacts && data.contacts.length === 0) {
        return res.send({ code: 400, msg: '缺少游客信息' });
    }

    try {
        // 检查时间段是否存在且未锁定 & 计算当前时间段已用人数
        // const sql = 'SELECT locked, capacity - COALESCE(SUM(total_people) + SUM(minor_people), 0) AS left_tickets ' +
        const sql = 'SELECT locked, capacity - COALESCE(SUM(total_people), 0) AS left_tickets ' +
                    'FROM time_slots LEFT JOIN reservations ' +
                    'ON time_slots.slot_id = ? AND reservations.slot_id = time_slots.slot_id AND status != "canceled" ' +
                    'WHERE time_slots.slot_id = ?';
        db.query(sql, [data.slot_id, data.slot_id], function (err, results) {
            if (err) {
                return res.send({ code: 500, msg: '数据库错误', error: err.message });
            }
            if (results.length === 0 || results[0].locked) {
                return res.send({ code: 400, msg: '时间段不存在或已锁定' });
            }
            if (results[0].left_tickets <= 0) {
                return res.send({ code: 400, msg: '当前时间段已无余票' });
            }
            const left_tickets = results[0].left_tickets;

            db.getConnection((err, connection) => {
                if (err) {
                    return res.send({ code: 500, msg: '数据库连接错误' });
                }

                // 开启事务
                connection.beginTransaction(transactionErr => {
                    if (transactionErr) {
                        connection.release();
                        return res.send({ code: 500, msg: '事务开启失败', error: transactionErr.message });
                    }

                    // 团队预约
                    if (data.type === 'team') {
                        // if (data.total_people + (data.minor_people || 0) > left_tickets) {
                        if (data.total_people > left_tickets){
                            connection.release();
                            return res.send({ code: 400, msg: '时间段容量不足' });
                        }
                        const team_sql = 'INSERT INTO reservations SET ?';
                        connection.query(team_sql, {
                            user_id: data.user_id,
                            slot_id: data.slot_id,
                            type: data.type,
                            total_people: data.total_people,
                            minor_people: data.minor_people || 0,
                            unit_name: data.unit_name,
                            status: 'pending'
                        }, function (err, results) {
                            if (err) {
                                return commonAPI.rollbackAndRespond(connection, res, '数据库错误', err);
                            }
                            if (results.affectedRows !== 1) {
                                return commonAPI.rollbackAndRespond(connection, res, '预约失败');
                            }
                            const res_id = results.insertId; // 修复拼写错误

                            // 插入带队人
                            const leader_sql = 'INSERT INTO reservation_contacts SET ?';
                            connection.query(leader_sql, {
                                res_id: res_id,
                                contact_id: data.contacts[0]
                            }, function (err, results) {
                                if (err) {
                                    return commonAPI.rollbackAndRespond(connection, res, '数据库错误', err);
                                }
                                if (results.affectedRows !== 1) {
                                    return commonAPI.rollbackAndRespond(connection, res, '保存带队人信息失败');
                                }
                                // 提交事务
                                connection.commit(err => {
                                    if (err) {
                                        return commonAPI.rollbackAndRespond(connection, res, '提交事务失败', err);
                                    }
                                    connection.release();
                                    res.send({ code: 200, msg: '预约成功' });
                                });
                            });
                        });
                    }
                    // 个人或亲子预约
                    else {
                        // let total_people = data.contacts.length;
                        let total_people = data.contacts.length + (data.minor_people || 0);
                        // if (total_people + (data.minor_people || 0) > left_tickets) {
                        if (total_people > left_tickets) {
                            connection.release();
                            return res.send({ code: 400, msg: '时间段容量不足' });
                        }
                        const pf_sql = 'INSERT INTO reservations SET ?';
                        connection.query(pf_sql, {
                            user_id: data.user_id,
                            slot_id: data.slot_id,
                            type: data.type,
                            total_people: total_people,
                            minor_people: data.minor_people || 0,
                            status: 'pending'
                        }, function (err, results) {
                            if (err) {
                                return commonAPI.rollbackAndRespond(connection, res, '数据库错误', err);
                            }
                            if (results.affectedRows !== 1) {
                                return commonAPI.rollbackAndRespond(connection, res, '预约失败');
                            }
                            const res_id = results.insertId;
                            console.log('res_id:', res_id);

                            // 批量插入所有联系人
                            const con_sql = 'INSERT INTO reservation_contacts (res_id, contact_id) VALUES ?';
                            const contact_values = data.contacts.map(contact => [res_id, contact]);
                            connection.query(con_sql, [contact_values], function (err, results) {
                                if (err) {
                                    return commonAPI.rollbackAndRespond(connection, res, '数据库错误', err);
                                }
                                if (results.affectedRows !== data.contacts.length) {
                                    return commonAPI.rollbackAndRespond(connection, res, '保存联系人信息失败');
                                }
                                // 提交事务
                                connection.commit(err => {
                                    if (err) {
                                        return commonAPI.rollbackAndRespond(connection, res, '提交事务失败', err);
                                    }
                                    connection.release();
                                    res.send({ code: 200, msg: '预约成功' });
                                });
                            });
                        });
                    }
                });
            });
        });
    } catch (err) {
        console.log('创建预约失败：', err.message);
        res.send({ code: 500, msg: '服务器错误', error: err.message });
    }
};

//查看团队预约记录
exports.getTeamRecord = (req, res) => {
    const user_id = req.params.userid;
    if(!user_id){
        return res.send({code: 400, msg: '缺少用户id'});
    }

    const sql = 'select r.res_id, r.slot_id, r.total_people, r.minor_people, r.unit_name, r.status, ' +
                'date_format(r.created_at, "%Y-%c-%e") as create_at, date_format(ts.date, "%Y-%c-%e") as date, ts.start_time, ts.end_time, ' +
                'c.name, c.phone ' +
                'from reservations r, time_slots ts, reservation_contacts rc, contacts c ' +
                'where r.user_id = ? and type = "team" and ts.slot_id = r.slot_id and rc.res_id = r.res_id and rc.contact_id = c.contact_id'
    db.query(sql, user_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误', error: err.message});
        }
        res.send({code: 200, msg: '获取预约记录成功', data: results});
    })
}

//查看个人/亲子预约记录
exports.getPFRecord = (req, res) => {
    const user_id = req.params.userid;
    if(!user_id){
        return res.send({code: 400, msg: '缺少用户id'});
    }
    const sql = 'SELECT r.res_id, r.slot_id, r.total_people, r.minor_people, r.status, r.type, ' +
                'DATE_FORMAT(r.created_at, "%Y-%c-%e") AS create_at, DATE_FORMAT(ts.date, "%Y-%c-%e") AS date, ' +
                'ts.start_time, ts.end_time, ' +
                'COALESCE(JSON_ARRAYAGG(JSON_OBJECT("contact_id", c.contact_id, "name", c.name, "phone", c.phone)), JSON_ARRAY()) AS contacts ' +
                'FROM reservations r JOIN time_slots ts ON ts.slot_id = r.slot_id ' +
                'LEFT JOIN reservation_contacts rc ON rc.res_id = r.res_id ' +
                'LEFT JOIN contacts c ON c.contact_id = rc.contact_id ' +
                'WHERE r.user_id = ? AND r.type != "team" ' +
                'GROUP BY r.res_id, r.slot_id, r.total_people, r.minor_people, r.unit_name, r.status, r.created_at, ts.date, ts.start_time, ts.end_time;'
    db.query(sql, user_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误', error: err.message});
        }
        res.send({code: 200, msg: '获取预约记录成功', data: results});
    })
}

//修改预约状态
exports.changeStatus = (req, res) => {
    const data = req.body;
    console.log(data)
    if(!data.res_id){
        return res.send({code: 400, msg: '缺少预约id'});
    }
    if(!data.status){
        return res.send({code: 400, msg: '缺少状态'});
    }
    if(data.status != "confirmed" && data.status != "canceled"){
        return res.send({code: 400, msg: '状态不合法'});
    }

    const sql = 'update reservations set status = ? where res_id = ?';
    db.query(sql, [data.status, data.res_id], function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误'});
        }
        if(results.affectedRows !== 1){
            return res.send({code: 500, msg: '修改状态失败'});
        }
        res.send({code: 200, msg: '修改成功'});
    })
}