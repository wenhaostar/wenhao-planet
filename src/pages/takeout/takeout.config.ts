export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '外卖代取' })
  : { navigationBarTitleText: '外卖代取' }
