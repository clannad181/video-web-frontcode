<template>
  <div class="login-page">
    <div class="bg-decor" aria-hidden="true">
      <span class="bg-orb orb-pink"></span>
      <span class="bg-orb orb-peach"></span>
      <span class="bg-orb orb-lilac"></span>
      <span class="bg-ring"></span>
    </div>

    <div class="login-shell">
      <header class="login-nav">
        <div class="brand">
          <span class="brand-mark">
            <svg viewBox="0 0 32 32" width="18" height="18" aria-hidden="true">
              <path d="M12 9L23 16L12 23V9Z" fill="#fff" />
            </svg>
          </span>
          <span class="brand-name">VideoHub</span>
        </div>
        <button class="home-link" type="button" @click="router.push('/')">
          <van-icon name="arrow-left" size="13" />
          <span>返回首页</span>
        </button>
      </header>

      <main class="login-main">
        <section class="login-hero">
          <div class="hero-mark">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
              <path d="M12 9L23 16L12 23V9Z" fill="#fff" />
            </svg>
            <span class="spark spark-1"></span>
            <span class="spark spark-2"></span>
          </div>
          <h1>欢迎回来</h1>
          <p>登录后，继续发现你的热爱</p>
        </section>

        <section class="login-card">
          <div class="login-switch" role="tablist" aria-label="登录方式">
            <button
              type="button"
              class="switch-item"
              :class="{ active: loginType === 'password' }"
              role="tab"
              :aria-selected="loginType === 'password'"
              @click="loginType = 'password'"
            >
              <van-icon name="user-o" size="14" />
              <span>账号登录</span>
            </button>
            <button
              type="button"
              class="switch-item"
              :class="{ active: loginType === 'email' }"
              role="tab"
              :aria-selected="loginType === 'email'"
              @click="loginType = 'email'"
            >
              <van-icon name="envelop-o" size="14" />
              <span>邮箱登录</span>
            </button>
          </div>

          <form class="login-form" @submit.prevent="handleLogin">
            <transition name="field-swap" mode="out-in">
              <!-- 账号登录 -->
              <div v-if="loginType === 'password'" key="password" class="field-list">
                <van-field
                  v-model="form.username"
                  class="login-field"
                  placeholder="请输入账号"
                  left-icon="user-o"
                  autocomplete="username"
                  aria-label="账号"
                />
                <van-field
                  v-model="form.password"
                  class="login-field"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="请输入密码"
                  left-icon="lock"
                  :right-icon="showPassword ? 'eye-o' : 'closed-eye'"
                  autocomplete="current-password"
                  aria-label="密码"
                  @click-right-icon="showPassword = !showPassword"
                />
                <van-field
                  v-model="form.captcha"
                  class="login-field"
                  placeholder="请输入验证码"
                  left-icon="shield-o"
                  autocomplete="off"
                  aria-label="验证码"
                >
                  <template #button>
                    <button
                      v-if="captchaImg"
                      type="button"
                      class="captcha-btn"
                      title="点击刷新验证码"
                      @click="refreshCaptcha"
                    >
                      <img :src="captchaImg" alt="验证码" />
                    </button>
                    <button v-else type="button" class="captcha-text" @click="refreshCaptcha">获取验证码</button>
                  </template>
                </van-field>
              </div>

              <!-- 邮箱登录 -->
              <div v-else key="email" class="field-list">
                <van-field
                  v-model="form.email"
                  class="login-field"
                  type="email"
                  placeholder="请输入邮箱"
                  left-icon="envelop-o"
                  autocomplete="email"
                  aria-label="邮箱"
                />
                <van-field
                  v-model="form.emailCaptcha"
                  class="login-field"
                  placeholder="请输入邮箱验证码"
                  left-icon="shield-o"
                  autocomplete="one-time-code"
                  aria-label="邮箱验证码"
                >
                  <template #button>
                    <button
                      type="button"
                      class="code-btn"
                      :class="{ counting: captchaCooldown > 0 }"
                      :disabled="captchaCooldown > 0"
                      @click="sendEmailCaptcha"
                    >{{ captchaCooldown > 0 ? `${captchaCooldown}s 后重发` : '发送验证码' }}</button>
                  </template>
                </van-field>
              </div>
            </transition>

            <div class="login-extra">
              <van-checkbox v-model="form.remember" icon-size="16px" checked-color="#FF6699">记住我</van-checkbox>
              <a class="forgot-link" href="javascript:;" @click="forgotPassword">忘记密码？</a>
            </div>

            <van-button
              class="login-btn"
              native-type="submit"
              type="primary"
              round
              block
              :loading="isLoading"
              loading-text="登录中..."
            >登 录</van-button>
          </form>

          <div class="login-foot">
            <span>还没有账号？</span>
            <router-link class="register-link" to="/register">立即注册</router-link>
          </div>
        </section>
      </main>

      <footer class="login-footer">VideoHub · 发现精彩，分享感动</footer>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { getClientCaptcha, clientLogin, getClientUserInfo } from '../api/auth'
