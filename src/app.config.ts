export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/detail/detail',
    'pages/cart/cart',
    'pages/confirm/confirm',
    'pages/payment/payment',
    'pages/success/success',
    'pages/orders/orders',
    'pages/order-detail/order-detail',
    'pages/profile/profile',
    'pages/login/login',
    'pages/settings/settings',
    'pages/recharge/recharge',
    'pages/coupons/coupons',
    'pages/notifications/notifications',
    'pages/address/address',
    'pages/express/express',
    'pages/takeout/takeout',
    'pages/customer-service/customer-service',
    'pages/customer-chat/customer-chat',
    'pages/points/points',
    'pages/favorites/favorites',
    'pages/suggestions/suggestions',
    'pages/merchant/login/login',
    'pages/merchant/orders/orders',
    'pages/merchant/manage/manage',
    'pages/merchant/dashboard/dashboard',
    'pages/merchant/notifications/index',
    'pages/agreement/index',
    'pages/privacy/index',
    'pages/complaint/index',
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '文皓星球',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#9ca3af',
    selectedColor: '#dc2626',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页',
        iconPath: './assets/tabbar/house.png',
        selectedIconPath: './assets/tabbar/house-active.png',
      },
      {
        pagePath: 'pages/cart/cart',
        text: '购物车',
        iconPath: './assets/tabbar/shopping-cart.png',
        selectedIconPath: './assets/tabbar/shopping-cart-active.png',
      },
      {
        pagePath: 'pages/profile/profile',
        text: '我的',
        iconPath: './assets/tabbar/user.png',
        selectedIconPath: './assets/tabbar/user-active.png',
      }
    ]
  }
})
