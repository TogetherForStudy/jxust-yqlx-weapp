<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg px-4 py-4" :class="[themeStore.rootClass]">
    <!-- 未登录状态 -->
    <view v-if="!authStore.isLoggedIn" class="bg-surface rounded-xl p-8 text-center shadow-sm">
      <view class="w-14 h-14 rounded-full bg-surface-muted flex items-center justify-center mx-auto mb-3">
        <text class="i-lucide-bot text-fg-subtle text-3xl"></text>
      </view>
      <text class="text-lg font-semibold text-fg block mb-1">需要登录</text>
      <text class="text-sm text-fg-muted block mb-6">登录后即可生成你的 MCP 接入凭证</text>
      <view
        @tap="goToLogin"
        class="inline-block px-6 py-2.5 bg-brand text-white rounded-lg text-sm font-medium active:opacity-90 cursor-pointer"
      >
        立即登录
      </view>
    </view>

    <!-- 初始加载中 -->
    <view v-else-if="pageLoading" class="flex flex-col items-center justify-center py-20">
      <text class="i-lucide-loader-circle text-brand text-3xl animate-spin mb-3"></text>
      <text class="text-sm text-fg-muted">正在加载 MCP 配置...</text>
    </view>

    <!-- 内测未开放 -->
    <view v-else-if="betaBlocked" class="bg-surface rounded-xl p-8 text-center shadow-sm">
      <view class="w-14 h-14 rounded-full bg-brand-soft flex items-center justify-center mx-auto mb-3">
        <text class="i-lucide-flask-conical text-brand text-3xl"></text>
      </view>
      <view class="flex items-center justify-center gap-2 mb-1">
        <text class="text-lg font-semibold text-fg">MCP 内测中</text>
        <text class="text-xs px-2 py-0.5 rounded-full bg-brand-soft text-brand font-medium">内测</text>
      </view>
      <text class="text-sm text-fg-muted block mb-6">该功能正在内测，当前仅对白名单用户开放，暂未加入你的账号</text>
      <view
        @tap="goBack"
        class="inline-block px-6 py-2.5 bg-surface-muted text-fg rounded-lg text-sm font-medium active:opacity-90 cursor-pointer"
      >
        返回
      </view>
    </view>

    <view v-else-if="loadFailed" class="bg-surface rounded-xl p-8 text-center">
      <text class="text-fg-muted block mb-4">无法获取当前凭证</text>
      <view class="text-brand" @tap="loadTokens">重新加载</view>
    </view>

    <!-- 正常展示区（单 Token 轮转模型） -->
    <view v-else class="space-y-4">
      <!-- 简介提示 -->
      <view class="bg-surface rounded-xl p-4 shadow-sm border border-line/60">
        <view class="flex items-center gap-2 mb-1.5">
          <text class="i-lucide-bot text-brand text-lg"></text>
          <text class="font-semibold text-fg text-base">Model Context Protocol</text>
          <text class="text-xs px-2 py-0.5 rounded-full bg-brand-soft text-brand font-medium ml-auto">HTTP 传输</text>
        </view>
        <text class="text-xs text-fg-muted leading-relaxed block">
          支持将校园课表、空教室查询等服务作为 MCP 工具接入支持 Streamable HTTP 协议的 AI 客户端。
        </text>
      </view>

      <!-- MCP URL 卡片 -->
      <view class="bg-surface rounded-xl p-4 shadow-sm border border-line/60">
        <view class="flex items-center justify-between mb-2">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-globe text-brand text-sm"></text>
            <text class="text-xs font-semibold text-fg-muted uppercase tracking-wider">MCP 服务地址 (URL)</text>
          </view>
          <text class="text-xs text-fg-subtle">Streamable HTTP</text>
        </view>
        <view class="bg-surface-muted rounded-lg p-3 flex items-center justify-between gap-2">
          <text class="text-xs text-fg font-mono break-all select-all">{{ MCP_SERVER_URL }}</text>
          <view
            class="shrink-0 p-1.5 rounded-md bg-surface text-brand active:opacity-75 cursor-pointer"
            @tap="copyText(MCP_SERVER_URL, 'MCP 地址')"
          >
            <text class="i-lucide-copy text-sm block"></text>
          </view>
        </view>
      </view>

      <!-- MCP Token 卡片 -->
      <view class="bg-surface rounded-xl p-4 shadow-sm border border-line/60">
        <view class="flex items-center justify-between mb-2">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-key text-brand text-sm"></text>
            <text class="text-xs font-semibold text-fg-muted uppercase tracking-wider">MCP Token</text>
          </view>
          <view v-if="freshToken" class="flex items-center gap-2">
            <text
              class="text-xs text-fg-subtle cursor-pointer active:text-fg"
              @tap="showTokenPlain = !showTokenPlain"
            >
              {{ showTokenPlain ? '隐藏' : '显示' }}
            </text>
          </view>
          <view v-else-if="activeTokenRecord" class="flex items-center gap-1.5">
            <text class="w-2 h-2 rounded-full bg-success"></text>
            <text class="text-xs text-success font-medium">已生效</text>
          </view>
        </view>

        <!-- 状态 1：刚刚签发/轮转得到的明文 Token -->
        <view v-if="freshToken">
          <view class="bg-surface-muted rounded-lg p-3 flex items-center justify-between gap-2">
            <text class="text-xs text-fg font-mono break-all select-all">
              {{ displayToken }}
            </text>
            <view
              class="shrink-0 p-1.5 rounded-md bg-surface text-brand active:opacity-75 cursor-pointer"
              @tap="copyText(freshToken, 'MCP Token')"
            >
              <text class="i-lucide-copy text-sm block"></text>
            </view>
          </view>

          <view class="mt-2.5 flex items-start gap-1.5">
            <text class="i-lucide-info text-brand text-xs mt-0.5 shrink-0"></text>
            <text class="text-xs text-fg-subtle leading-normal">
              完整 Token 仅在签发时展示，请及时复制保存。<text class="text-success font-medium">（永久有效）</text>
            </text>
          </view>
        </view>

        <!-- 状态 2：已有生效中的 Token（历史生成，密钥在服务端已哈希存储） -->
        <view v-else-if="activeTokenRecord" class="bg-surface-muted rounded-lg p-3 space-y-2">
          <view class="flex items-center justify-between">
            <text class="text-xs text-fg-muted">当前凭证 ID</text>
            <text class="text-xs text-fg font-mono">{{ formatShortId(activeTokenRecord.token_id) }}</text>
          </view>
          <view class="flex items-center justify-between text-xs text-fg-subtle">
            <text>有效期</text>
            <text class="text-success font-medium">永久有效</text>
          </view>
          <view class="pt-2 border-t border-line/60">
            <text class="text-xs text-fg-subtle leading-normal block">
              完整 Token 仅在签发时展示，如未保存或需更换，可重新生成。
            </text>
          </view>
        </view>

        <!-- 状态 3：从未生成过 Token -->
        <view v-else class="bg-surface-muted rounded-lg p-3 text-center py-4">
          <text class="text-xs text-fg-muted block mb-1">尚未生成 MCP Token</text>
          <text class="text-xs text-fg-subtle block">点击下方按钮即可一键签发接入凭证</text>
        </view>

        <!-- Token 操作按钮（卡片内一左一右并排） -->
        <view class="mt-3 pt-3 border-t border-line/50">
          <view v-if="activeTokenRecord || freshToken" class="grid grid-cols-2 gap-3">
            <view
              @tap="handleRevokeActiveToken"
              :class="loading ? 'opacity-60 pointer-events-none' : ''"
              class="w-full text-center py-2.5 bg-danger-soft text-danger rounded-xl font-medium text-sm active:opacity-80 cursor-pointer"
            >
              作废当前 Token
            </view>
            <view
              @tap="handleCreateOrRotateToken"
              :class="loading ? 'opacity-60 pointer-events-none' : 'active:opacity-90'"
              class="w-full text-center py-2.5 bg-brand text-white rounded-xl font-medium text-sm shadow-sm cursor-pointer"
            >
              {{ loading ? '处理中...' : '重新生成 Token' }}
            </view>
          </view>
          <view v-else>
            <view
              @tap="handleCreateOrRotateToken"
              :class="loading ? 'opacity-60 pointer-events-none' : 'active:opacity-90'"
              class="w-full text-center py-2.5 bg-brand text-white rounded-xl font-medium text-sm shadow-sm cursor-pointer"
            >
              {{ loading ? '生成中...' : '生成 Token' }}
            </view>
          </view>
        </view>
      </view>

      <!-- 快捷客户端配置 (JSON) -->
      <view class="bg-surface rounded-xl p-4 shadow-sm border border-line/60">
        <view class="flex items-center justify-between mb-2">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-file-code text-brand text-sm"></text>
            <text class="text-xs font-semibold text-fg-muted uppercase tracking-wider">客户端配置示例 (JSON)</text>
          </view>
          <view
            class="text-xs text-brand flex items-center gap-1 cursor-pointer active:opacity-75"
            @tap="handleCopyConfig"
          >
            <text class="i-lucide-copy text-xs"></text>
            <text>复制配置</text>
          </view>
        </view>

        <!-- JSON 代码展示区：保留缩进并支持换行与水平滚动 -->
        <view class="bg-surface-muted rounded-lg p-3 overflow-x-auto">
          <text class="text-xs font-mono text-fg leading-relaxed block whitespace-pre-wrap break-all select-all">{{ configJsonText }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, computed, onMounted } from 'vue'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../utils/modal'
