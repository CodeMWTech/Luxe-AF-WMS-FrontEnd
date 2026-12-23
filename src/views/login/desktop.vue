<template>
  <div class="login" :class="{ 'is-festive': introRevealed }">
    <video
      ref="videoRef"
      class="login-video"
      :src="loginVideoUrl"
      autoplay
      muted
      playsinline
      preload="auto"
      aria-hidden="true"
      @loadedmetadata="onVideoMeta"
      @timeupdate="onVideoTimeUpdate"
      @ended="onVideoEnded"
    />
    <div class="login-fallback" aria-hidden="true" />
    <div class="login-shade" aria-hidden="true" />
    <div class="login-snow" aria-hidden="true">
      <span
        v-for="flake in flakes"
        :key="flake.id"
        class="snowflake"
        :style="flake.style"
      >❄</span>
    </div>

    <main class="login-shell">
      <section class="brand-panel" aria-hidden="true">
        <p class="brand-kicker">LUXE AF OPERATIONS</p>
        <h1>Luxe AF WMS</h1>
        <span class="brand-line" />
        <p class="brand-meta">Los Angeles / Inventory / Fulfillment</p>
      </section>

      <el-form
        ref="loginRef"
        :model="loginForm"
        :rules="loginRules"
        class="login-form"
        :class="{ 'is-revealed': introRevealed }"
      >
        <div class="form-heading">
          <span class="system-mark">LUXE AF</span>
          <h2 class="title">{{ $t('login.title') }}</h2>
        </div>

        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            type="text"
            size="large"
            auto-complete="off"
            maxlength="50"
            :placeholder="$t('login.usernamePlaceholder')"
          >
            <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            size="large"
            auto-complete="off"
            show-password
            :placeholder="$t('login.passwordPlaceholder')"
            @keyup.enter="handleLogin"
          >
            <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
          </el-input>
        </el-form-item>
        <el-form-item v-if="captchaEnabled" prop="code">
          <div class="code-row">
            <el-input
              v-model="loginForm.code"
              class="code-input"
              size="large"
              auto-complete="off"
              :placeholder="$t('login.codePlaceholder')"
              @keyup.enter="handleLogin"
            >
              <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
            </el-input>
            <button class="login-code" type="button" @click="getCode">
              <img :src="codeUrl" class="login-code-img" :alt="$t('login.codePlaceholder')">
            </button>
          </div>
        </el-form-item>
        <div class="form-options">
          <el-checkbox v-model="loginForm.rememberMe">{{ $t('login.rememberMe') }}</el-checkbox>
        </div>
        <div class="login-consent-item">
          <LoginConsentNotice variant="desktop" />
        </div>
        <el-form-item class="login-action">
          <el-button
            :loading="loading"
            size="large"
            type="primary"
            class="login-button"
            @click.prevent="handleLogin"
          >
            <span v-if="!loading">{{ $t('login.login') }}</span>
            <span v-else>{{ $t('login.loggingIn') }}</span>
          </el-button>
        </el-form-item>
      </el-form>
    </main>

    <div class="login-controls">
      <button
        v-if="!introRevealed"
        type="button"
        class="login-control-btn"
        @click="skipIntro"
      >
        {{ $t('login.skipAnimation') }}
      </button>
      <button
        v-else
        type="button"
        class="login-control-btn"
        @click="replayIntro"
      >
        {{ $t('login.replayAnimation') }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, getCurrentInstance, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCodeImg } from '@/api/login'
import Cookies from 'js-cookie'
import { encrypt, decrypt } from '@/utils/jsencrypt'
import useUserStore from '@/store/modules/user'
import { useI18n } from 'vue-i18n'
import { resolvePostLoginRedirect } from '@/utils/mobileDevice'
import LoginConsentNotice from '@/components/LoginConsentNotice/index.vue'

/**
 * 登录页背景视频。圣诞期间使用节日版本，节后把这里改回下面那行默认视频即可。
 * const loginVideoUrl = new URL('../../../videos/A_high-end,_minimalist_luxury_secondary_202607092241-remove-mark.mp4', import.meta.url).href
 */
