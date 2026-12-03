<template>
  <div ref="homePage" class="home-page" :class="{ 'is-pulling': pullDragging }">
    <!-- 顶部品牌渐变氛围背景 -->
    <div class="home-ambient" aria-hidden="true">
      <span class="ambient-blob ambient-blob--a"></span>
      <span class="ambient-blob ambient-blob--b"></span>
    </div>

    <!-- 下拉刷新指示器 -->
    <div
      class="pull-indicator"
      :class="{
        'is-visible': indicatorVisible,
        'is-ready': pullStatus === 'ready',
        'is-refreshing': refreshing
      }"
      :style="{ opacity: indicatorOpacity }"
      aria-live="polite"
    >
      <span class="pull-icon">
        <van-loading v-if="refreshing" size="13" color="#FF6699" />
        <van-icon v-else name="arrow-down" size="13" />
      </span>
      <span>{{ pullText }}</span>
    </div>

    <div class="home-body">
      <!-- 分类 chips -->
      <div class="channel-bar">
        <div class="channel-chips hide-scrollbar">
          <router-link to="/category" class="channel-link channel-link--all">全部</router-link>
          <router-link
            v-for="cat in categories"
            :key="cat.id"
            :to="`/category/${cat.id}`"
            class="channel-link"
          >{{ cat.name }}</router-link>
        </div>
      </div>

      <!-- 下拉时撑开内容，分类栏与背景保持不动 -->
      <div class="pull-spacer" :style="pullSpacerStyle" aria-hidden="true"></div>

      <!-- 轮播 banner -->
      <div v-if="bannerSlides.length" class="banner-wrap">
        <van-swipe
          :autoplay="4000"
          :show-indicators="false"
          class="banner-swipe"
          @change="bannerIndex = $event"
        >
          <van-swipe-item v-for="(slide, idx) in bannerSlides" :key="idx">
            <a class="banner-item" @click.prevent="handleVideoClick(slide, router)">
              <img :src="fileUrl(slide.coverUrl)" :alt="slide.title" />
              <span class="banner-shade"></span>
              <span v-if="slide.needVip" class="vip-badge banner-vip">大会员</span>
              <div class="banner-info">
                <div class="banner-title">{{ slide.title }}</div>
                <div class="banner-meta">
                  <span class="banner-meta-item">
                    <van-icon name="play-circle-o" size="12" />{{ formatCount(slide.playCount) }}
                  </span>
                  <span v-if="slide.totalDuration" class="banner-meta-item">
                    {{ formatDuration(slide.totalDuration) }}
                  </span>
                </div>
              </div>
            </a>
          </van-swipe-item>
        </van-swipe>
        <div v-if="bannerSlides.length > 1" class="banner-dots">
          <span
            v-for="(slide, idx) in bannerSlides"
            :key="'dot' + idx"
            class="banner-dot"
            :class="{ 'is-active': idx === bannerIndex }"
          ></span>
        </div>
      </div>

      <!-- 个性推荐 -->
      <div v-if="topVideos.length" class="section">
        <div class="section-head">
          <span class="section-accent"></span>
          <h2 class="section-title">个性推荐</h2>
          <span class="section-sub">为你精选</span>
        </div>
        <div class="video-grid">
          <VideoCard v-for="v in topVideos" :key="'t' + v.id" :video="v" />
        </div>
      </div>

      <!-- 最新视频 -->
      <div class="section">
        <div class="section-head">
          <span class="section-accent"></span>
          <h2 class="section-title">最新视频</h2>
          <span class="section-sub">刚刚更新</span>
        </div>

        <!-- 首屏骨架 -->
        <div v-if="initialLoading && !videoList.length" class="video-grid">
          <div v-for="i in 4" :key="'sk' + i" class="sk-card">
            <div class="sk-cover sk-shimmer"></div>
            <div class="sk-line sk-shimmer"></div>
            <div class="sk-line sk-line--short sk-shimmer"></div>
          </div>
        </div>

        <div v-else class="video-grid">
          <VideoCard v-for="v in videoList" :key="'r' + v.id" :video="v" />
        </div>

        <van-loading v-if="loading && videoList.length" class="list-loading" color="#FF6699" size="20px">
          加载中…
        </van-loading>
        <div v-else-if="noMore && videoList.length" class="list-end">已经到底啦</div>
        <div v-else-if="!initialLoading && !videoList.length" class="list-end">暂无视频</div>
        <div ref="loadMoreSentinel" class="load-sentinel" />
      </div>
    </div>

    <!-- 回到顶部 -->
    <transition name="back-top">
      <button v-if="showBackTop" class="back-top" type="button" aria-label="回到顶部" @click="scrollToTop">
        <van-icon name="back-top" size="18" />
      </button>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { getCategoryList } from '../api/category'
