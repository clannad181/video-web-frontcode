<template>
  <div class="register-page">
    <div class="bg-decor" aria-hidden="true">
      <span class="bg-orb orb-pink"></span>
      <span class="bg-orb orb-peach"></span>
      <span class="bg-orb orb-lilac"></span>
      <span class="bg-ring"></span>
    </div>

    <div class="register-shell">
      <header class="register-nav">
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

      <main class="register-main">
        <section class="register-hero">
          <div class="hero-mark">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
              <path d="M12 9L23 16L12 23V9Z" fill="#fff" />
            </svg>
            <span class="spark spark-1"></span>
            <span class="spark spark-2"></span>
          </div>
          <h1>创建账号</h1>
          <p>加入 VideoHub，开始分享你的热爱</p>
        </section>

        <section class="register-card">
          <form class="register-form" @submit.prevent="handleRegister">
            <div class="field-list">
              <van-field
                v-model="form.username"
                class="register-field"
                placeholder="请输入账号"
                left-icon="user-o"
                autocomplete="username"
                aria-label="账号"
              />
              <van-field
                v-model="form.nickname"
                class="register-field"
                placeholder="请输入昵称"
                left-icon="smile-o"
                autocomplete="nickname"
                aria-label="昵称"
              />
              <van-field
                v-model="form.email"
                class="register-field"
                type="email"
                placeholder="请输入邮箱"
                left-icon="envelop-o"
                autocomplete="email"
                aria-label="邮箱"
              />
              <van-field
                v-model="form.captcha"
                class="register-field"
                placeholder="请输入邮箱验证码"
                left-icon="shield-o"
                autocomplete="one-time-code"
                aria-label="邮箱验证码"
              >
                <template #button>
                  <button
                    type="button"
                    class="code-btn"
                    :class="{ counting: captchaCountdown > 0 }"
                    :disabled="captchaCountdown > 0"
                    @click="handleSendCaptcha"
                  >{{ captchaCountdown > 0 ? `${captchaCountdown}s 后重发` : '发送验证码' }}</button>
                </template>
              </van-field>
              <van-field
                v-model="form.password"
                class="register-field"
                :type="showPassword ? 'text' : 'password'"
                placeholder="请输入密码"
                left-icon="lock"
                :right-icon="showPassword ? 'eye-o' : 'closed-eye'"
                autocomplete="new-password"
                aria-label="密码"
                @click-right-icon="showPassword = !showPassword"
              />
              <van-field
                v-model="form.confirmPassword"
                class="register-field"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="请确认密码"
                left-icon="lock"
                :right-icon="showConfirmPassword ? 'eye-o' : 'closed-eye'"
                autocomplete="new-password"
                aria-label="确认密码"
                @click-right-icon="showConfirmPassword = !showConfirmPassword"
              />
            </div>

            <p v-if="passwordMismatch" class="field-hint">两次输入的密码不一致</p>

            <div class="register-tip">
              <van-icon name="shield-o" size="13" />
              <span>注册后可同步收藏、历史与投稿</span>
            </div>

            <van-button
              class="register-btn"
              native-type="submit"
              type="primary"
              round
              block
              :loading="isLoading"
              loading-text="注册中..."
              :disabled="!isFormValid"
            >注 册</van-button>
          </form>

          <div class="register-foot">
            <span>已有账号？</span>
            <router-link class="login-link" :to="{ path: '/login', query: $route.query }">直接登录</router-link>
          </div>
        </section>
      </main>

      <footer class="register-footer">VideoHub · 发现精彩，分享感动</footer>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast } from 'vant'
import { clientRegister, getClientUserInfo, sendRegisterCaptcha } from '../api/auth'
import { useAuthStore } from '../stores/auth'
import md5 from 'md5'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const isLoading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)

const form = ref({
  username: '',
  nickname: '',
  email: '',
  password: '',
  confirmPassword: '',
  captcha: ''
})

const captchaKey = ref('')
const captchaCountdown = ref(0)
const captchaTimer = ref(null)

const isFormValid = computed(() => {
  return form.value.username &&
    form.value.nickname &&
    form.value.email &&
    form.value.password &&
    form.value.confirmPassword &&
    form.value.captcha &&
    captchaKey.value &&
    form.value.password === form.value.confirmPassword
})

const passwordMismatch = computed(() => {
  return !!form.value.confirmPassword && form.value.password !== form.value.confirmPassword
})

const handleRegister = async () => {
  if (isLoading.value || !isFormValid.value) return

  if (form.value.password !== form.value.confirmPassword) {
    return showToast('两次输入的密码不一致')
  }

  try {
    isLoading.value = true
    const res = await clientRegister({
      userName: form.value.username,
      nikeName: form.value.nickname,
      email: form.value.email,
      password: md5(form.value.password),
      key: captchaKey.value,
      captcha: form.value.captcha
    })
    if (res && res.accessToken) {
      // 先存 token，再拉用户信息，保证请求携带新 token
      authStore.login(res.accessToken, res.refreshToken)
      try {
        const userInfo = await getClientUserInfo()
        if (userInfo) authStore.setUser(userInfo)
      } catch {}
      showToast('注册成功')
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      const target = redirect.startsWith('/') && !redirect.startsWith('/login') && !redirect.startsWith('/register') ? redirect : '/'
      router.replace(target)
    }
  } catch (e) {
    showToast(e.message || '注册失败')
  } finally {
    isLoading.value = false
  }
}

