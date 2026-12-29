// 仅替换微信运行时和外部服务，保留真实 Pinia、Vue 生命周期和上报队列。
export default {}
export const auth = { initAuth() {}, userId: 7, userClass: 'sample', isLoggedIn: true }
export const useAuthStore = () => auth
export const courseTableAPI = {}
export const imageSignAPI = {}
export const configAPI = {}
export const dictionaryAPI = {}
export const courseTableCache = {}
export const useNotificationStore = () => ({})
export const useStudyTaskStore = () => ({})
export const useCountdownStore = () => ({})
export const resetHomeRequests = () => {}
export const homeTTL = {}
export const removeHomeCache = () => {}
export const safeNavigateBack = () => {}
export const questionsAPI = {}
export const materialAPI = {}
export const failRateAPI = {}
export const useDidShow = () => {}
