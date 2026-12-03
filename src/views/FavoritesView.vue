<template>
  <div class="fav-page">
    <div class="page-head">
      <div class="head-row">
        <h1>我的收藏</h1>
        <div class="head-right">
          <span v-if="!keyword && selectedFolder" class="head-count">{{ total }} 个视频</span>
          <button v-if="!keyword && selectedFolder" class="manage-btn" type="button" @click="openManage">
            <van-icon name="setting-o" size="13" />
            <span>管理</span>
          </button>
        </div>
      </div>
      <van-search
        v-model="keyword"
        shape="round"
        placeholder="搜索收藏的视频"
        background="transparent"
        @search="handleSearch"
        @clear="handleSearch"
      />
    </div>

    <!-- 收藏夹切换 -->
    <div v-if="!keyword && folders.length" class="folder-bar">
      <div class="folder-scroll hide-scrollbar" ref="folderScroll">
        <div
          v-for="folder in folders"
          :key="folder.uid"
          class="folder-chip"
          :class="{ active: selectedFolder?.uid === folder.uid }"
          @click="selectFolder(folder)"
        >
          <van-icon :name="folder.isPrivate ? 'closed-eye' : 'star-o'" size="13" />
          <span class="folder-name">{{ folder.name }}</span>
          <span v-if="folder.count" class="folder-count">{{ folder.count }}</span>
        </div>
      </div>
      <button class="folder-create" type="button" @click="openCreate">
        <van-icon name="plus" size="12" />
        <span>新建</span>
      </button>
    </div>

    <div v-if="keyword" class="search-tip">
      搜索「{{ keyword }}」<span v-if="videos.length">· 共 {{ total }} 个结果</span>
    </div>

    <van-loading v-if="loading && !videos.length" class="page-loading" color="#FF6699">加载中…</van-loading>

    <template v-else-if="videos.length">
      <div class="video-grid">
        <VideoCard v-for="v in videos" :key="v.episodeAvid || v.id" :video="v" />
      </div>
      <div class="list-end">
        <van-button
          v-if="!noMore && !loading"
          plain
          size="small"
          round
          @click="loadVideos(currentPage + 1)"
        >加载更多</van-button>
        <span v-else>{{ loading ? '加载中…' : '没有更多了' }}</span>
      </div>
    </template>

    <van-empty v-else :description="emptyText">
      <div v-if="!keyword" class="empty-actions">
        <van-button round plain size="small" @click="openCreate">新建收藏夹</van-button>
        <van-button round type="primary" color="#FF6699" size="small" @click="router.push('/')">去首页逛逛</van-button>
      </div>
    </van-empty>

    <!-- 新建 / 重命名收藏夹 -->
    <van-dialog
      v-model:show="nameDialogVisible"
      :title="nameDialogMode === 'create' ? '新建收藏夹' : '重命名收藏夹'"
      show-cancel-button
      confirm-button-color="#FF6699"
      :before-close="onNameDialogClose"
    >
      <div class="folder-form">
        <van-field
          v-model="nameForm.name"
          class="folder-name-field"
          maxlength="20"
          show-word-limit
          placeholder="收藏夹名称（20 字以内）"
        />
        <van-cell v-if="nameDialogMode === 'create'" center title="设为私密" label="私密收藏夹仅自己可见">
          <template #right-icon>
            <van-switch v-model="nameForm.isPrivate" size="20px" />
          </template>
        </van-cell>
      </div>
    </van-dialog>

    <!-- 收藏夹管理 -->
    <van-action-sheet
      v-model:show="manageVisible"
      :title="selectedFolder?.name"
      :actions="manageActions"
      cancel-text="取消"
      close-on-click-action
      @select="onManageSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import {
  getFavoriteFolderList,
  getFavoriteFolderDetail,
  searchFavorite,
  createFavoriteFolder,
  updateFavoriteFolder,
  deleteFavoriteFolder
} from '../api/video'
import VideoCard from '../components/video/VideoCard.vue'

const router = useRouter()
const PAGE_SIZE = 20

const folders = ref([])
const selectedFolder = ref(null)
const videos = ref([])
const total = ref(0)
const loading = ref(false)
const currentPage = ref(1)
const noMore = ref(false)
const keyword = ref('')

const manageVisible = ref(false)
const nameDialogVisible = ref(false)
const nameDialogMode = ref('create')
const nameForm = ref({ name: '', isPrivate: false })
const folderScroll = ref(null)

/* 让当前选中的收藏夹滚动到可视区（新建后位于末尾） */
const scrollActiveFolderIntoView = async () => {
  await nextTick()
  const el = folderScroll.value?.querySelector('.folder-chip.active')
  if (el) el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
}