import { getClientVideoList, getRecommendVideos } from '../api/video'
import { fileUrl } from '../config'
import { formatCount, formatDuration } from '../utils/fileUpload'
import { handleVideoClick } from '../utils/video'
import VideoCard from '../components/video/VideoCard.vue'

const router = useRouter()
const PAGE_SIZE = 20

const categories = ref([])
const bannerSlides = ref([])
const bannerIndex = ref(0)
const topVideos = ref([])
const videoList = ref([])
const loading = ref(false)
const initialLoading = ref(true)
const noMore = ref(false)
const showBackTop = ref(false)
const loadMoreSentinel = ref(null)
const homePage = ref(null)

/* ---------- 下拉刷新 ---------- */
const PULL_THRESHOLD = 54
const MAX_PULL = 96
const refreshing = ref(false)
const pullDistance = ref(0)
const pullStatus = ref('idle')
const pullDragging = ref(false)
let touchStartY = 0
let touchStartX = 0
let tracking = false
let pageEl = null

const indicatorVisible = computed(() => refreshing.value || pullDistance.value > 0)
const indicatorOpacity = computed(() => {
  if (refreshing.value) return 1
  return Math.min(1, pullDistance.value / 32)
})
const pullText = computed(() => {
  if (refreshing.value) return '正在刷新…'
  if (pullStatus.value === 'ready') return '释放立即刷新'
  return '下拉刷新'
})
const pullSpacerStyle = computed(() => ({
  height: `${pullDistance.value}px`,
  transition: pullDragging.value ? 'none' : 'height 0.28s cubic-bezier(0.22, 0.8, 0.36, 1)'
}))

const onTouchStart = (event) => {
  if (refreshing.value || loading.value || window.scrollY > 0) return
  const touch = event.touches[0]
  if (!touch) return
  touchStartY = touch.clientY
  touchStartX = touch.clientX
  tracking = true
  pullDragging.value = false
}

const onTouchMove = (event) => {
  if (!tracking || refreshing.value) return
  const touch = event.touches[0]
  if (!touch) return
  const dy = touch.clientY - touchStartY
  const dx = touch.clientX - touchStartX
  if (!pullDragging.value) {
    if (dy <= 0) {
      tracking = false
      return
    }
    if (Math.abs(dx) > Math.abs(dy) * 1.2) {
      tracking = false
      return
    }
    if (window.scrollY > 0) {
      tracking = false
      return
    }
    pullDragging.value = true
  }
  if (event.cancelable) event.preventDefault()
  const distance = Math.round(Math.min(MAX_PULL, dy * 0.5))
  pullDistance.value = Math.max(0, distance)
  pullStatus.value = pullDistance.value >= PULL_THRESHOLD ? 'ready' : 'pulling'
}

const onTouchEnd = () => {
  if (!tracking) return
  tracking = false
  if (!pullDragging.value) return
  pullDragging.value = false
  if (pullDistance.value >= PULL_THRESHOLD) {
    triggerRefresh()
  } else {
    pullDistance.value = 0
    pullStatus.value = 'idle'
  }
}

const onTouchCancel = () => {
  tracking = false
  if (pullDragging.value) {
    pullDragging.value = false
    pullDistance.value = 0
    pullStatus.value = 'idle'
  }
}

const refreshHome = async () => {
  const [recommend, list] = await Promise.all([
    getRecommendVideos().catch(() => null),
    getClientVideoList({ page: 1, size: PAGE_SIZE }).catch(() => null)
  ])
  if (recommend) {
    bannerSlides.value = recommend.banner || []
    topVideos.value = recommend.cards || []
    bannerIndex.value = 0
  }
  if (list) {
    const records = list.records || []
    videoList.value = records
    currentPage = 2
    noMore.value = records.length >= (list.total || 0) || records.length < PAGE_SIZE
  }
  initialLoading.value = false
}

const triggerRefresh = async () => {
  refreshing.value = true
  pullStatus.value = 'refreshing'
  pullDistance.value = PULL_THRESHOLD
  const started = Date.now()
  try {
    await refreshHome()
  } finally {
    const remain = Math.max(0, 600 - (Date.now() - started))
    if (remain) await new Promise((resolve) => setTimeout(resolve, remain))
    refreshing.value = false
    pullStatus.value = 'idle'
    pullDistance.value = 0
  }
}

