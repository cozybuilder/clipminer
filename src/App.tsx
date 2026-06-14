import { useEffect } from 'react'
import AppLayout from '@/layouts/AppLayout'
import Dashboard from '@/pages/Dashboard'
import VideoDetail from '@/pages/VideoDetail'
import Settings from '@/pages/Settings'
import Download from '@/pages/Download'
import ProducedVideos from '@/pages/ProducedVideos'
import { useNavigationStore } from '@/stores/navigationStore'
import { useDashboardStore } from '@/stores/dashboardStore'

export default function App() {
  const { currentPage } = useNavigationStore()
  const { loadVideos } = useDashboardStore()

  useEffect(() => {
    loadVideos()
  }, [loadVideos])

  return (
    <AppLayout>
      {currentPage === 'dashboard' && <Dashboard />}
      {currentPage === 'video-detail' && <VideoDetail />}
      {currentPage === 'settings' && <Settings />}
      {currentPage === 'download' && <Download />}
      {currentPage === 'produced' && <ProducedVideos />}
    </AppLayout>
  )
}
