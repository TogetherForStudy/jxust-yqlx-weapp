<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view
    class="min-h-screen bg-page text-fg px-4 pt-4 box-border"
    :class="[themeStore.rootClass]"
    :style="{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }"
  >
    <!-- 未登录状态 -->
    <view v-if="!authStore.isLoggedIn" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
      <view class="w-14 h-14 rounded-2xl bg-surface-muted flex items-center justify-center mx-auto mb-3">
        <text class="i-lucide-bot text-fg-subtle text-3xl"></text>
      </view>
      <text class="text-base font-medium text-fg block mb-1">登录后管理 MCP 凭证</text>
      <text class="text-xs text-fg-subtle block mb-5">登录即可管理你的 MCP 接入凭证</text>
      <view
        @tap="goToLogin"
        class="inline-flex items-center justify-center px-6 h-10 bg-brand text-white rounded-xl text-sm font-medium active:opacity-85"
      >
        立即登录
      </view>
    </view>

    <!-- 初始加载中 -->
    <view v-else-if="pageLoading" class="flex flex-col items-center justify-center py-20 gap-3">
      <text class="i-lucide-loader-circle text-brand text-3xl animate-spin"></text>
      <text class="text-sm text-fg-muted">正在加载 MCP 配置...</text>
    </view>

    <!-- 内测未开放 -->
    <view v-else-if="betaBlocked" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
      <view class="w-14 h-14 rounded-2xl bg-brand-soft flex items-center justify-center mx-auto mb-3">
        <text class="i-lucide-flask-conical text-brand text-3xl"></text>
      </view>
      <view class="flex items-center justify-center gap-2 mb-1">
        <text class="text-lg font-semibold text-fg">MCP 内测中</text>
        <text class="text-xs px-2 py-0.5 rounded-full bg-brand-soft text-brand font-medium">内测</text>
      </view>
      <text class="text-sm text-fg-muted block mb-6 leading-relaxed">
        该功能当前仅对内测白名单开放，你的账号暂未开通
      </text>
      <view
        @tap="goBack"
        class="inline-flex items-center justify-center px-6 h-10 bg-surface-muted text-fg rounded-xl text-sm font-medium active:opacity-80"
      >
        返回
      </view>
    </view>

    <!-- 加载失败 -->
    <view v-else-if="loadFailed" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
      <view class="w-14 h-14 rounded-2xl bg-surface-muted flex items-center justify-center mx-auto mb-3">
        <text class="i-lucide-wifi-off text-fg-subtle text-2xl"></text>
      </view>
      <text class="text-base font-medium text-fg block mb-1">无法获取当前凭证</text>
      <text class="text-xs text-fg-muted block mb-5">请检查网络后重试</text>
      <view
        class="inline-flex items-center justify-center px-6 h-10 rounded-xl bg-brand-soft text-brand text-sm font-medium active:opacity-75"
        @tap="loadTokens"
      >
        重新加载
      </view>
    </view>

    <!-- 正常展示区 -->
    <view v-else class="flex flex-col gap-4">
      <!-- 服务概览卡片 -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-3">
        <view class="flex items-center gap-3">
          <view class="w-10 h-10 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <text class="i-lucide-bot w-5 h-5"></text>
          </view>
          <view class="min-w-0 flex-1">
            <view class="flex items-center gap-2">
              <text class="font-semibold text-fg text-base truncate">Model Context Protocol</text>
            </view>
            <text class="text-xs text-fg-subtle block mt-0.5">Streamable HTTP · 个人校园数据接入</text>
          </view>
        </view>

        <text class="text-xs text-fg-muted leading-relaxed block">
          将你的校园工具接入 AI 客户端，直接对话查询常用信息：
        </text>

        <view class="flex flex-wrap gap-1.5">
          <text
            v-for="cap in CAPABILITIES"
            :key="cap"
            class="px-2.5 py-1 rounded-lg bg-surface-muted text-fg-muted text-xs"
          >
            {{ cap }}
          </text>
        </view>
      </view>

      <!-- 接入凭证主卡（服务地址 + Token） -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-4">
        <!-- 服务地址 -->
        <view class="flex flex-col gap-2">
          <view class="flex items-center justify-between gap-2">
            <text class="text-base font-semibold text-fg">服务地址</text>
            <text class="text-xs text-fg-subtle">点击复制</text>
          </view>
          <view
            class="bg-surface-muted rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 active:opacity-80"
            @tap="copyText(MCP_SERVER_URL, '服务地址')"
          >
            <text class="text-xs text-fg font-mono truncate flex-1 min-w-0">{{ MCP_SERVER_URL }}</text>
            <view class="shrink-0 px-2.5 py-1 rounded-lg bg-surface text-brand text-xs font-medium flex items-center gap-1 shadow-xs">
              <text class="i-lucide-copy w-3.5 h-3.5"></text>
              <text class="leading-none">复制</text>
            </view>
          </view>
        </view>

        <view class="h-[1px] bg-line"></view>

        <!-- Token 凭证 -->
        <view class="flex flex-col gap-2.5">
          <view class="flex items-center justify-between gap-2">
            <text class="text-base font-semibold text-fg">访问令牌 (Token)</text>
            <view v-if="freshToken" class="flex items-center gap-1.5">
              <text class="w-1.5 h-1.5 rounded-full bg-warning"></text>
              <text class="text-xs text-warning font-medium">请立即保存</text>
            </view>
            <view v-else-if="activeTokenRecord" class="flex items-center gap-1.5">
              <text class="w-1.5 h-1.5 rounded-full bg-success"></text>
              <text class="text-xs text-success font-medium">已生效</text>
            </view>
            <text v-else class="text-xs text-fg-subtle">未生成</text>
          </view>

          <!-- 状态 1：刚签发的明文 Token -->
          <template v-if="freshToken">
            <view class="bg-brand-soft rounded-xl p-3 flex flex-col gap-2.5">
              <view class="flex items-center justify-between gap-2">
                <text class="text-xs text-fg font-mono break-all flex-1 min-w-0 leading-relaxed">
                  {{ displayToken }}
                </text>
              </view>
              <view class="flex items-center justify-between gap-2 pt-2 border-t border-line">
                <view
                  class="flex items-center gap-1 text-xs text-fg-muted py-0.5 active:opacity-70"
                  @tap="showTokenPlain = !showTokenPlain"
                >
                  <text :class="showTokenPlain ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="w-3.5 h-3.5"></text>
                  <text>{{ showTokenPlain ? '隐藏明文' : '显示明文' }}</text>
                </view>
                <view
                  class="px-3 py-1 rounded-lg bg-brand text-white text-xs font-medium flex items-center gap-1 active:opacity-85"
                  @tap="copyText(freshToken, 'MCP Token')"
                >
                  <text class="i-lucide-copy w-3.5 h-3.5"></text>
                  <text class="leading-none">复制 Token</text>
                </view>
              </view>
            </view>
            <view class="flex items-start gap-1.5">
              <text class="i-lucide-info text-brand w-3.5 h-3.5 mt-0.5 shrink-0"></text>
              <text class="text-xs text-fg-subtle leading-relaxed">
                完整 Token 离开本页后将无法再次查看，请及时复制保存（永久有效）。
              </text>
            </view>
          </template>

          <!-- 状态 2：已有生效中的历史 Token -->
          <view v-else-if="activeTokenRecord" class="bg-surface-muted rounded-xl p-3 flex flex-col gap-2">
            <view class="flex items-center justify-between gap-2">
              <text class="text-xs text-fg-muted">凭证 ID</text>
              <text class="text-xs text-fg font-mono tabular-nums">{{ formatShortId(activeTokenRecord.token_id) }}</text>
            </view>
            <view class="flex items-center justify-between gap-2">
              <text class="text-xs text-fg-muted">有效期</text>
              <text class="text-xs text-success font-medium">永久有效</text>
            </view>
            <text class="text-xs text-fg-subtle leading-relaxed pt-2 border-t border-line block">
              服务端仅保存令牌哈希，若忘记原 Token 或需更换设备，可重新生成。
            </text>
          </view>

          <!-- 状态 3：未生成 -->
          <view v-else class="bg-surface-muted rounded-xl px-4 py-5 text-center flex flex-col items-center gap-1">
            <text class="text-sm font-medium text-fg">尚未生成访问令牌</text>
            <text class="text-xs text-fg-subtle">点击下方按钮一键签发专属接入凭证</text>
          </view>

          <!-- 操作按钮 -->
          <view v-if="activeTokenRecord || freshToken" class="grid grid-cols-2 gap-2.5 pt-1">
            <view
              @tap="handleRevokeActiveToken"
              :class="loading ? 'opacity-60 pointer-events-none' : 'active:opacity-80'"
              class="h-10 rounded-xl bg-danger-soft text-danger font-medium text-sm flex items-center justify-center gap-1.5"
            >
              <text class="i-lucide-trash-2 w-4 h-4"></text>
              <text class="leading-none">作废令牌</text>
            </view>
            <view
              @tap="handleCreateOrRotateToken"
              :class="loading ? 'opacity-60 pointer-events-none' : 'active:opacity-85'"
              class="h-10 rounded-xl bg-brand text-white font-medium text-sm flex items-center justify-center gap-1.5"
            >
              <text v-if="loading" class="i-lucide-loader-circle w-4 h-4 animate-spin"></text>
              <text v-else class="i-lucide-refresh-cw w-4 h-4"></text>
              <text class="leading-none">{{ loading ? '处理中...' : '重新生成' }}</text>
            </view>
          </view>
          <view v-else class="pt-1">
            <view
              @tap="handleCreateOrRotateToken"
              :class="loading ? 'opacity-60 pointer-events-none' : 'active:opacity-85'"
              class="h-10 rounded-xl bg-brand text-white font-medium text-sm flex items-center justify-center gap-1.5"
            >
              <text v-if="loading" class="i-lucide-loader-circle w-4 h-4 animate-spin"></text>
              <text v-else class="i-lucide-key-round w-4 h-4"></text>
              <text class="leading-none">{{ loading ? '生成中...' : '生成 Token' }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 客户端配置 (JSON) -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-2.5">
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5">
            <text class="text-base font-semibold text-fg">客户端配置</text>
            <text class="text-xs px-1.5 py-0.5 rounded bg-surface-muted text-fg-subtle font-mono">JSON</text>
          </view>
          <view
            class="px-2.5 py-1 rounded-lg bg-brand-soft text-brand text-xs font-medium flex items-center gap-1 active:opacity-75"
            @tap="handleCopyConfig"
          >
            <text class="i-lucide-copy w-3.5 h-3.5"></text>
            <text class="leading-none">{{ freshToken ? '复制完整配置' : '复制配置模板' }}</text>
          </view>
        </view>

        <!-- 横向滚动代码区：逐行渲染 + space="nbsp" 保证缩进严丝合缝，不把 URL 和 Token 断词 -->
        <scroll-view
          :scroll-x="true"
          :enhanced="true"
          :show-scrollbar="false"
          class="bg-surface-muted rounded-xl w-full"
        >
          <view class="p-3 pr-5 inline-flex flex-col min-w-full box-border">
            <view
              v-for="(line, idx) in configJsonLines"
              :key="idx"
              class="mcp-code-line"
            >
              <text space="nbsp" class="mcp-code-text text-xs text-fg">{{ line }}</text>
            </view>
          </view>
        </scroll-view>

        <text class="text-xs text-fg-subtle leading-relaxed block">
          发送给 Agent 帮你配置
        </text>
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
const CAPABILITIES = ['课表查询', '空教室', '挂科率', '学习清单', '倒数日', '资料库', '校园通知']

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
  return `${freshToken.value.slice(0, 8)}••••••••••••${freshToken.value.slice(-6)}`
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

const configJsonLines = computed(() => configJsonText.value.split('\n'))

// 复制文字工具
const copyText = (data, title = '内容', options = {}) => {
  if (!data) return
  const { toastTitle = `${title}已复制`, icon = 'success', duration = 1500 } = options
  Taro.setClipboardData({
    data,
    success: () => {
      Taro.showToast({
        title: toastTitle,
        icon,
        duration
      })
    }
  })
}

// 复制客户端配置
const handleCopyConfig = () => {
  if (!freshToken.value) {
    copyText(configJsonText.value, '配置模板', {
      toastTitle: activeTokenRecord.value
        ? '已复制配置模板，请填入你的 Token'
        : '已复制配置模板，请先生成 Token',
      icon: 'none',
      duration: 2500
    })
    return
  }
  copyText(buildConfig(freshToken.value), '完整配置')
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
        title: '重新生成确认',
        content: '重新生成后，旧 Token 将立即失效，已配置的 AI 客户端需同步更新。确定继续吗？',
        confirmText: '重新生成'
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
      title: '作废令牌',
      content: '作废后已接入的 AI 客户端将无法继续调用 MCP 服务，确定继续吗？',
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

<style>
.mcp-code-line {
  white-space: nowrap;
  line-height: 1.65;
}

.mcp-code-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  white-space: pre;
}
</style>