let currentPage = 1
let observer = null

const fetchVideos = async () => {
  if (loading.value || noMore.value || refreshing.value) return
  loading.value = true
  try {
    const res = await getClientVideoList({ page: currentPage, size: PAGE_SIZE })
    const records = res.records || []
    const total = res.total || 0
    videoList.value = [...videoList.value, ...records]
    if (videoList.value.length >= total || records.length < PAGE_SIZE) {
      noMore.value = true
    }
    currentPage++
  } catch (e) {
    console.error('获取视频列表失败:', e)
  } finally {
    loading.value = false
    initialLoading.value = false
  }
}

const setupObserver = () => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !loading.value && !noMore.value && !refreshing.value) {
        fetchVideos()
      }
    },
    { rootMargin: '300px' }
  )
  if (loadMoreSentinel.value) observer.observe(loadMoreSentinel.value)
}

const onScroll = () => {
  showBackTop.value = window.scrollY > 400
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  pageEl = homePage.value
  if (pageEl) {
    pageEl.addEventListener('touchstart', onTouchStart, { passive: true })
    pageEl.addEventListener('touchmove', onTouchMove, { passive: false })
    pageEl.addEventListener('touchend', onTouchEnd)
    pageEl.addEventListener('touchcancel', onTouchCancel)
  }
  const cached = sessionStorage.getItem('categories')
  if (cached) {
    categories.value = JSON.parse(cached)
  } else {
    try {
      const data = await getCategoryList()
      categories.value = (data || []).filter(c => c.id !== 1)
      sessionStorage.setItem('categories', JSON.stringify(categories.value))
    } catch (e) {
      console.error('获取分类失败:', e)
    }
  }
  try {
    const res = await getRecommendVideos()
    bannerSlides.value = res.banner || []
    topVideos.value = res.cards || []
  } catch (e) {
    console.error('获取推荐视频失败:', e)
  }
  await fetchVideos()
  await nextTick()
  setupObserver()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  if (pageEl) {
    pageEl.removeEventListener('touchstart', onTouchStart)
    pageEl.removeEventListener('touchmove', onTouchMove)
    pageEl.removeEventListener('touchend', onTouchEnd)
    pageEl.removeEventListener('touchcancel', onTouchCancel)
    pageEl = null
  }
  if (observer) {
    observer.disconnect()
    observer = null
  }
})
</script>

<style scoped>
.home-page {
  position: relative;
  min-height: 100vh;
  background: var(--bg3);
  padding-top: calc(var(--header-h) + var(--sat));
}

/* 顶部品牌渐变：让透明导航栏下有一层柔和粉色氛围 */
.home-ambient {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 280px;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(180deg, #FFE3EE 0%, #FFF2F7 55%, rgba(246, 247, 248, 0) 100%);
}

.ambient-blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(34px);
  opacity: 0.55;
}

.ambient-blob--a {
  top: -70px;
  right: -60px;
  width: 190px;
  height: 190px;
  background: #FFC4DA;
}

.ambient-blob--b {
  top: 10px;
  left: -70px;
  width: 160px;
  height: 160px;
  background: #FFD9C2;
}

/* ---------- 下拉刷新 ---------- */
/* 指示器固定在分类栏下方（header 54 + chips 49 + 8 间距） */
.pull-indicator {
  position: fixed;
  top: calc(var(--header-h) + var(--sat) + 57px);
  left: 50%;
  z-index: 19;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 13px;
  border: 1px solid rgba(255, 255, 255, 0.92);
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow:
    0 10px 22px -12px rgba(255, 102, 153, 0.55),
    0 2px 6px rgba(24, 25, 28, 0.06);
  color: var(--brand_pink);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform: translate(-50%, -4px);
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.pull-indicator.is-visible {
  transform: translate(-50%, 0);
}

.pull-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--brand_pink_thin);
  color: var(--brand_pink);
  transition: transform 0.2s ease;
}

.pull-indicator.is-ready .pull-icon {
  transform: rotate(180deg);
}

.pull-indicator.is-refreshing .pull-icon {
  transform: none;
}

.pull-spacer {
  position: relative;
  z-index: 1;
  height: 0;
  overflow: hidden;
}

.home-page.is-pulling {
  user-select: none;
  -webkit-user-select: none;
}

.home-body {
  position: relative;
  z-index: 1;
}

