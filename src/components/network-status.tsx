import { useEffect, useState } from 'react'
import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { WifiOff, RefreshCw } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'

export const NetworkStatus = () => {
  const [showOffline, setShowOffline] = useState(false)

  useEffect(() => {
    // 检测网络状态
    const checkNetwork = async () => {
      try {
        const res = await Taro.getNetworkType()
        const online = res.networkType !== 'none'
        if (!online) {
          setShowOffline(true)
        }
      } catch (error) {
        console.error('获取网络状态失败:', error)
      }
    }

    checkNetwork()

    // 监听网络状态变化
    const handleNetworkChange = (res: Taro.onNetworkStatusChange.CallbackResult) => {
      if (!res.isConnected) {
        setShowOffline(true)
      }
    }

    Taro.onNetworkStatusChange(handleNetworkChange)

    return () => {
      Taro.offNetworkStatusChange(handleNetworkChange)
    }
  }, [])

  const handleRetry = () => {
    Taro.reLaunch({
      url: '/pages/index/index'
    })
  }

  const handleDismiss = () => {
    setShowOffline(false)
  }

  if (!showOffline) return null

  return (
    <View 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <View 
        style={{
          width: '80%',
          backgroundColor: '#fff',
          borderRadius: '16px',
          padding: '24px',
          textAlign: 'center'
        }}
      >
        <View 
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: '#fef2f2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}
        >
          <WifiOff size={32} color="#dc2626" />
        </View>
        
        <Text 
          style={{
            fontSize: '18px',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '8px',
            display: 'block'
          }}
        >
          网络连接失败
        </Text>
        
        <Text 
          style={{
            fontSize: '14px',
            color: '#6b7280',
            marginBottom: '24px',
            display: 'block'
          }}
        >
          请检查您的网络设置后重试
        </Text>
        
        <View style={{ display: 'flex', gap: '12px' }}>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={handleDismiss}
          >
            稍后再试
          </Button>
          <Button 
            className="flex-1"
            onClick={handleRetry}
          >
            <RefreshCw size={16} color="#fff" className="mr-2" />
            重新加载
          </Button>
        </View>
      </View>
    </View>
  )
}

// 网络状态提示条
export const NetworkStatusBar = () => {
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    let prevOnline = true
    
    const handleNetworkChange = (res: Taro.onNetworkStatusChange.CallbackResult) => {
      setIsOnline(res.isConnected)
      if (res.isConnected && !prevOnline) {
        // 网络恢复
        Taro.showToast({ title: '网络已恢复', icon: 'success' })
      }
      prevOnline = res.isConnected
    }

    Taro.onNetworkStatusChange(handleNetworkChange)

    return () => {
      Taro.offNetworkStatusChange(handleNetworkChange)
    }
  }, [])

  if (isOnline) return null

  return (
    <View 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fef3c7',
        padding: '8px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        zIndex: 9998,
        borderBottom: '1px solid #fcd34d'
      }}
    >
      <WifiOff size={14} color="#d97706" />
      <Text style={{ fontSize: '12px', color: '#92400e' }}>
        网络连接已断开
      </Text>
    </View>
  )
}
