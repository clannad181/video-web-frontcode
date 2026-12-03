<template>
  <div class="history-page">
    <div class="history-ambient" aria-hidden="true">
      <span class="ambient-blob"></span>
    </div>

    <div class="page-head">
      <div class="head-row">
        <div class="head-titles">
          <h1>观看历史</h1>
          <span class="head-sub">{{ totalCount ? `共 ${totalCount} 条记录` : '记录你每一次观看' }}</span>
        </div>
        <button v-if="groups.length" class="clear-btn" type="button" @click="clearAll">
          <van-icon name="delete-o" size="14" />
          <span>清空</span>
        </button>
      </div>
    </div>

    <!-- 吸顶搜索栏 -->
    <div class="search-bar">
      <van-search
        v-model="keyword"
        shape="round"
        placeholder="搜索历史"
        background="transparent"
        @search="handleSearch"
        @clear="handleSearch"
      />
    </div>

    <!-- 首屏骨架 -->
    <div v-if="initialLoading && !groups.length" class="sk-list">
      <div v-for="i in 4" :key="'sk' + i" class="sk-item">
        <div class="sk-cover sk-shimmer"></div>
        <div class="sk-info">
          <div class="sk-line sk-shimmer"></div>
          <div class="sk-line sk-line--short sk-shimmer"></div>
          <div class="sk-meta">
            <span class="sk-avatar sk-shimmer"></span>
            <span class="sk-line sk-line--meta sk-shimmer"></span>
          </div>
        </div>
      </div>
    </div>

    <van-list
      v-else-if="groups.length"
      v-model:loading="loading"
      :finished="noMore"
      finished-text="已经到底啦"
      loading-text="加载中…"
      :offset="150"
      @load="loadMore"
    >
      <div v-for="group in groups" :key="group.date" class="date-group">
        <div class="date-head">
          <span class="date-dot"></span>
          <span class="date-text">{{ formatDateLabel(group.date) }}</span>
          <span class="date-week">{{ weekdayOf(group.date) }}</span>
          <span class="date-count">{{ group.items.length }} 条</span>
        </div>

        <div
          v-for="item in group.items"
          :key="item.id || item.playLink || item.episodeAvid"
          class="history-item"
          @click="playItem(item)"
        >
          <div class="history-cover">
            <img :src="fileUrl(item.videoCover || item.coverUrl)" :alt="item.videoTitle || item.title" loading="lazy" />
            <span v-if="item.needVip" class="vip-badge history-vip">大会员</span>
            <span v-if="watchedLabel(item)" class="history-progress">
              <van-icon name="play" size="9" />{{ watchedLabel(item) }}
            </span>
          </div>
          <div class="history-info">
            <div class="history-title">{{ item.videoTitle || item.title }}</div>
            <div class="history-meta">
              <img
                v-if="item.avatarUrl"
                class="history-avatar"
                :src="fileUrl(item.avatarUrl)"
                alt=""
                loading="lazy"
              />
              <span v-else class="history-avatar history-avatar--fallback">
                <van-icon name="user-o" size="10" />
              </span>
              <span class="history-author">{{ item.nickName || '未知UP主' }}</span>
              <span v-if="item.episodeTitle || item.episodeNumber" class="history-ep">
                {{ item.episodeTitle || `第${item.episodeNumber}集` }}
              </span>
            </div>
            <div class="history-actions">
              <span class="history-time">
                <van-icon name="clock-o" size="11" />{{ formatWatchTime(item.watchTime || item.updateTime || item.createTime) }}
              </span>
              <button class="history-delete" type="button" aria-label="删除记录" @click.stop="removeItem(item)">
                <van-icon name="delete-o" size="15" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </van-list>

    <div v-else class="empty-wrap">
      <div class="empty-icon">
        <van-icon name="underway-o" size="40" />
      </div>
      <p class="empty-title">暂无观看历史</p>
      <p class="empty-sub">看过的视频会出现在这里，方便继续播放</p>
      <van-button round size="small" color="linear-gradient(135deg, #FF8CB0 0%, #FF6699 100%)" @click="router.push('/')">
        去首页逛逛
      </van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { searchWatchHistory, deleteWatchHistory, clearWatchHistory } from '../api/video'
import { fileUrl } from '../config'
import { formatDuration } from '../utils/fileUpload'
import { handleVideoClick } from '../utils/video'

const router = useRouter()
const PAGE_SIZE = 20

const groups = ref([])
const loading = ref(false)
const initialLoading = ref(true)
const noMore = ref(false)
const currentPage = ref(1)
const keyword = ref('')