import { useAuthStore } from '../../stores/auth'
import { mcpAPI } from '../../api'
import { FEATURE_KEYS } from '../../utils/constants'
import { safeNavigateBack } from '../../utils/index'

const MCP_SERVER_URL = 'https://mcp.ntrun.com/api/mcp'

const themeStore = useThemePage()
const authStore = useAuthStore()

// 功能开关已加载且未命中内测白名单时，直接给出内测提示，避免操作后才报错
const betaBlocked = computed(() => {
  return authStore.featuresLoaded && !authStore.hasFeature(FEATURE_KEYS.BETA_MCP)
})

const pageLoading = ref(false)
const loading = ref(false)
const freshToken = ref('')
const loadFailed = ref(false)
const showTokenPlain = ref(false)
const tokenList = ref([])
const activeTokenRecord = computed(() => tokenList.value[0])

// Token 显示脱敏控制
const displayToken = computed(() => {
  if (!freshToken.value) return '••••••••••••••••'
  if (showTokenPlain.value) return freshToken.value
  if (freshToken.value.length <= 16) return '••••••••••••••••'
  return `${freshToken.value.slice(0, 8)}••••••••••••••••${freshToken.value.slice(-6)}`
})

// 仅复制时组装含完整凭证的配置，展示区跟随隐藏开关。
const buildConfig = (tokenVal) => {
  return JSON.stringify(
    {
      mcpServers: {
        'jxust-yqlx': {
          url: MCP_SERVER_URL,
          headers: {
            Authorization: `Bearer ${tokenVal}`
          }
        }
      }
    },
    null,
    2
  )
}