const loginVideoUrl = new URL('../../../videos/christmas-luxe-af.mp4', import.meta.url).href

/**
 * 片头：视频快结束时登录卡才淡入。之后视频从头循环，登录卡保持显示。
 * 点「重播动画」才会再藏一次卡片、从头看片头。
 */
const REVEAL_BEFORE_END = 1.6
const REVEAL_FALLBACK_MS = 14000
const SNOW_COUNT = 22

const introRevealed = ref(false)
const videoRef = ref(null)
const flakes = ref([])
let revealTimer = null

const userStore = useUserStore()
const router = useRouter()
const route = useRoute()
const { proxy } = getCurrentInstance()
const { t } = useI18n()

const loginForm = ref({
  username: '',
  password: '',
  rememberMe: false,
  code: '',
  uuid: ''
})

const loginRules = computed(() => ({
  username: [
    { required: true, trigger: 'blur', message: t('login.ruleUsernameRequired') },
    { min: 2, max: 50, trigger: 'blur', message: t('login.ruleUsernameLength') }
  ],
  password: [{ required: true, trigger: 'blur', message: t('login.rulePasswordRequired') }],
  code: [{ required: true, trigger: 'change', message: t('login.ruleCodeRequired') }]
}))

const codeUrl = ref('')
const loading = ref(false)
const captchaEnabled = ref(true)

function buildSnow() {
  flakes.value = Array.from({ length: SNOW_COUNT }, (_, index) => {
    const size = 10 + Math.round(Math.random() * 14)
    const left = Math.round(Math.random() * 100)
    const delay = Math.round(Math.random() * 900)
    const duration = 4200 + Math.round(Math.random() * 2800)
    const drift = Math.round((Math.random() - 0.5) * 80)
    return {
      id: index,
      style: {
        left: `${left}%`,
        fontSize: `${size}px`,
        animationDelay: `${delay}ms`,
        animationDuration: `${duration}ms`,
        '--snow-drift': `${drift}px`
      }
    }
  })
}

function clearRevealTimer() {
  if (revealTimer) {
    window.clearTimeout(revealTimer)
    revealTimer = null
  }
}

function revealNow() {
  if (introRevealed.value) return
  introRevealed.value = true
  buildSnow()
  clearRevealTimer()
}

function onVideoMeta() {
  const video = videoRef.value
  if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
    return
  }
  const waitMs = Math.max(0, (video.duration - REVEAL_BEFORE_END) * 1000)
  clearRevealTimer()
  revealTimer = window.setTimeout(revealNow, waitMs)
}

function onVideoTimeUpdate() {
  const video = videoRef.value
  if (!video || introRevealed.value) return
  if (!Number.isFinite(video.duration) || video.duration <= 0) return
  if (video.duration - video.currentTime <= REVEAL_BEFORE_END) {
    revealNow()
  }
}

function onVideoEnded() {
  revealNow()
  const video = videoRef.value
  if (!video) return
  video.currentTime = 0
  video.play().catch(() => {})
}

function skipIntro() {
  revealNow()
}

function replayIntro() {
  introRevealed.value = false
  flakes.value = []
  const video = videoRef.value
  if (video) {
    video.currentTime = 0
    video.play().catch(() => {})
  }
  onVideoMeta()
}

function handleLogin() {
  proxy.$refs.loginRef.validate(valid => {
    if (!valid) return
    loading.value = true
    if (loginForm.value.rememberMe) {
      Cookies.set('username', loginForm.value.username, { expires: 30 })
      Cookies.set('password', encrypt(loginForm.value.password), { expires: 30 })
      Cookies.set('rememberMe', loginForm.value.rememberMe, { expires: 30 })
    } else {
      Cookies.remove('username')
      Cookies.remove('password')
      Cookies.remove('rememberMe')
    }
    userStore.login(loginForm.value).then(() => {
      router.push(resolvePostLoginRedirect(route.query.redirect))
    }).catch(() => {
      loading.value = false
      if (captchaEnabled.value) {
        getCode()
      }
    })
  })
}