const emptyText = computed(() => {
  if (keyword.value) return '没有找到相关收藏'
  if (!folders.value.length) return '还没有收藏夹'
  return '这个收藏夹还没有视频'
})

const manageActions = computed(() => {
  if (!selectedFolder.value) return []
  const actions = [
    { name: '重命名收藏夹', key: 'rename' },
    { name: selectedFolder.value.isPrivate ? '设为公开' : '设为私密', key: 'privacy' }
  ]
  if (!selectedFolder.value.isDefault) {
    actions.push({ name: '删除收藏夹', key: 'delete', color: '#EE0A24' })
  }
  return actions
})

/* 收藏夹字段归一化 */
const normalizeFolder = (f, idx) => ({
  uid: f.folderUid || f.uid || f.id || `folder-${idx}`,
  name: f.name || f.title || '默认收藏夹',
  count: Number(f.mediaCount ?? f.videoCount ?? f.count ?? 0),
  isDefault: !!f.isDefault,
  isPrivate: !!f.isPrivate
})

/* 收藏视频字段归一化：接口返回 videoTitle / videoCover / duration */
const normalizeVideo = (v) => ({
  ...v,
  id: v.id || v.episodeAvid || v.videoAvid || v.videoUid,
  title: v.title || v.videoTitle || '',
  coverUrl: v.coverUrl || v.videoCover || '',
  totalDuration: v.totalDuration ?? v.duration ?? 0,
  playCount: v.playCount ?? 0,
  favoriteCount: v.favoriteCount ?? 0,
  nickName: v.nickName || v.upName || '',
  createTime: v.createTime || v.favoriteTime || '',
  episodeAvid: v.episodeAvid || v.avid || v.videoAvid,
  videoAvid: v.videoAvid || v.videoUid || v.avid
})

const loadVideos = async (page = 1) => {
  if (loading.value) return
  loading.value = true
  try {
    let records = []
    let resTotal = 0
    if (keyword.value.trim()) {
      const res = await searchFavorite({
        title: keyword.value.trim(),
        page,
        size: PAGE_SIZE
      })
      const data = res?.data || res
      records = data?.records || data?.list?.records || []
      resTotal = data?.total || data?.list?.total || 0
    } else if (selectedFolder.value) {
      const res = await getFavoriteFolderDetail({
        folderUid: selectedFolder.value.uid,
        page,
        size: PAGE_SIZE
      })
      records = res?.list?.records || res?.records || []
      resTotal = res?.list?.total || res?.total || 0
    }

    const list = records.map(normalizeVideo)
    videos.value = page === 1 ? list : [...videos.value, ...list]
    total.value = resTotal || videos.value.length
    currentPage.value = page
    noMore.value = list.length === 0 || videos.value.length >= total.value
  } catch (e) {
    console.error('获取收藏视频失败:', e)
    if (page === 1) {
      videos.value = []
      total.value = 0
    }
  } finally {
    loading.value = false
  }
}

const loadFolders = async (select) => {
  try {
    const res = await getFavoriteFolderList()
    const list = Array.isArray(res) ? res : res?.list || []
    folders.value = list.map(normalizeFolder)
    let target = null
    if (select?.uid) target = folders.value.find(f => f.uid === select.uid)
    else if (select?.name) {
      target = folders.value.find(f => f.name === select.name) || folders.value[folders.value.length - 1]
    }
    selectedFolder.value = target || folders.value[0] || null
    scrollActiveFolderIntoView()
    if (selectedFolder.value) {
      await loadVideos(1)
    } else {
      videos.value = []
      total.value = 0
    }
  } catch (e) {
    console.error('获取收藏夹列表失败:', e)
    folders.value = []
    selectedFolder.value = null
  }
}

const selectFolder = (folder) => {
  if (selectedFolder.value?.uid === folder.uid) return
  selectedFolder.value = folder
  keyword.value = ''
  noMore.value = false
  loadVideos(1)
}

const handleSearch = () => {
  noMore.value = false
  loadVideos(1)
}

/* ---------- 收藏夹管理 ---------- */
const openCreate = () => {
  nameDialogMode.value = 'create'
  nameForm.value = { name: '', isPrivate: false }
  nameDialogVisible.value = true
}

const openRename = () => {
  if (!selectedFolder.value) return
  nameDialogMode.value = 'rename'
  nameForm.value = { name: selectedFolder.value.name, isPrivate: selectedFolder.value.isPrivate }
  nameDialogVisible.value = true
}

const createFolder = async (name) => {
  try {
    await createFavoriteFolder({ name, isPrivate: nameForm.value.isPrivate })
    showToast('收藏夹已创建')
    await loadFolders({ name })
    return true
  } catch (e) {
    showToast(e.message || '创建失败')
    return false
  }
}

