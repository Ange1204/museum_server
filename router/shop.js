const express = require('express')
const router = express.Router()
const shopAPI = require('../router_handler/shopAPI')

//分页获取商品列表
router.post('/shop/productlist', shopAPI.getProductList)

//获取商品详细信息
router.get('/shop/productdetail/:id', shopAPI.getProductDetail)

module.exports = router