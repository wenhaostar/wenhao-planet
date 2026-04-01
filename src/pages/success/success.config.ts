export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '支付成功' })
  : { navigationBarTitleText: '支付成功' }