const totalCount = computed(() =>
  groups.value.reduce((sum, g) => sum + (g.items?.length || 0), 0)
)

const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const endDate = ref(fmt(now))
const startDate = ref(fmt(new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())))

/* ---------- 日期展示 ---------- */
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const parseDate = (v) => {
  if (!v) return null
  const d = new Date(String(v).replace(/-/g, '/'))
  return isNaN(d.getTime()) ? null : d
}

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

const formatDateLabel = (v) => {
  const d = parseDate(v)
  if (!d) return v || ''
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日`
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

const weekdayOf = (v) => {
  const d = parseDate(v)
  return d ? WEEK[d.getDay()] : ''
}

const formatWatchTime = (v) => {
  const d = parseDate(v)
  if (!d) return ''
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (sameDay(d, now)) return `今天 ${hm}`
  if (sameDay(d, yesterday)) return `昨天 ${hm}`
  if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const watchedLabel = (item) => {
  if (item.watchedTime) return item.watchedTime
  if (item.watchedSeconds) return formatDuration(item.watchedSeconds)
  return ''
}

/* ---------- 数据加载 ---------- */
const loadHistory = async (page = 1, fromScroll = false) => {
  // 滚动触发时 van-list 已自行把 loading 置 true 并做了去重，这里不能再被守卫挡回
  if (!fromScroll && loading.value) return
  loading.value = true
  try {
    const res = await searchWatchHistory({
      page,
      size: PAGE_SIZE,
      keyword: keyword.value || undefined,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined
    })
    const records = res?.records || []
    const flatList = []
    for (const month of records) {
      for (const day of (month.days || [])) {
        flatList.push({ date: day.date, items: day.items || [] })
      }
    }
    const resTotal = res?.total || 0
    if (page === 1) {
      groups.value = flatList
    } else {
      groups.value = [...groups.value, ...flatList]
    }
    currentPage.value = page
    if (page >= resTotal || flatList.length === 0) {
      noMore.value = true
    }
  } catch (e) {
    console.error('获取观看历史失败:', e)
  } finally {
    loading.value = false
    initialLoading.value = false
  }
}

const loadMore = () => {
  // 滚动到底自动触发（无感加载），van-list 在 loading/finished 时不会重复触发
  loadHistory(currentPage.value + 1, true)
}

const handleSearch = () => {
  currentPage.value = 1
  noMore.value = false
  loadHistory(1)
}

const playItem = (item) => {
  handleVideoClick({
    ...item,
    videoAvid: item.videoAvid || item.videoUid,
    episodeAvid: item.episodeAvid || item.episodeUid
  }, router)
}

const removeItem = async (item) => {
  try {
    await showConfirmDialog({ title: '删除记录', message: '确定删除这条观看记录吗？' })
    const params = { videoUid: item.videoAvid || item.videoUid || item.videoId }
    const episodeUid = item.episodeAvid || item.episodeUid
    if (episodeUid) params.episodeUid = episodeUid
    await deleteWatchHistory(params)
    showToast('已删除')
    handleSearch()
  } catch {}
}

const clearAll = async () => {
  try {
    await showConfirmDialog({ title: '清空历史', message: '确定清空全部观看历史吗？清空后不可恢复' })
    await clearWatchHistory()
    groups.value = []
    noMore.value = true
    showToast('已清空')
  } catch {}
}

onMounted(() => {
  loadHistory(1)
})
</script>

<style scoped>
.history-page {
  position: relative;
  min-height: 100vh;
  background: var(--bg3);
  padding-top: calc(var(--header-h) + var(--sat));
}

/* 顶部品牌氛围 */
.history-ambient {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 220px;
  overflow: hidden;
  pointer-events: none;
  background: linear-gradient(180deg, #FFE3EE 0%, #FFF2F7 55%, rgba(246, 247, 248, 0) 100%);
}

.ambient-blob {
  position: absolute;
  top: -70px;
  right: -50px;
  width: 170px;
  height: 170px;
  border-radius: 50%;
  background: #FFC4DA;
  opacity: 0.5;
  filter: blur(34px);
}

/* 标题区 */
.page-head {
  position: relative;
  z-index: 1;
  padding: 14px 16px 2px;
}

.head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.head-titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.head-titles h1 {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 0.3px;
  color: var(--text1);
}

.head-sub {
  font-size: 12px;
  color: var(--text3);
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid rgba(255, 102, 153, 0.22);
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.72);
  color: var(--brand_pink);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.clear-btn:active {
  background: var(--brand_pink_thin);
}

/* 吸顶搜索栏 */
.search-bar {
  position: sticky;
  top: calc(var(--header-h) + var(--sat));
  z-index: 20;
  background: rgba(255, 255, 255, 0.6);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 10px 18px -16px rgba(24, 25, 28, 0.35);
}

.search-bar :deep(.van-search) {
  padding: 8px 12px 10px;
}

.search-bar :deep(.van-search__content) {
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 2px rgba(24, 25, 28, 0.04);
}

/* 日期分组 */
.date-group {
  padding: 2px 12px 0;
}

.date-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 14px 4px 9px;
}

.date-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF8CB0 0%, #FF6699 100%);
  box-shadow: 0 0 0 3px rgba(255, 102, 153, 0.12);
}

.date-text {
  font-size: 14px;
  font-weight: 700;
  color: var(--text1);
}

.date-week {
  font-size: 11px;
  color: var(--text3);
}

.date-count {
  margin-left: auto;
  font-size: 11px;
  color: var(--text4);
}

/* 历史卡片 */
.history-item {
  display: flex;
  gap: 12px;
  padding: 10px;
  margin-bottom: 10px;
  background: var(--bg1);
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(24, 25, 28, 0.04);
  cursor: pointer;
  transition: transform 0.15s ease;
}

.history-item:active {
  transform: scale(0.985);
}

.history-cover {
  position: relative;
  width: 136px;
  flex-shrink: 0;
  align-self: stretch;
  border-radius: 8px;
  overflow: hidden;
  background: var(--graph_bg_thin);
}

.history-cover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.history-vip {
  position: absolute;
  top: 5px;
  right: 5px;
}

.history-progress {
  position: absolute;
  left: 6px;
  bottom: 6px;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px 6px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  color: #fff;
  font-size: 10px;
  line-height: 1.2;
  border-radius: 5px;
}

.history-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-title {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--text1);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.history-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--text3);
  min-width: 0;
}

.history-avatar {
  width: 17px;
  height: 17px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  background: var(--graph_bg_thin);
}

.history-avatar--fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--brand_pink_thin);
  color: var(--brand_pink);
}

.history-author {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-ep {
  flex-shrink: 0;
  padding: 0 5px;
  border-radius: 4px;
  background: var(--brand_pink_thin);
  color: var(--brand_pink);
  font-size: 10px;
  line-height: 16px;
}

.history-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.history-time {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10.5px;
  color: var(--text4);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-delete {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: none;
  color: var(--text4);
  cursor: pointer;
}

.history-delete:active {
  background: var(--graph_bg_thin);
  color: var(--brand_pink);
}

/* 骨架屏 */
.sk-list {
  padding: 4px 12px 0;
}

.sk-item {
  display: flex;
  gap: 12px;
  padding: 10px;
  margin-bottom: 10px;
  background: var(--bg1);
  border-radius: 12px;
}

.sk-cover {
  width: 136px;
  flex-shrink: 0;
  aspect-ratio: 16 / 10;
  border-radius: 8px;
}

.sk-info {
  flex: 1;
  padding-top: 4px;
}

.sk-line {
  height: 12px;
  border-radius: 6px;
}

.sk-line--short {
  width: 62%;
  margin-top: 8px;
}

.sk-line--meta {
  width: 42%;
  height: 10px;
  margin-top: 0;
}

.sk-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 9px;
}

.sk-avatar {
  width: 17px;
  height: 17px;
  border-radius: 50%;
  flex-shrink: 0;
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

/* 空状态 */
.empty-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 90px 32px 40px;
  text-align: center;
}

.empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: linear-gradient(180deg, #FFF0F5 0%, #FFE3EE 100%);
  color: #FFA3C2;
}

.empty-title {
  margin-top: 16px;
  font-size: 15px;
  font-weight: 600;
  color: var(--text2);
}

.empty-sub {
  margin: 6px 0 18px;
  font-size: 12px;
  color: var(--text4);
}

/* 列表底部 */
:deep(.van-list__finished-text) {
  padding: 16px 0 28px;
  font-size: 11px;
  color: var(--text4);
}

:deep(.van-list__loading) {
  padding: 14px 0 24px;
}

/* 窄屏：缩小封面 */
@media (max-width: 359px) {
  .history-cover,
  .sk-cover {
    width: 118px;
  }

  .history-title {
    font-size: 13px;
  }
}

/* 宽屏（壳内）：封面略放大 */
@media (min-width: 520px) {
  .history-cover,
  .sk-cover {
    width: 148px;
  }
}
</style>