/* 分类栏：半透明毛玻璃，吸顶 */
.channel-bar {
  position: sticky;
  top: calc(var(--header-h) + var(--sat));
  z-index: 20;
  background: rgba(255, 255, 255, 0.6);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 10px 18px -16px rgba(24, 25, 28, 0.35);
}

.channel-chips {
  display: flex;
  gap: 8px;
  padding: 9px 12px 10px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.channel-link {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  height: 30px;
  padding: 0 14px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 2px rgba(24, 25, 28, 0.04);
  color: var(--text2);
  font-size: 13px;
  white-space: nowrap;
  transition: transform 0.15s ease, background-color 0.2s, color 0.2s;
}

.channel-link:active {
  transform: scale(0.96);
}

.channel-link--all {
  background: linear-gradient(135deg, #FF8CB0 0%, #FF6699 100%);
  border-color: transparent;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 4px 10px rgba(255, 102, 153, 0.28);
}

/* 轮播 */
.banner-wrap {
  position: relative;
  padding: 14px 12px 0;
}

.banner-swipe {
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 12px 26px -12px rgba(255, 102, 153, 0.4), 0 2px 8px rgba(24, 25, 28, 0.05);
}

.banner-item {
  position: relative;
  display: block;
  aspect-ratio: 16 / 8.5;
  background: var(--graph_bg_thin);
}

.banner-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.banner-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.62) 100%);
}

.banner-vip {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
}

.banner-info {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 26px 12px 10px;
}

.banner-title {
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
}

.banner-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 5px;
  color: rgba(255, 255, 255, 0.88);
  font-size: 11px;
}

.banner-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.banner-dots {
  position: absolute;
  right: 24px;
  bottom: 12px;
  display: flex;
  gap: 4px;
  z-index: 2;
  pointer-events: none;
}

.banner-dot {
  width: 5px;
  height: 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.55);
  transition: width 0.25s ease, background-color 0.25s ease;
}

.banner-dot.is-active {
  width: 14px;
  background: #fff;
}

/* 分区标题 */
.section {
  padding: 18px 12px 0;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.section-accent {
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: linear-gradient(180deg, #FFA3C2 0%, #FF6699 100%);
  box-shadow: 0 2px 6px rgba(255, 102, 153, 0.35);
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text1);
  letter-spacing: 0.2px;
}

.section-sub {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.72);
  color: var(--text3);
  font-size: 11px;
}

.video-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px 10px;
}

/* 窄屏（320px 级）：收紧间距，保证两列卡片可读 */
@media (max-width: 359px) {
  .banner-wrap {
    padding: 12px 10px 0;
  }

  .channel-chips {
    padding: 8px 10px 9px;
  }

  .section {
    padding: 16px 10px 0;
  }

  .section-sub {
    display: none;
  }

  .video-grid {
    gap: 14px 8px;
  }
}

/* 大屏/平板（壳内 >=520px）：三列，避免卡片被拉得过大 */
@media (min-width: 520px) {
  .video-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* 首屏骨架 */
.sk-cover {
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
}

.sk-line {
  height: 12px;
  margin-top: 9px;
  border-radius: 6px;
}

.sk-line--short {
  width: 62%;
  height: 10px;
  margin-top: 7px;
}

.sk-shimmer {
  background: linear-gradient(90deg, #ECEEF0 25%, #F8F9FA 37%, #ECEEF0 63%);
  background-size: 400% 100%;
  animation: sk-shimmer 1.4s ease infinite;
}

@keyframes sk-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: 0 0;
  }
}

.list-loading {
  justify-content: center;
  padding: 18px 0;
  font-size: 12px;
  color: var(--text3);
}

.list-end {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 8px 4px;
  font-size: 11px;
  color: var(--text4);
}

.list-end::before,
.list-end::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--line_light);
}

.load-sentinel {
  height: 1px;
}

/* 回到顶部 */
.back-top {
  position: fixed;
  right: 14px;
  bottom: calc(66px + var(--sab));
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid var(--line_light);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: var(--text2);
  box-shadow: 0 6px 16px rgba(24, 25, 28, 0.12);
  cursor: pointer;
}

.back-top:active {
  transform: scale(0.94);
}

/* 宽屏下回到顶部跟随移动端壳右缘 */
@media (min-width: 561px) {
  .back-top {
    right: max(14px, calc(50% - var(--app-max-w) / 2 + 14px));
  }
}

.back-top-enter-active,
.back-top-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.back-top-enter-from,
.back-top-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.9);
}
</style>
