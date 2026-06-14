import { useState, useRef, useEffect } from 'react'
import { Heart, Eye, MessageCircle, Star, Check } from 'lucide-react'
import type { Video } from '@/types/video'
import { formatNumber, formatDate } from '@/utils/format'
import { toVideoSrc } from '@/utils/media'
import PlatformBadge from './PlatformBadge'

interface Props {
  video: Video
  onToggleFavorite: (id: string) => void
  onClick: (id: string) => void
  selected?: boolean
  onToggleSelect?: (id: string) => void
}

export default function VideoCard({ video, onToggleFavorite, onClick, selected, onToggleSelect }: Props) {
  const [hover, setHover] = useState(false)
  const hasLocalVideo = !!video.localFilePath
  const displayTitle = video.translatedTitle || video.originalTitle || video.title

  // 언마운트(삭제 등) 시 재생 중 video의 파일 핸들을 해제해 삭제 EBUSY를 방지한다.
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => () => {
    const el = videoRef.current
    if (el) { try { el.pause(); el.removeAttribute('src'); el.load() } catch { /* noop */ } }
  }, [])

  return (
    <div
      onClick={() => onClick(video.id)}
      className={`group relative bg-card border rounded-card overflow-hidden transition-all duration-200 cursor-pointer ${
        selected
          ? 'border-primary ring-2 ring-primary/50'
          : 'border-border hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5'
      }`}
    >
      {/* Thumbnail */}
      <div
        className="relative aspect-[9/16] overflow-hidden bg-border"
        onMouseEnter={() => hasLocalVideo && setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        {hasLocalVideo && hover ? (
          <video
            ref={videoRef}
            src={toVideoSrc(video.localFilePath)}
            className="w-full h-full object-cover"
            autoPlay
            muted
            loop
            playsInline
          />
        ) : (
          <img
            src={video.thumbnailUrl}
            alt={displayTitle}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"%3E%3Crect fill="%231A1D26" width="400" height="600"/%3E%3Ctext fill="%239AA4B2" font-family="sans-serif" font-size="24" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3ENo Image%3C/text%3E%3C/svg%3E'
            }}
          />
        )}
        {/* Selection checkbox (선택 시 항상 표시, 평소엔 hover 시 표시) */}
        {onToggleSelect && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggleSelect(video.id)
            }}
            className={`absolute top-2 left-2 z-10 w-6 h-6 rounded-md flex items-center justify-center border transition-all ${
              selected
                ? 'bg-primary border-primary text-white opacity-100'
                : 'bg-black/40 border-white/70 text-transparent opacity-0 group-hover:opacity-100'
            }`}
            title={selected ? '선택 해제' : '선택'}
          >
            <Check size={14} />
          </button>
        )}
        {/* Favorite button */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleFavorite(video.id)
          }}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors"
        >
          <Star
            size={16}
            className={video.isFavorite ? 'fill-primary text-primary' : 'text-white/70'}
          />
        </button>
        {/* Platform badge overlay (선택 체크박스와 겹치지 않게 하단 좌측) */}
        <div className="absolute bottom-2 left-2">
          <PlatformBadge platform={video.platform} />
        </div>
      </div>

      {/* Info */}
      <div className="p-3 space-y-2">
        <p className="text-text text-sm font-medium leading-snug line-clamp-2">{displayTitle}</p>
        {video.productName && (
          <p className="text-subtext text-xs truncate">{video.productName}</p>
        )}

        {/* Stats */}
        <div className="flex items-center gap-3 text-subtext text-xs pt-1">
          <span className="flex items-center gap-1">
            <Eye size={12} />
            {formatNumber(video.viewsCount)}
          </span>
          <span className="flex items-center gap-1">
            <Heart size={12} />
            {formatNumber(video.likesCount)}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle size={12} />
            {formatNumber(video.commentsCount)}
          </span>
        </div>

        <p className="text-subtext/60 text-xs">{formatDate(video.uploadedAt)}</p>
      </div>
    </div>
  )
}
