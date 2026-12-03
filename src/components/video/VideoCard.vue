<template>
  <div class="video-card" @click="handleClick">
    <div class="video-card__cover">
      <img :src="fileUrl(video.coverUrl)" :alt="video.title" loading="lazy" />
      <span v-if="video.needVip" class="vip-badge video-card__vip">大会员</span>
      <span class="video-card__duration">{{ formatDuration(video.totalDuration) }}</span>
      <div class="video-card__stats">
        <span><van-icon name="play" size="11" />{{ formatCount(video.playCount) }}</span>
        <span><van-icon name="chat" size="11" />{{ formatCount(video.favoriteCount) }}</span>
      </div>
    </div>
    <div class="video-card__info">
      <div class="video-card__title">{{ video.title }}</div>
      <div class="video-card__meta">
        <span class="video-card__author">{{ video.nickName }}</span>
        <span class="video-card__date">{{ formatDate(video.createTime) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { formatDuration, formatCount, formatDate } from '../../utils/fileUpload'
import { fileUrl } from '../../config'
import { handleVideoClick } from '../../utils/video'

const props = defineProps({
  video: { type: Object, required: true }
})

const router = useRouter()

const handleClick = () => {
  handleVideoClick(props.video, router)
}
</script>

<style scoped>
.video-card {
  display: flex;
  flex-direction: column;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.video-card__cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
  overflow: hidden;
  background: var(--graph_bg_thin);
  box-shadow: inset 0 0 0 1px rgba(24, 25, 28, 0.03);
  transition: transform 0.18s ease;
}

.video-card:active .video-card__cover {
  transform: scale(0.98);
}

.video-card__cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.video-card__vip {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 2;
}

.video-card__duration {
  position: absolute;
  right: 6px;
  bottom: 6px;
  padding: 2px 6px;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  color: #fff;
  font-size: 10px;
  line-height: 1.2;
  border-radius: 5px;
}

.video-card__stats {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  gap: 10px;
  padding: 18px 6px 6px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.55));
  color: #fff;
  font-size: 10px;
}

.video-card__stats span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

.video-card__info {
  padding: 7px 2px 0;
}

.video-card__title {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.45;
  color: var(--text1);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-all;
}

.video-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 5px;
}

.video-card__author {
  font-size: 11px;
  color: var(--text3);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.video-card__date {
  font-size: 10px;
  color: var(--text4);
  flex-shrink: 0;
}
</style>