import { useAuthStore } from '../stores/auth'
import md5 from 'md5'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loginType = ref('password')
const captchaImg = ref('')
const captchaKey = ref('')
const captchaCooldown = ref(0)
const isLoading = ref(false)
const showPassword = ref(false)
let cooldownTimer = null

const form = ref({
  username: '',
  password: '',
  captcha: '',
  email: '',
  emailCaptcha: '',
  remember: false
})

const forgotPassword = () => {
  showToast('忘记密码功能开发中，敬请期待')
}

const refreshCaptcha = async () => {
  try {
    const res = await getClientCaptcha({ captchaType: 'img_captcha', email: form.value.username || 'test@example.com' })
    if (res) {
      captchaImg.value = res.captcha || (res.img ? (res.img.startsWith('data:') ? res.img : `data:image/png;base64,${res.img}`) : '')
      captchaKey.value = res.key || ''
    }
  } catch (e) {
    console.error('获取验证码失败:', e)
  }
}

const sendEmailCaptcha = async () => {
  if (!form.value.email) return showToast('请输入邮箱')
  try {
    await getClientCaptcha({ captchaType: 'email_captcha', email: form.value.email })
    showToast('验证码已发送')
    captchaCooldown.value = 60
    cooldownTimer = setInterval(() => {
      captchaCooldown.value--
      if (captchaCooldown.value <= 0) clearInterval(cooldownTimer)
    }, 1000)
  } catch (e) {
    showToast('发送验证码失败')
  }
}

const handleLogin = async () => {
  if (isLoading.value) return
  try {
    let loginData = {}
    if (loginType.value === 'password') {
      if (!form.value.username || !form.value.password || !form.value.captcha) return showToast('请填写完整信息')
      loginData = { username: form.value.username, password: md5(form.value.password), key: captchaKey.value, captcha: form.value.captcha, loginType: 'img_captcha' }
    } else {
      if (!form.value.email || !form.value.emailCaptcha) return showToast('请填写完整信息')
      loginData = { email: form.value.email, captcha: form.value.emailCaptcha, loginType: 'email_captcha' }
    }
    isLoading.value = true
    const res = await clientLogin(loginData)
    if (res) {
      // 先存 token，后续 getClientUserInfo 的请求拦截器才能带上新 token
      authStore.login(res.accessToken, res.refreshToken)
      try {
        const userInfo = await getClientUserInfo()
        if (userInfo) authStore.setUser(userInfo)
      } catch {}
      showToast('登录成功')
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      const target = redirect.startsWith('/') && !redirect.startsWith('/login') ? redirect : '/'
      router.replace(target)
    }
  } catch (e) {
    showToast(e.message || '登录失败')
    refreshCaptcha()
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  refreshCaptcha()
})

