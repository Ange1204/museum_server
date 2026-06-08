const db = require('../db/index');

exports.getProductList = (req, res) => {
    const data = req.body;
    console.log(data);

    const page = parseInt(data.page) || 1;      //前端要查询的页数
    const limit = parseInt(data.limit) || 10;   //一页显示多少商品
    const skip = (page - 1) * limit;

    const sql = 'SELECT COUNT(*) AS total FROM shop_product where enabled = 1';
    db.query(sql, function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误', error: err});
        }
        const total = results[0].total;    //总记录数
        const sql = 'SELECT product_id, title, price, coverUrl, category, stock FROM shop_product where enabled = 1 ORDER BY product_id ASC LIMIT ? OFFSET ? '
        db.query(sql, [limit, skip], function(err, results){
            if(err){
                return res.send({code: 500, msg: '数据库错误', error: err});
            }
            console.log(total, limit, Math.ceil(total / limit))
            return res.send({code: 200, msg: '获取成功', data: results, total: total});
        })
    })
}

exports.getProductDetail = (req, res) => {
    const product_id = req.params.id;
    if(!product_id){
        return res.send({code: 400, msg: '非法的商品id'});
    }

    const sql = 'SELECT p.title, p.price, p.description, p.category, p.stock, GROUP_CONCAT(i.img_url SEPARATOR "|") AS img_urls ' +
                'FROM shop_product p ' +
                'LEFT JOIN shop_images i ON p.product_id = i.product_id ' +
                'WHERE p.product_id = ? ' +
                'GROUP BY p.product_id, p.title, p.price, p.description, p.category, p.stock; ' 
    db.query(sql, product_id, function(err, results){
        if(err){
            return res.send({code: 500, msg: '数据库错误', error: err});
        }
        return res.send({code: 200, msg: '获取成功', data: results[0]});
    })
}