const configJsonText = computed(() =>
  buildConfig(freshToken.value ? displayToken.value : '<YOUR_MCP_TOKEN>')
)

// 复制文字工具
const copyText = (data, title = '内容') => {
  if (!data) return
  Taro.setClipboardData({
    data,
    success: () => {
      Taro.showToast({
        title: `${title}已复制`,
        icon: 'success'
      })
    }
  })
}

// 复制客户端配置
const handleCopyConfig = () => {
  if (!freshToken.value) {
    copyText(configJsonText.value, '配置模板')
    Taro.showToast({
      title: activeTokenRecord.value
        ? '已复制配置模板，请填入你的 Token'
        : '已复制配置模板，请先生成 Token',
      icon: 'none',
      duration: 2500
    })
    return
  }
  copyText(buildConfig(freshToken.value), '客户端配置')
}

// 格式化 ID 简写
const formatShortId = (id) => {
  if (!id) return ''
  if (id.length <= 10) return id
  return `${id.slice(0, 6)}...${id.slice(-4)}`
}

// 登录跳转
const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

// 返回上一页
const goBack = () => {
  safeNavigateBack('/pages/profile/index', true)
}

const loadTokens = async () => {
  if (!authStore.isLoggedIn || pageLoading.value) return
  pageLoading.value = true
  loadFailed.value = false
  try {
    await authStore.fetchFeatures()
    if (betaBlocked.value) return
    const list = await mcpAPI.getTokens()
    if (!Array.isArray(list) || list.some(item => !item?.token_id)) {
      throw new Error('凭证列表格式异常')
    }
    tokenList.value = list
  } catch {
    loadFailed.value = true
  } finally {
    pageLoading.value = false
  }
}

const handleCreateOrRotateToken = async () => {
  if (loading.value || pageLoading.value || loadFailed.value) return
  if (!authStore.requireAuth()) return
  loading.value = true
  try {
    if (activeTokenRecord.value) {
      const { confirm } = await showNativeModal({
        title: '轮转 Token 确认',
        content: '重新生成后，旧 Token 将立即失效，使用旧 Token 的 AI 客户端需更新配置。确定继续吗？',
        confirmText: '确认轮转'
      })
      if (!confirm) return
    }

    // 后端负责原子轮转，直接保留签发返回的 ID，作废时无需再次查询列表。
    const res = await mcpAPI.createToken({ name: 'MCP' })
    if (!res?.token || !res.token_id) {
      throw new Error('生成 Token 响应异常')
    }
    showTokenPlain.value = false
    freshToken.value = res.token
    tokenList.value = [{ token_id: res.token_id, name: res.name }]
    Taro.showToast({ title: 'Token 已生成', icon: 'success' })
  } catch (err) {
    Taro.showToast({ title: err?.statusMessage || err?.message || '操作失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const handleRevokeActiveToken = async () => {
  if (loading.value || !activeTokenRecord.value) return
  loading.value = true
  try {
    const { confirm } = await showNativeModal({
      title: '作废确认',
      content: '确定要作废当前 MCP Token 吗？作废后相关 AI 客户端将无法继续调用 MCP。',
      destructive: true,
      confirmText: '确认作废'
    })
    if (!confirm) return

    // 兼容历史上并发签发的多条凭证，逐条确认后移除，失败时保留剩余记录。
    while (activeTokenRecord.value) {
      await mcpAPI.revokeToken(activeTokenRecord.value.token_id)
      tokenList.value.shift()
      freshToken.value = ''
      showTokenPlain.value = false
    }
    Taro.showToast({ title: '已作废', icon: 'success' })
  } catch {
    Taro.showToast({ title: '作废失败，请重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}

onMounted(loadTokens)

Taro.useShareAppMessage(() => ({
  title: '江理一起来学 MCP 服务',
  path: '/pages/mcp/index'
}))
</script>

<style scoped></style>
