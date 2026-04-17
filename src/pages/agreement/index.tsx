import { View, Text, ScrollView } from '@tarojs/components'

export default function Agreement() {
  return (
    <ScrollView className="min-h-screen bg-gray-50 p-4">
      <View className="bg-white rounded-lg p-4">
        <Text className="block text-xl font-bold text-center mb-4">用户协议</Text>
        <Text className="block text-sm text-gray-600 mb-4">更新日期：2024年1月1日</Text>
        
        <View className="space-y-4 text-sm text-gray-700 leading-relaxed">
          <Text className="block font-semibold">一、服务条款的确认和接受</Text>
          <Text className="block">
            欢迎使用文皓星球小程序（以下简称&quot;本程序&quot;）。请您在使用本程序前仔细阅读本协议的所有条款。一旦您开始使用本程序，即表示您已同意并接受本协议的所有条款。
          </Text>

          <Text className="block font-semibold">二、服务内容</Text>
          <Text className="block">
            本程序致力于为用户提供便捷的购物体验，包括商品浏览、购买、支付、订单管理等功能。我们保留随时调整服务内容的权利。
          </Text>

          <Text className="block font-semibold">三、用户账号</Text>
          <Text className="block">
            1. 您可以使用手机号码或微信授权方式注册账号。
            {'\n'}2. 您应当妥善保管账号信息，因个人保管不当造成的损失由用户自行承担。
            {'\n'}3. 禁止将账号转让、出借给他人使用。
          </Text>

          <Text className="block font-semibold">四、订单和支付</Text>
          <Text className="block">
            1. 用户下单后需在规定时间内完成支付，否则订单自动取消。
            {'\n'}2. 支持扫码支付方式完成交易。
            {'\n'}3. 支付成功后，商家确认收款，订单生效。
          </Text>

          <Text className="block font-semibold">五、退换货政策</Text>
          <Text className="block">
            1. 商品质量问题可联系客服申请退换货。
            {'\n'}2. 因用户个人原因导致的退换货，需自行承担运费。
            {'\n'}3. 生鲜、食品等特殊商品不支持无理由退换货。
          </Text>

          <Text className="block font-semibold">六、积分和优惠券</Text>
          <Text className="block">
            1. 购物可获得积分，积分可抵扣现金使用。
            {'\n'}2. 优惠券有使用期限和条件限制，请在使用前仔细阅读。
            {'\n'}3. 积分和优惠券的最终解释权归本程序所有。
          </Text>

          <Text className="block font-semibold">七、免责声明</Text>
          <Text className="block">
            1. 因不可抗力导致的服务中断，本程序不承担责任。
            {'\n'}2. 用户因违反本协议导致的任何损失，由用户自行承担。
            {'\n'}3. 本程序不对商品的质量、真实性承担连带责任。
          </Text>

          <Text className="block font-semibold">八、协议修改</Text>
          <Text className="block">
            本程序有权随时修改本协议，修改后的协议一旦公布即生效。如您不同意修改，请立即停止使用本程序。
          </Text>

          <Text className="block font-semibold">九、联系我们</Text>
          <Text className="block">
            如您对本协议有任何疑问，请联系客服。
          </Text>
        </View>
      </View>
    </ScrollView>
  )
}