const handleSendCaptcha = async () => {
  if (!form.value.email) return showToast('请输入邮箱')
  if (captchaCountdown.value > 0) return

  try {
    const res = await sendRegisterCaptcha(form.value.email)
    if (res) {
      captchaKey.value = res.key || res
      captchaCountdown.value = 60
      showToast('验证码已发送到您的邮箱')
      captchaTimer.value = setInterval(() => {
        captchaCountdown.value--
        if (captchaCountdown.value <= 0) {
          clearInterval(captchaTimer.value)
          captchaTimer.value = null
        }
      }, 1000)
    }
  } catch (e) {
    showToast(e.message || '发送验证码失败')
  }
}

onUnmounted(() => {
  if (captchaTimer.value) clearInterval(captchaTimer.value)
})
</script>

<style scoped>
.register-page {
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
.register-shell {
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

.register-nav {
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

.register-main {
  width: 100%;
  margin: auto 0;
  padding: 18px 0 10px;
}

/* ---------- 品牌区 ---------- */
.register-hero {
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

.register-hero h1 {
  margin-top: 18px;
  font-size: clamp(25px, 6.4vw, 30px);
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #1D1E22;
}

.register-hero p {
  margin-top: 6px;
  font-size: 13px;
  letter-spacing: 0.2px;
  color: var(--text2);
}

/* ---------- 注册卡片 ---------- */
.register-card {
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

.field-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.register-field {
  display: flex;
  align-items: center;
  height: 50px;
  padding: 0 14px !important;
  border: 1px solid transparent;
  border-radius: 14px;
  background: #F7F8FA;
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
}

.register-field::after {
  display: none;
}

.register-field:focus-within {
  border-color: rgba(255, 102, 153, 0.45);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(255, 102, 153, 0.1);
}

.register-field :deep(.van-field__left-icon) {
  margin-right: 8px;
  color: var(--brand_pink);
  font-size: 17px;
}

.register-field :deep(.van-field__right-icon) {
  margin-left: 6px;
  padding: 4px;
  color: var(--text3);
  font-size: 16px;
}

.register-field :deep(.van-field__control) {
  font-size: 14px;
  color: var(--text1);
}

.register-field :deep(.van-field__control::placeholder) {
  color: var(--text4);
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

.field-hint {
  padding: 8px 4px 0;
  font-size: 11.5px;
  color: #EE0A24;
}

.register-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 12px 0 14px;
  font-size: 11.5px;
  color: var(--text3);
}

.register-btn {
  height: 50px;
  border: none;
  background: linear-gradient(135deg, #FF8FB2 0%, #FF6699 48%, #FF5C8A 100%);
  box-shadow:
    0 16px 30px -14px rgba(255, 102, 153, 0.8),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
  transition: transform 0.15s, box-shadow 0.15s, filter 0.15s, opacity 0.2s;
}

.register-btn:active {
  transform: translateY(1px);
  filter: brightness(0.98);
  box-shadow: 0 8px 18px -12px rgba(255, 102, 153, 0.8);
}

.register-btn:disabled {
  opacity: 0.45;
  box-shadow: none;
}

.register-foot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin-top: 16px;
  font-size: 12px;
  color: var(--text3);
}

.login-link {
  color: var(--brand_pink);
  font-weight: 600;
}

.login-link:active {
  opacity: 0.7;
}

.register-footer {
  padding-top: 18px;
  text-align: center;
  font-size: 10.5px;
  letter-spacing: 0.5px;
  color: rgba(148, 153, 160, 0.75);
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
  .register-main {
    padding: 24px 0 16px;
  }

  .register-hero {
    padding-bottom: 30px;
  }

  .register-card {
    max-width: 420px;
    padding: 24px 22px 22px;
  }
}

@media (max-width: 359px) {
  .register-shell {
    padding-right: 14px;
    padding-left: 14px;
  }

  .register-main {
    padding-top: 12px;
  }

  .register-hero {
    padding-bottom: 18px;
  }

  .hero-mark {
    width: 58px;
    height: 58px;
    border-radius: 18px;
  }

  .register-hero h1 {
    margin-top: 14px;
    font-size: 24px;
  }

  .register-card {
    padding: 16px 14px;
    border-radius: 20px;
  }

  .register-field {
    height: 46px;
  }

  .register-btn {
    height: 46px;
    font-size: 15px;
  }
}

@media (max-height: 700px) {
  .register-main {
    padding-top: 10px;
  }

  .register-hero {
    padding: 4px 0 16px;
  }

  .hero-mark {
    width: 56px;
    height: 56px;
    border-radius: 18px;
  }

  .register-hero h1 {
    margin-top: 12px;
    font-size: 24px;
  }

  .register-card {
    padding-top: 16px;
    padding-bottom: 14px;
  }

  .register-footer {
    padding-top: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .register-hero,
  .register-card,
  .bg-orb {
    animation: none;
  }
}
</style>
