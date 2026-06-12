import type { Platform } from '@/types/video'
import { PLATFORM_LABELS, PLATFORM_COLORS } from '@/constants/platforms'

interface Props {
  platform: Platform
}

export default function PlatformBadge({ platform }: Props) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${PLATFORM_COLORS[platform]}`}
    >
      {PLATFORM_LABELS[platform]}
    </span>
  )
}