onUnmounted(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  overflow: hidden;
  background:
    radial-gradient(120% 80% at 8% -12%, #FFDCE8 0%, rgba(255, 220, 232, 0) 55%),
    radial-gradient(90% 70% at 102% 2%, #FFE7D8 0%, rgba(255, 231, 216, 0) 52%),
    radial-gradient(90% 70% at 50% 112%, #F0E4FF 0%, rgba(240, 228, 255, 0) 58%),
    linear-gradient(180deg, #FFF8FA 0%, #FFF4F7 46%, #FCF7FF 100%);
}

/* ---------- 背景氛围 ---------- */
.bg-decor {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(44px);
}

.orb-pink {
  top: -80px;
  left: -96px;
  width: 260px;
  height: 260px;
  background: rgba(255, 102, 153, 0.32);
  animation: float-a 14s ease-in-out infinite alternate;
}

.orb-peach {
  top: 16%;
  right: -90px;
  width: 230px;
  height: 230px;
  background: rgba(255, 153, 102, 0.28);
  animation: float-b 18s ease-in-out infinite alternate;
}

.orb-lilac {
  bottom: -140px;
  left: -70px;
  width: 300px;
  height: 300px;
  background: rgba(167, 139, 250, 0.2);
  animation: float-a 20s ease-in-out infinite alternate-reverse;
}

.bg-ring {
  position: absolute;
  right: -70px;
  bottom: 14%;
  width: 180px;
  height: 180px;
  border: 1px solid rgba(255, 102, 153, 0.18);
  border-radius: 50%;
}

/* ---------- 页面骨架 ---------- */
.login-shell {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: var(--app-max-w);
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  padding: calc(14px + var(--sat)) 18px calc(16px + var(--sab));
}

.login-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: linear-gradient(135deg, #FF8CB0 0%, #FF5C8A 100%);
  box-shadow: 0 6px 14px -6px rgba(255, 102, 153, 0.65);
}

.brand-name {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.2px;
  color: var(--text1);
}

.home-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 11px;
  border: 1px solid rgba(255, 255, 255, 0.9);
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.65);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: var(--text2);
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.home-link:active {
  background: #fff;
  color: var(--brand_pink);
}

.login-main {
  width: 100%;
  margin: auto 0;
  padding: 18px 0 10px;
}

/* ---------- 品牌区 ---------- */
.login-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0 24px;
  text-align: center;
  animation: rise 0.55s cubic-bezier(0.22, 0.8, 0.36, 1) both;
}

.hero-mark {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 20px;
  background: linear-gradient(140deg, #FF9BB8 0%, #FF6699 52%, #FF5C8A 100%);
  box-shadow:
    0 18px 34px -14px rgba(255, 102, 153, 0.75),
    inset 0 1px 0 rgba(255, 255, 255, 0.45);
}

.spark {
  position: absolute;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.9);
}

.spark-1 {
  top: -6px;
  right: -12px;
  width: 5px;
  height: 5px;
  opacity: 0.9;
}

.spark-2 {
  bottom: 4px;
  left: -16px;
  width: 3px;
  height: 3px;
  opacity: 0.7;
}

.login-hero h1 {
  margin-top: 18px;
  font-size: clamp(25px, 6.4vw, 30px);
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #1D1E22;
}

.login-hero p {
  margin-top: 6px;
  font-size: 13px;
  letter-spacing: 0.2px;
  color: var(--text2);
}

/* ---------- 登录卡片 ---------- */
.login-card {
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  padding: 20px 18px 18px;
  border: 1px solid rgba(255, 255, 255, 0.95);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  box-shadow:
    0 28px 60px -30px rgba(255, 102, 153, 0.45),
    0 8px 24px -18px rgba(24, 25, 28, 0.18),
    inset 0 1px 0 #fff;
  animation: rise 0.6s 0.06s cubic-bezier(0.22, 0.8, 0.36, 1) both;
}

/* 登录方式切换 */
.login-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 15px;
  background: rgba(243, 244, 246, 0.9);
}

.switch-item {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--text2);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s, background 0.2s, box-shadow 0.2s, transform 0.2s;
}

.switch-item.active {
  background: #fff;
  color: var(--brand_pink);
  box-shadow:
    0 4px 12px -4px rgba(24, 25, 28, 0.12),
    0 1px 2px rgba(24, 25, 28, 0.04);
}

.switch-item:active {
  transform: scale(0.98);
}

/* ---------- 表单 ---------- */
.login-form {
  margin-top: 16px;
}

.field-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.login-field {
  display: flex;
  align-items: center;
  height: 50px;
  padding: 0 14px !important;
  border: 1px solid transparent;
  border-radius: 14px;
  background: #F7F8FA;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
}

.login-field::after {
  display: none;
}

.login-field:focus-within {
  border-color: rgba(255, 102, 153, 0.45);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(255, 102, 153, 0.1);
}

.login-field :deep(.van-field__left-icon) {
  margin-right: 8px;
  color: var(--brand_pink);
  font-size: 17px;
}

.login-field :deep(.van-field__right-icon) {
  margin-left: 6px;
  padding: 4px;
  color: var(--text3);
  font-size: 16px;
}

