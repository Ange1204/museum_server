const db = require('../db/index')
const client = require('../oss/index')
const path = require('path')
const APP = require('../wx/config')
const axios = require('axios')

//上传图片至OSS函数
exports.uploadPhoto = async (req, res) => {
    try {
        if(!req.file){
            return res.send({code: 400, msg: 'No file uploaded'})
        }

        //生成OSS存储路径
        const ext = path.extname(req.file.originalname)
        const filename = `${Date.now()}${ext}`
        // const ossPath = `images/${filename}`
        const ossPath = `test/${filename}`

        //上传到OSS
        const ossResult = await client.put(
            ossPath,
            req.file.buffer,
            { headers: { 'Content-Type': req.file.mimetype } }
        )

        //获取图片URL
        const imageUrl = ossResult.url

        res.send({code: 200, msg: '上传成功', imageUrl})
    }catch(e){
        res.send({code: 400, error: e.message})
    }
}

//登录函数(修改个人信息函数)
exports.login = (req, res) => {
    const userInfo = req.body
    console.log(userInfo)

    if(!userInfo.user_id){
        return res.send({code: 400, msg: '缺少用户id'})
    }
    if(!userInfo.nickname){
        return res.send({ code: 400, msg: "用户名不能为空", data: null})
    }

    const sql = 'select * from users where user_id = ?'
    db.query(sql, userInfo.user_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误'})
        }
        if(results.length == 0){
            return res.send({code: 500, msg: '用户不存在'})
        }
        const sql = 'update users set ? where user_id = ?'
        db.query(sql, [{
            nickname: userInfo.nickname,
            avatar_url: userInfo.url
        }, userInfo.user_id], function(err, results){
            if(err){
                return res.send({code: 500, msg: "数据库错误", error: err.message})
            }
            if(results.affectedRows !== 1){
                return res.send({code: 500, msg: "登录/修改信息失败", error: err.message})
            }
            res.send({code: 200, msg: "登录/修改信息成功！"})
        })
    })
}

//获取用户OpenId函数
exports.getOpenID = async (req, res) => {
    const code = req.body.code
    if(!code) {
        return res.send({code: 400, msg: '缺少code参数'})
    }

    try {
        const wxResponse = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
            params: {
                appid: APP.APP_ID,
                secret: APP.APP_SECRET,
                js_code: code,
                grant_type: 'authorization_code'
            }
        })
        const { openid, session_key, errcode, errmsg } = wxResponse.data;
        if (errcode) {
            return res.send({ coed: 500, message: `微信API错误: ${errmsg}` });
        }
        // const openid = 'sdfhg5#$wewf234j54#$$!efdsdt' //测试

        // 连接数据库
        const sql = 'select * from users where openid = ?'
        db.query(sql, openid, function(err, results){
            if(err){
                return res.send({code: 500, msg: "数据库错误", error: err.message})
            }
            //新用户，插入数据库
            if(results.length === 0){
                const sql_new = 'insert into users set ?'
                db.query(sql_new, {
                    nickname: '',
                    avatar_url: '',
                    openid: openid
                }, function(err, results){
                    if(err){
                        return res.send({code: 500, msg: "数据库错误", error: err.message})
                    }
                    if(results.affectedRows != 1){
                        return res.send({code: 500, msg: "登录失败", error: err.message})
                    }
                    res.send({code: 200, msg: '登录成功', data: {
                        user_id: results.insertId
                    }})
                })
            }
            //已有用户，获取id和信息
            else {
                res.send({code: 200, msg: '登录成功', data: {
                    user_id: results[0].user_id,
                    nickname: results[0].nickname,
                    url: results[0].avatar_url
                }})
                console.log(results)
            }
        })

        // 生成 JWT token
        // const token = jwt.sign({ userId, openid }, JWT_SECRET, { expiresIn: '7d' });
    }
    catch(err) {
        console.error(err.message);
    }
}

//获取用户信息函数
exports.getUserInfo = (req, res) => {
    const user_id = req.params.userid
    if(!user_id){
        return res.send({code: 400, msg: '缺少用户id'});
    }
    
    const sql = 'select nickname, avatar_url from users where user_id=?'
    db.query(sql, user_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: "数据库错误", error: err.message})
        }
        res.send({code: 200, msg: '获取成功', data: results[0]})
    })
}