//回滚响应的公共方法
exports.rollbackAndRespond = (connection, res, msg, error) => {
    connection.rollback(() => {
        connection.release()
        if(error){
            res.send({code: 500, msg: msg, error: error.message})
        }
        else{
            res.send({code: 500, msg: msg})
        }
    })
}