function getCode() {
  getCodeImg().then(res => {
    captchaEnabled.value = res.data.captchaEnabled === undefined ? true : res.data.captchaEnabled
    if (captchaEnabled.value) {
      codeUrl.value = 'data:image/gif;base64,' + res.data.img
      loginForm.value.uuid = res.data.uuid
    }
  })
}

function getCookie() {
  const username = Cookies.get('username')
  const password = Cookies.get('password')
  const rememberMe = Cookies.get('rememberMe')
  loginForm.value = {
    username: username === undefined ? loginForm.value.username : username,
    password: password === undefined ? loginForm.value.password : decrypt(password),
    rememberMe: rememberMe === undefined ? false : Boolean(rememberMe),
    code: '',
    uuid: ''
  }
}

getCode()
getCookie()
revealTimer = window.setTimeout(revealNow, REVEAL_FALLBACK_MS)

onUnmounted(() => {
  clearRevealTimer()
})
</script>

<style lang="scss" scoped>
$login-primary: #c9a36a;
$login-primary-hover: #e0bf86;
$login-primary-soft: rgba(201, 163, 106, 0.16);
$login-border: rgba(201, 163, 106, 0.38);
$login-text: #f4efe6;
$login-muted: rgba(244, 239, 230, 0.72);

.login {
  position: relative;
  min-height: 100vh;
  height: 100%;
  overflow: hidden;
  background: #071018;
}

.login-video,
.login-fallback,
.login-shade,
.login-snow {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.login-video {
  z-index: 0;
  object-fit: cover;
  object-position: center center;
}

.login-fallback {
  z-index: -1;
  background-image: url('../../assets/images/login-background.jpg');
  background-size: cover;
  background-position: center;
}

.login-shade {
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.12) 0%, rgba(0, 0, 0, 0) 28%, rgba(0, 0, 0, 0) 72%, rgba(0, 0, 0, 0.16) 100%);
}

.login-snow {
  z-index: 3;
  pointer-events: none;
  overflow: hidden;
}

.snowflake {
  position: absolute;
  top: -8%;
  color: rgba(255, 255, 255, 0.82);
  text-shadow: 0 0 10px rgba(201, 163, 106, 0.35);
  opacity: 0;
  animation-name: snowfall;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

@keyframes snowfall {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) rotate(0deg);
  }
  12% { opacity: 0.9; }
  100% {
    opacity: 0;
    transform: translate3d(var(--snow-drift), 112vh, 0) rotate(220deg);
  }
}

.login-shell {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(360px, 420px);
  align-items: center;
  gap: 56px;
  width: min(1180px, calc(100% - 64px));
  min-height: 100vh;
  margin: 0 auto;
  padding: 48px 0;
  box-sizing: border-box;
}

.brand-panel {
  align-self: end;
  padding-bottom: 4vh;
  color: #ffffff;
  text-shadow: 0 18px 60px rgba(0, 0, 0, 0.34);
}

.brand-kicker {
  margin: 0 0 16px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 2px;
}

.brand-panel h1 {
  max-width: 440px;
  margin: 0;
  font-size: 54px;
  font-weight: 700;
  line-height: 1.02;
  letter-spacing: 0;
}