.login-field :deep(.van-field__control) {
  font-size: 14px;
  color: var(--text1);
}

.login-field :deep(.van-field__control::placeholder) {
  color: var(--text4);
}

.captcha-btn {
  display: block;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: none;
  overflow: hidden;
  cursor: pointer;
}

.captcha-btn img {
  width: 92px;
  height: 36px;
  border: 1px solid var(--line_regular);
  border-radius: 10px;
  object-fit: cover;
}

.captcha-btn:active {
  opacity: 0.8;
}

.captcha-text {
  padding: 0;
  border: 0;
  background: none;
  color: var(--brand_pink);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.code-btn {
  height: 30px;
  padding: 0 12px;
  border: 1px solid rgba(255, 102, 153, 0.35);
  border-radius: 15px;
  background: rgba(255, 102, 153, 0.06);
  color: var(--brand_pink);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, border-color 0.2s;
}

.code-btn:active {
  background: rgba(255, 102, 153, 0.14);
}

.code-btn.counting {
  border-color: var(--line_regular);
  background: #F6F7F8;
  color: var(--text3);
  cursor: default;
}

.login-extra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 2px 16px;
}

.login-extra :deep(.van-checkbox__label) {
  font-size: 12px;
  color: var(--text2);
}

.forgot-link {
  font-size: 12px;
  color: var(--text3);
  transition: color 0.2s;
}

.forgot-link:active {
  color: var(--brand_pink);
}

.login-btn {
  height: 50px;
  border: none;
  background: linear-gradient(135deg, #FF8FB2 0%, #FF6699 48%, #FF5C8A 100%);
  box-shadow:
    0 16px 30px -14px rgba(255, 102, 153, 0.8),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
  transition: transform 0.15s, box-shadow 0.15s, filter 0.15s;
}

.login-btn:active {
  transform: translateY(1px);
  filter: brightness(0.98);
  box-shadow: 0 8px 18px -12px rgba(255, 102, 153, 0.8);
}

.login-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin-top: 16px;
  font-size: 12px;
  color: var(--text3);
}

.register-link {
  color: var(--brand_pink);
  font-weight: 600;
}

.register-link:active {
  opacity: 0.7;
}

.login-footer {
  padding-top: 18px;
  text-align: center;
  font-size: 10.5px;
  letter-spacing: 0.5px;
  color: rgba(148, 153, 160, 0.75);
}

/* ---------- 切换动画 ---------- */
.field-swap-enter-active,
.field-swap-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.field-swap-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.field-swap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes float-a {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(14px, 18px, 0);
  }
}

@keyframes float-b {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-16px, 12px, 0);
  }
}

/* ---------- 响应式 ---------- */
@media (min-width: 560px) {
  .login-main {
    padding: 24px 0 16px;
  }

  .login-hero {
    padding-bottom: 30px;
  }

  .login-card {
    max-width: 420px;
    padding: 24px 22px 22px;
  }
}

@media (max-width: 359px) {
  .login-shell {
    padding-right: 14px;
    padding-left: 14px;
  }

  .login-main {
    padding-top: 12px;
  }

  .login-hero {
    padding-bottom: 18px;
  }

  .hero-mark {
    width: 58px;
    height: 58px;
    border-radius: 18px;
  }

  .login-hero h1 {
    margin-top: 14px;
    font-size: 24px;
  }

  .login-card {
    padding: 16px 14px;
    border-radius: 20px;
  }

  .login-switch {
    border-radius: 13px;
  }

  .switch-item {
    height: 36px;
    font-size: 12px;
  }

  .login-field {
    height: 46px;
  }

  .login-btn {
    height: 46px;
    font-size: 15px;
  }
}

@media (max-height: 700px) {
  .login-main {
    padding-top: 10px;
  }

  .login-hero {
    padding: 4px 0 16px;
  }

  .hero-mark {
    width: 56px;
    height: 56px;
    border-radius: 18px;
  }

  .login-hero h1 {
    margin-top: 12px;
    font-size: 24px;
  }

  .login-card {
    padding-top: 16px;
    padding-bottom: 14px;
  }

  .login-footer {
    padding-top: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-hero,
  .login-card,
  .bg-orb {
    animation: none;
  }
}
</style>