const renameFolder = async (name) => {
  const folder = selectedFolder.value
  if (!folder || name === folder.name) return true
  try {
    await updateFavoriteFolder({ folderUid: folder.uid, name })
    showToast('已重命名')
    await loadFolders({ uid: folder.uid })
    return true
  } catch (e) {
    showToast(e.message || '重命名失败')
    return false
  }
}

const onNameDialogClose = (action) => {
  if (action !== 'confirm') return true
  const name = nameForm.value.name.trim()
  if (!name) {
    showToast('请输入收藏夹名称')
    return false
  }
  return nameDialogMode.value === 'create' ? createFolder(name) : renameFolder(name)
}

const openManage = () => {
  if (selectedFolder.value) manageVisible.value = true
}

const togglePrivacy = async () => {
  const folder = selectedFolder.value
  if (!folder) return
  try {
    await updateFavoriteFolder({ folderUid: folder.uid, isPrivate: !folder.isPrivate })
    showToast(folder.isPrivate ? '已设为公开' : '已设为私密')
    await loadFolders({ uid: folder.uid })
  } catch (e) {
    showToast(e.message || '操作失败')
  }
}

const confirmDeleteFolder = async () => {
  const folder = selectedFolder.value
  if (!folder || folder.isDefault) return
  try {
    await showConfirmDialog({
      title: '删除收藏夹',
      message: `确定删除「${folder.name}」吗？夹内视频将移回默认收藏夹`,
      confirmButtonColor: '#FF6699'
    })
  } catch {
    return
  }
  try {
    await deleteFavoriteFolder({ folderUid: folder.uid })
    showToast('已删除')
    await loadFolders()
  } catch (e) {
    showToast(e.message || '删除失败')
  }
}

const onManageSelect = (action) => {
  if (action.key === 'rename') openRename()
  else if (action.key === 'privacy') togglePrivacy()
  else if (action.key === 'delete') confirmDeleteFolder()
}

onMounted(loadFolders)
</script>

<style scoped>
.fav-page {
  min-height: 100vh;
  background: var(--bg3);
  padding-top: calc(var(--header-h) + var(--sat));
}

.page-head {
  position: sticky;
  top: calc(var(--header-h) + var(--sat));
  z-index: 20;
  background: var(--bg1);
  padding-top: 10px;
  box-shadow: 0 1px 0 var(--line_light);
}

.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 14px;
}

.head-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-head h1 {
  font-size: 18px;
  font-weight: 700;
  color: var(--text1);
}

.head-count {
  font-size: 11px;
  color: var(--text3);
}

.manage-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 9px;
  border: none;
  border-radius: 12px;
  background: var(--brand_pink_thin);
  color: var(--brand_pink);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
}

.manage-btn:active {
  background: #FFE0EA;
}

/* ---------- 收藏夹胶囊 ---------- */
.folder-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 12px 4px;
}

.folder-scroll {
  display: flex;
  gap: 8px;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.folder-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
  max-width: 62vw;
  height: 30px;
  padding: 0 12px;
  border-radius: 15px;
  background: var(--bg1);
  border: 1px solid var(--line_light);
  color: var(--text2);
  font-size: 12px;
  cursor: pointer;
}

.folder-chip.active {
  background: var(--brand_pink_thin);
  border-color: transparent;
  color: var(--brand_pink);
  font-weight: 600;
}

.folder-name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.folder-count {
  font-size: 10px;
  opacity: 0.7;
}

.folder-create {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  height: 30px;
  padding: 0 10px;
  border: 1px dashed rgba(255, 102, 153, 0.45);
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.7);
  color: var(--brand_pink);
  font-size: 12px;
  cursor: pointer;
}

.folder-create:active {
  background: var(--brand_pink_thin);
}

/* 收藏夹表单弹窗 */
.folder-form {
  padding: 8px 16px 10px;
}

.folder-form :deep(.van-field),
.folder-form :deep(.van-cell) {
  padding-left: 0;
  padding-right: 0;
}

.empty-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.search-tip {
  padding: 12px 14px 2px;
  font-size: 12px;
  color: var(--text3);
}

.page-loading {
  justify-content: center;
  padding: 60px 0;
}

.video-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px 10px;
  padding: 12px 12px 0;
}

/* 大屏/平板（壳内 >=520px）：三列，保持卡片与文字比例 */
@media (min-width: 520px) {
  .video-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.list-end {
  padding: 16px 0 32px;
  text-align: center;
  font-size: 12px;
  color: var(--text4);
}
</style>