.brand-line {
  display: block;
  width: 72px;
  height: 2px;
  margin: 22px 0 18px;
  background: linear-gradient(90deg, $login-primary, #7f1d1d);
}

.brand-meta {
  margin: 0;
  color: rgba(255, 255, 255, 0.74);
  font-size: 14px;
}

.title {
  margin: 8px 0 0;
  color: $login-text;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0;
}

.login-form {
  position: relative;
  overflow: hidden;
  width: 100%;
  padding: 34px 32px 26px;
  border: 1px solid rgba(201, 163, 106, 0.42);
  border-radius: 16px;
  background: linear-gradient(165deg, rgba(18, 12, 14, 0.46) 0%, rgba(10, 8, 10, 0.38) 100%);
  box-shadow:
    0 24px 60px rgba(0, 0, 0, 0.28),
    0 0 0 1px rgba(201, 163, 106, 0.08) inset;
  backdrop-filter: blur(18px) saturate(1.15);
  -webkit-backdrop-filter: blur(18px) saturate(1.15);
  box-sizing: border-box;
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 1.6s ease, transform 1.6s ease;
  pointer-events: none;
}

.login-form.is-revealed {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.login-form::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  border-radius: 16px 16px 0 0;
  background: linear-gradient(90deg, #7f1d1d 0%, #c9a36a 55%, rgba(201, 163, 106, 0.2) 100%);
}

.form-heading {
  margin-bottom: 28px;
}

.system-mark {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border: 1px solid rgba(201, 163, 106, 0.42);
  border-radius: 6px;
  color: $login-primary;
  background: $login-primary-soft;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
}

.input-icon {
  width: 15px;
  height: 44px;
  margin-left: 0;
  color: rgba(244, 239, 230, 0.55);
}

:deep(.el-form-item) {
  margin-bottom: 18px;
}

:deep(.el-input) {
  height: 46px;
}

:deep(.el-input__wrapper) {
  height: 46px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 0 0 1px rgba(201, 163, 106, 0.28) inset;
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px $login-primary inset, 0 0 0 3px rgba(201, 163, 106, 0.16);
}

:deep(.el-input__inner) {
  height: 46px;
  color: $login-text;
}

:deep(.el-input__inner::placeholder) {
  color: rgba(244, 239, 230, 0.42);
}

.code-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 116px;
  gap: 10px;
  width: 100%;
}

.login-code {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 46px;
  padding: 0;
  overflow: hidden;
  border: 1px solid rgba(201, 163, 106, 0.28);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  cursor: pointer;
}

.login-code-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.form-options {
  display: flex;
  align-items: center;
  min-height: 28px;
  margin: 2px 0 18px;
}

.login-consent-item {
  margin-bottom: 10px;
}

.login-action {
  margin-bottom: 0;
}

.login-button {
  width: 100%;
  height: 46px;
  border: 0;
  border-radius: 6px;
  background: linear-gradient(90deg, #7f1d1d 0%, #a11d2c 42%, #c9a36a 100%);
  font-weight: 700;
  letter-spacing: 0;
  color: #fff8ee;
}

.login-button:hover,
.login-button:focus {
  background: linear-gradient(90deg, #9f2d2c 0%, #c9a36a 100%);
}

:deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  border-color: $login-primary;
  background-color: $login-primary;
}

:deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: $login-primary;
}

:deep(.el-checkbox__label) {
  color: $login-muted;
}

:deep(.login-consent) {
  color: $login-muted;
}

:deep(.login-consent__icon) {
  border-color: rgba(201, 163, 106, 0.45);
  color: $login-primary;
}

:deep(.login-consent__link) {
  color: $login-primary;
}

.login-controls {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 4;
}

.login-control-btn {
  height: 36px;
  padding: 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 999px;
  color: #fff;
  background: rgba(12, 22, 38, 0.55);
  backdrop-filter: blur(10px);
  cursor: pointer;
  font-size: 13px;
}

.login-control-btn:hover {
  border-color: rgba(201, 163, 106, 0.7);
  color: #f8e7c3;
}

@media (max-width: 920px) {
  .login-shell {
    grid-template-columns: minmax(0, 420px);
    justify-content: center;
    width: min(100% - 32px, 420px);
  }

  .brand-panel {
    display: none;
  }

  .login-shade {
    background: rgba(0, 0, 0, 0.08);
  }
}

@media (max-width: 520px) {
  .login-shell {
    width: calc(100% - 24px);
    padding: 24px 0;
  }

  .login-form {
    padding: 28px 22px 22px;
  }

  .code-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .login-code {
    width: 140px;
  }
}
</style>
