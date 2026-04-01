import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useCallback, ReactNode } from 'react'
import { CircleAlert, RefreshCw, House } from 'lucide-react-taro'
import { Button } from '@/components/ui/button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

// 全局错误处理工具
export const ErrorHandler = {
  // 处理API错误
  handleApiError: (error: any, customMessage?: string) => {
    console.error('API Error:', error)
    
    let message = customMessage || '请求失败，请稍后重试'
    
    if (error.statusCode === 401) {
      message = '登录已过期，请重新登录'
      // 清除登录状态
      Taro.removeStorageSync('isLoggedIn')
      Taro.removeStorageSync('userId')
      // 跳转到登录页
      setTimeout(() => {
        Taro.navigateTo({ url: '/pages/login/login' })
      }, 1500)
    } else if (error.statusCode === 403) {
      message = '没有权限访问'
    } else if (error.statusCode === 404) {
      message = '请求的资源不存在'
    } else if (error.statusCode === 500) {
      message = '服务器错误，请稍后重试'
    } else if (error.errMsg?.includes('timeout')) {
      message = '请求超时，请检查网络'
    } else if (error.errMsg?.includes('fail')) {
      message = '网络连接失败'
    }
    
    Taro.showToast({
      title: message,
      icon: 'none',
      duration: 2000
    })
    
    return message
  },

  // 处理支付错误
  handlePaymentError: (error: any) => {
    console.error('Payment Error:', error)
    Taro.showModal({
      title: '支付失败',
      content: '支付过程中出现问题，请稍后重试',
      showCancel: false
    })
  },

  // 处理上传错误
  handleUploadError: (error: any) => {
    console.error('Upload Error:', error)
    Taro.showToast({
      title: '上传失败，请重试',
      icon: 'none'
    })
  }
}

// 错误边界组件
export const ErrorBoundary = ({ children }: ErrorBoundaryProps) => {
  const [errorState, setErrorState] = useState<ErrorBoundaryState>({
    hasError: false,
    error: null
  })

  const resetError = useCallback(() => {
    setErrorState({ hasError: false, error: null })
  }, [])

  const goHome = useCallback(() => {
    resetError()
    Taro.switchTab({ url: '/pages/index/index' })
  }, [resetError])

  // 监听小程序错误
  useEffect(() => {
    Taro.onError((error) => {
      console.error('Taro Error:', error)
    })
  }, [])

  if (errorState.hasError) {
    return (
      <View 
        style={{
          minHeight: '100vh',
          backgroundColor: '#f9fafb',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}
      >
        <View 
          style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            backgroundColor: '#fef2f2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '24px'
          }}
        >
          <CircleAlert size={40} color="#dc2626" />
        </View>
        
        <Text 
          style={{
            fontSize: '20px',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '8px',
            textAlign: 'center'
          }}
        >
          出错了
        </Text>
        
        <Text 
          style={{
            fontSize: '14px',
            color: '#6b7280',
            marginBottom: '32px',
            textAlign: 'center',
            lineHeight: '20px'
          }}
        >
          页面遇到了一些问题{'\n'}请尝试刷新或返回首页
        </Text>
        
        <View style={{ display: 'flex', gap: '12px', width: '100%' }}>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={goHome}
          >
            <House size={16} color="#6b7280" className="mr-2" />
            返回首页
          </Button>
          <Button 
            className="flex-1"
            onClick={resetError}
          >
            <RefreshCw size={16} color="#fff" className="mr-2" />
            重试
          </Button>
        </View>
        
        {/* 错误详情（开发模式） */}
        {errorState.error && (
          <View 
            style={{
              marginTop: '24px',
              padding: '12px',
              backgroundColor: '#fee2e2',
              borderRadius: '8px',
              width: '100%'
            }}
          >
            <Text style={{ fontSize: '12px', color: '#991b1b', fontFamily: 'monospace' }}>
              {errorState.error.message}
            </Text>
          </View>
        )}
      </View>
    )
  }

  return <>{children}</>
}

// 加载状态组件
export const LoadingScreen = ({ message = '加载中...' }: { message?: string }) => {
  return (
    <View 
      style={{
        minHeight: '100vh',
        backgroundColor: '#f9fafb',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <View className="animate-spin">
        <RefreshCw size={32} color="#dc2626" />
      </View>
      <Text style={{ marginTop: '16px', color: '#6b7280', fontSize: '14px' }}>
        {message}
      </Text>
    </View>
  )
}

// 空状态组件
export const EmptyState = ({ 
  icon: Icon = CircleAlert,
  title = '暂无数据',
  description,
  actionText,
  onAction
}: { 
  icon?: any
  title?: string
  description?: string
  actionText?: string
  onAction?: () => void
}) => {
  return (
    <View 
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px'
      }}
    >
      <View 
        style={{
          width: '80px',
          height: '80px',
          borderRadius: '50%',
          backgroundColor: '#f3f4f6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '16px'
        }}
      >
        <Icon size={40} color="#9ca3af" />
      </View>
      
      <Text style={{ fontSize: '16px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
        {title}
      </Text>
      
      {description && (
        <Text style={{ fontSize: '14px', color: '#6b7280', textAlign: 'center', marginBottom: '16px' }}>
          {description}
        </Text>
      )}
      
      {actionText && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionText}
        </Button>
      )}
    </View>
  )
}
