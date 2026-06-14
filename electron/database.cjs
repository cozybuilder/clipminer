const path = require('path')
const fs = require('fs')
const Database = require('better-sqlite3')
const { toKoreanTitle, toKoreanTag, extractHashtags } = require('./titleTranslate.cjs')

let db = null
// DB가 위치할 데이터 디렉터리. 기본값은 개발용(process.cwd()/data),
// 패키징 환경에서는 initDb(customDataDir)로 userData 경로를 주입한다.
let dataDir = path.join(process.cwd(), 'data')

function getDbPath() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
  return path.join(dataDir, 'clipminer.sqlite')
}

function initDb(customDataDir) {
  if (customDataDir) dataDir = customDataDir
  const dbPath = getDbPath()
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  createTables()
  migrateDb()
  seedData()
  backfillTranslatedTitles()
  backfillTags()
  backfillTagTranslations()
  return dbPath
}

// 태그의 한국어 번역(tags.translated)을 1회 채운다.
// 대상: 비었거나 / 원본(중국어)과 동일하거나 / 한자가 남은 경우. (멱등 — 매핑 실패 태그는 ''로 두고 화면에서 중국어를 메인 표시)
function backfillTagTranslations() {
  const hasCJK = (t) => /[㐀-䶿一-鿿豈-﫿]/.test(String(t || ''))
  const rows = db.prepare('SELECT id, name, translated FROM tags').all()
  const upd = db.prepare(`UPDATE tags SET translated = ?, updated_at = datetime('now') WHERE id = ?`)
  const tx = db.transaction(() => {
    for (const r of rows) {
      const tt = r.translated || ''
      if (!tt || tt === r.name || hasCJK(tt)) {
        const ko = toKoreanTag(r.name)
        if (ko && ko !== tt) upd.run(ko, r.id)
      }
    }
  })
  tx()
}

// 태그가 없는 기존 영상 중 original_title에 #해시태그가 남아 있으면 추출해 tags로 채운다.
// 이미 태그가 있는 영상(시드·수동 태그)은 건드리지 않는다. (멱등)
function backfillTags() {
  const rows = db.prepare('SELECT id, title, original_title FROM videos').all()
  const countTags = db.prepare('SELECT COUNT(*) AS c FROM video_tags WHERE video_id = ?')
  const insertTag = db.prepare(`INSERT OR IGNORE INTO tags (name) VALUES (?)`)
  const insertVideoTag = db.prepare(`
    INSERT OR IGNORE INTO video_tags (video_id, tag_id)
    VALUES (?, (SELECT id FROM tags WHERE name = ?))
  `)
  const tx = db.transaction(() => {
    for (const r of rows) {
      if (countTags.get(r.id).c > 0) continue
      const src = r.original_title || r.title || ''
      if (!src.includes('#')) continue
      for (const name of extractHashtags(src)) {
        const t = name.trim()
        if (!t) continue
        insertTag.run(t)
        insertVideoTag.run(r.id, t)
      }
    }
  })
  tx()
}

// 기존 행의 translated_title을 한국어 관리용 제목으로 1회 정리한다.
// 대상: 비었거나 / 원문(중국어)과 동일하거나 / 한자가 남아있는 행. (멱등 — 정리되면 재실행 안 됨)
function backfillTranslatedTitles() {
  const hasCJK = (t) => /[㐀-䶿一-鿿豈-﫿]/.test(String(t || ''))
  const rows = db.prepare('SELECT id, title, original_title, translated_title FROM videos').all()
  const upd = db.prepare(`UPDATE videos SET translated_title = ?, updated_at = datetime('now') WHERE id = ?`)
  const tx = db.transaction(() => {
    for (const r of rows) {
      const orig = r.original_title || r.title || ''
      const tt = r.translated_title || ''
      if (!tt || tt === orig || hasCJK(tt)) {
        const ko = toKoreanTitle(orig)
        if (ko && ko !== tt) upd.run(ko, r.id)
      }
    }
  })
  tx()
}

function migrateDb() {
  const cols = db.pragma('table_info(videos)').map(c => c.name)
  if (!cols.includes('download_status')) {
    db.exec(`ALTER TABLE videos ADD COLUMN download_status TEXT DEFAULT 'not_downloaded'`)
  }
  if (!cols.includes('local_file_path')) {
    db.exec(`ALTER TABLE videos ADD COLUMN local_file_path TEXT DEFAULT ''`)
  }
  if (!cols.includes('downloaded_at')) {
    db.exec(`ALTER TABLE videos ADD COLUMN downloaded_at TEXT DEFAULT ''`)
  }
  // 제목 이중화: original_title(원본)·translated_title(번역). 기존 행은 title을 원본으로 백필.
  if (!cols.includes('original_title')) {
    db.exec(`ALTER TABLE videos ADD COLUMN original_title TEXT DEFAULT ''`)
    db.exec(`UPDATE videos SET original_title = title WHERE original_title IS NULL OR original_title = ''`)
  }
  if (!cols.includes('translated_title')) {
    db.exec(`ALTER TABLE videos ADD COLUMN translated_title TEXT DEFAULT ''`)
  }
  // 태그 한국어 번역 컬럼
  const tagCols = db.pragma('table_info(tags)').map(c => c.name)
  if (!tagCols.includes('translated')) {
    db.exec(`ALTER TABLE tags ADD COLUMN translated TEXT DEFAULT ''`)
  }
  // 제작 상태: is_produced / produced_at / production_note (v0.1 추가개발)
  if (!cols.includes('is_produced')) {
    db.exec(`ALTER TABLE videos ADD COLUMN is_produced INTEGER DEFAULT 0`)
  }
  if (!cols.includes('produced_at')) {
    db.exec(`ALTER TABLE videos ADD COLUMN produced_at TEXT DEFAULT ''`)
  }
  if (!cols.includes('production_note')) {
    db.exec(`ALTER TABLE videos ADD COLUMN production_note TEXT DEFAULT ''`)
  }
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      platform    TEXT    NOT NULL,
      video_url   TEXT    NOT NULL,
      title       TEXT,
      original_title   TEXT DEFAULT '',
      translated_title TEXT DEFAULT '',
      product_name TEXT,
      thumbnail_url TEXT,
      views_count  INTEGER DEFAULT 0,
      likes_count  INTEGER DEFAULT 0,
      comments_count INTEGER DEFAULT 0,
      uploaded_at TEXT,
      is_favorite  INTEGER DEFAULT 0,
      is_saved     INTEGER DEFAULT 0,
      memo        TEXT    DEFAULT '',
      download_status TEXT DEFAULT 'not_downloaded',
      local_file_path TEXT DEFAULT '',
      downloaded_at TEXT DEFAULT '',
      is_produced     INTEGER DEFAULT 0,
      produced_at     TEXT DEFAULT '',
      production_note TEXT DEFAULT '',
      created_at  TEXT    DEFAULT (datetime('now')),
      updated_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tags (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL UNIQUE,
      translated TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS video_tags (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id   INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      tag_id     INTEGER NOT NULL REFERENCES tags(id)   ON DELETE CASCADE,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(video_id, tag_id)
    );

    CREATE TABLE IF NOT EXISTS produced_videos (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      source_video_id INTEGER REFERENCES videos(id) ON DELETE SET NULL,
      title           TEXT NOT NULL,
      local_file_path TEXT NOT NULL,
      platform        TEXT DEFAULT '',
      upload_url      TEXT DEFAULT '',
      memo            TEXT DEFAULT '',
      created_at      TEXT DEFAULT (datetime('now')),
      uploaded_at     TEXT DEFAULT ''
    );
  `)
}

const SEED_VIDEOS = [
  {
    platform: 'douyin',
    video_url: 'https://www.douyin.com/video/example1',
    title: '미니 에어프라이어 실사용 후기 🔥',
    product_name: '미니 에어프라이어',
    thumbnail_url: 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=400&h=600&fit=crop',
    views_count: 4820000,
    likes_count: 231000,
    comments_count: 8420,
    uploaded_at: '2026-05-28',
    is_favorite: 1,
    is_saved: 1,
    memo: '에어프라이어 리뷰 영상, 음식 노출 타이밍 참고',
    tags: ['주방', '에어프라이어', '리뷰'],
  },
  {
    platform: 'xiaohongshu',
    video_url: 'https://www.xiaohongshu.com/explore/example2',
    title: '요즘 핫한 LED 마스크 언박싱',
    product_name: 'LED 마스크',
    thumbnail_url: 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=400&h=600&fit=crop',
    views_count: 2100000,
    likes_count: 187000,
    comments_count: 5300,
    uploaded_at: '2026-06-01',
    is_favorite: 0,
    is_saved: 1,
    memo: '',
    tags: ['뷰티', 'LED', '스킨케어'],
  },
  {
    platform: 'douyin',
    video_url: 'https://www.douyin.com/video/example3',
    title: '자동 커피머신 1분 완전정복',
    product_name: '자동 커피머신',
    thumbnail_url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=600&fit=crop',
    views_count: 9340000,
    likes_count: 520000,
    comments_count: 21000,
    uploaded_at: '2026-05-15',
    is_favorite: 1,
    is_saved: 1,
    memo: '조회수 대비 좋아요율 최상, 커피 제품에 활용',
    tags: ['커피', '주방가전', '인기'],
  },
  {
    platform: 'xiaohongshu',
    video_url: 'https://www.xiaohongshu.com/explore/example4',
    title: '접이식 러닝머신 솔직 리뷰',
    product_name: '접이식 러닝머신',
    thumbnail_url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=600&fit=crop',
    views_count: 1560000,
    likes_count: 98000,
    comments_count: 3200,
    uploaded_at: '2026-06-03',
    is_favorite: 0,
    is_saved: 0,
    memo: '',
    tags: ['운동', '홈트', '러닝머신'],
  },
  {
    platform: 'douyin',
    video_url: 'https://www.douyin.com/video/example5',
    title: '무선 청소기 흡입력 테스트 💨',
    product_name: '무선 청소기',
    thumbnail_url: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400&h=600&fit=crop',
    views_count: 6700000,
    likes_count: 340000,
    comments_count: 12500,
    uploaded_at: '2026-05-20',
    is_favorite: 1,
    is_saved: 1,
    memo: '흡입력 비교 포맷 매우 효과적',
    tags: ['청소', '가전', '무선'],
  },
  {
    platform: 'xiaohongshu',
    video_url: 'https://www.xiaohongshu.com/explore/example6',
    title: '냉장고 정리함 세트 하울',
    product_name: '냉장고 정리함',
    thumbnail_url: 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&h=600&fit=crop',
    views_count: 880000,
    likes_count: 72000,
    comments_count: 1800,
    uploaded_at: '2026-06-05',
    is_favorite: 0,
    is_saved: 1,
    memo: '',
    tags: ['정리', '주방', '하울'],
  },
  {
    platform: 'douyin',
    video_url: 'https://www.douyin.com/video/example7',
    title: '스마트 체중계 연동 앱 시연',
    product_name: '스마트 체중계',
    thumbnail_url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=600&fit=crop',
    views_count: 3200000,
    likes_count: 156000,
    comments_count: 6700,
    uploaded_at: '2026-05-25',
    is_favorite: 0,
    is_saved: 0,
    memo: '',
    tags: ['건강', '스마트', '다이어트'],
  },
  {
    platform: 'xiaohongshu',
    video_url: 'https://www.xiaohongshu.com/explore/example8',
    title: '보습 크림 7일 사용 전후 비교',
    product_name: '보습 크림',
    thumbnail_url: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&h=600&fit=crop',
    views_count: 5400000,
    likes_count: 410000,
    comments_count: 18200,
    uploaded_at: '2026-05-18',
    is_favorite: 1,
    is_saved: 1,
    memo: '전후 비교 포맷, 뷰티 제품에 최적',
    tags: ['뷰티', '스킨케어', '보습'],
  },
]

function seedData() {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM videos').get()
  if (count.cnt > 0) return

  const insertVideo = db.prepare(`
    INSERT INTO videos (platform, video_url, title, product_name, thumbnail_url,
      views_count, likes_count, comments_count, uploaded_at, is_favorite, is_saved, memo)
    VALUES (@platform, @video_url, @title, @product_name, @thumbnail_url,
      @views_count, @likes_count, @comments_count, @uploaded_at, @is_favorite, @is_saved, @memo)
  `)
  const insertTag = db.prepare(`
    INSERT OR IGNORE INTO tags (name) VALUES (?)
  `)
  const insertVideoTag = db.prepare(`
    INSERT OR IGNORE INTO video_tags (video_id, tag_id)
    VALUES (?, (SELECT id FROM tags WHERE name = ?))
  `)

  const seedAll = db.transaction(() => {
    for (const v of SEED_VIDEOS) {
      const { tags, ...fields } = v
      const result = insertVideo.run(fields)
      const videoId = result.lastInsertRowid
      for (const tag of tags) {
        insertTag.run(tag)
        insertVideoTag.run(videoId, tag)
      }
    }
  })
  seedAll()
}

function rowToVideo(row) {
  if (!row) return null
  const tagRows = db
    .prepare(`SELECT t.name, t.translated FROM tags t JOIN video_tags vt ON vt.tag_id = t.id WHERE vt.video_id = ?`)
    .all(row.id)
  const tags = tagRows.map(r => r.name)
  const tagList = tagRows.map(r => ({ original: r.name, translated: r.translated || '' }))

  return {
    id: String(row.id),
    platform: row.platform,
    videoUrl: row.video_url,
    title: row.title || '',
    originalTitle: row.original_title || row.title || '',
    translatedTitle: row.translated_title || '',
    productName: row.product_name || '',
    thumbnailUrl: row.thumbnail_url || '',
    viewsCount: row.views_count,
    likesCount: row.likes_count,
    commentsCount: row.comments_count,
    uploadedAt: row.uploaded_at || '',
    isFavorite: row.is_favorite === 1,
    isSaved: row.is_saved === 1,
    memo: row.memo || '',
    tags,
    tagList,
    downloadStatus: row.download_status || 'not_downloaded',
    localFilePath: row.local_file_path || '',
    downloadedAt: row.downloaded_at || '',
    isProduced: row.is_produced === 1,
    producedAt: row.produced_at || '',
    productionNote: row.production_note || '',
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
  }
}

function listVideos() {
  const rows = db.prepare('SELECT * FROM videos ORDER BY uploaded_at DESC').all()
  return rows.map(rowToVideo)
}

function getVideo(id) {
  const row = db.prepare('SELECT * FROM videos WHERE id = ?').get(Number(id))
  return rowToVideo(row)
}

function toggleFavorite(id) {
  db.prepare(`
    UPDATE videos
    SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END,
        updated_at  = datetime('now')
    WHERE id = ?
  `).run(Number(id))
  return getVideo(id)
}

// [번역 처리]
//   translated_title = 한국어 관리용 제목. 다운로드 경로는 main.cjs의 download:video 핸들러에서
//   toKoreanTitle(title)을 계산해 전달하며, 그 외 경로는 아래에서 toKoreanTitle로 변환한다.
//   외부 번역 API 연동 시 main 핸들러의 koTitle 계산부를 교체하면 된다.
function createVideo(input) {
  const existing = db.prepare('SELECT id FROM videos WHERE video_url = ?').get(input.video_url)
  if (existing) {
    return { error: 'duplicate', video: getVideo(String(existing.id)) }
  }

  const insert = db.prepare(`
    INSERT INTO videos (platform, video_url, title, original_title, translated_title, product_name, thumbnail_url,
      views_count, likes_count, comments_count, uploaded_at, is_favorite, is_saved, memo)
    VALUES (@platform, @video_url, @title, @original_title, @translated_title, @product_name, @thumbnail_url,
      @views_count, @likes_count, @comments_count, @uploaded_at, @is_favorite, @is_saved, @memo)
  `)
  const insertTag = db.prepare(`INSERT OR IGNORE INTO tags (name, translated) VALUES (?, ?)`)
  const insertVideoTag = db.prepare(`
    INSERT OR IGNORE INTO video_tags (video_id, tag_id)
    VALUES (?, (SELECT id FROM tags WHERE name = ?))
  `)

  const { tags = [], ...fields } = input
  const run = db.transaction(() => {
    const result = insert.run({
      platform: fields.platform,
      video_url: fields.video_url,
      title: fields.title || '',
      original_title: fields.original_title || fields.title || '',
      // translated_title이 지정되지 않은 경우(다운로드 핸들러 외 경로) 한국어 관리용 제목으로 변환.
      // 중국어 원문을 그대로 넣지 않는다(titleTranslate.toKoreanTitle).
      translated_title: fields.translated_title || toKoreanTitle(fields.original_title || fields.title || ''),
      product_name: fields.product_name || '',
      thumbnail_url: fields.thumbnail_url || '',
      views_count: Number(fields.views_count) || 0,
      likes_count: Number(fields.likes_count) || 0,
      comments_count: Number(fields.comments_count) || 0,
      uploaded_at: fields.uploaded_at || new Date().toISOString().slice(0, 10),
      is_favorite: fields.is_favorite ? 1 : 0,
      is_saved: 1,
      memo: fields.memo || '',
    })
    const videoId = result.lastInsertRowid
    for (const name of tags) {
      const t = name.trim()
      if (!t) continue
      insertTag.run(t, toKoreanTag(t))
      insertVideoTag.run(videoId, t)
    }
    return videoId
  })

  const videoId = run()
  return { error: null, video: getVideo(String(videoId)) }
}

function deleteVideo(id) {
  const numId = Number(id)
  const exists = db.prepare('SELECT id FROM videos WHERE id = ?').get(numId)
  if (!exists) return { success: false }

  const run = db.transaction(() => {
    db.prepare('DELETE FROM video_tags WHERE video_id = ?').run(numId)
    db.prepare('DELETE FROM videos WHERE id = ?').run(numId)
  })
  run()
  return { success: true }
}

function updateMemo(id, memo) {
  db.prepare(`
    UPDATE videos
    SET memo = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(memo, Number(id))
  return getVideo(id)
}

function updateTags(id, tagNames) {
  const insertTag = db.prepare(`INSERT OR IGNORE INTO tags (name, translated) VALUES (?, ?)`)
  const deleteVideoTags = db.prepare(`DELETE FROM video_tags WHERE video_id = ?`)
  const insertVideoTag = db.prepare(`
    INSERT OR IGNORE INTO video_tags (video_id, tag_id)
    VALUES (?, (SELECT id FROM tags WHERE name = ?))
  `)
  const updateTimestamp = db.prepare(`
    UPDATE videos SET updated_at = datetime('now') WHERE id = ?
  `)

  const apply = db.transaction(() => {
    deleteVideoTags.run(Number(id))
    for (const name of tagNames) {
      const trimmed = name.trim()
      if (!trimmed) continue
      insertTag.run(trimmed, toKoreanTag(trimmed))
      insertVideoTag.run(Number(id), trimmed)
    }
    updateTimestamp.run(Number(id))
  })
  apply()
  return getVideo(id)
}

function updateDownloadStatus(id, status) {
  const validStatuses = ['not_downloaded', 'downloaded', 'editing', 'uploaded', 'excluded']
  if (!validStatuses.includes(status)) return null
  const now = status === 'downloaded' ? `datetime('now')` : null
  if (now) {
    db.prepare(`
      UPDATE videos SET download_status = ?, downloaded_at = datetime('now'), updated_at = datetime('now') WHERE id = ?
    `).run(status, Number(id))
  } else {
    db.prepare(`
      UPDATE videos SET download_status = ?, updated_at = datetime('now') WHERE id = ?
    `).run(status, Number(id))
  }
  return getVideo(id)
}

function updateLocalFilePath(id, filePath) {
  db.prepare(`
    UPDATE videos SET local_file_path = ?, updated_at = datetime('now') WHERE id = ?
  `).run(filePath, Number(id))
  return getVideo(id)
}

// 제작 상태 토글: 체크 시 is_produced=1 + produced_at=now, 해제 시 is_produced=0 + produced_at=''.
// production_note는 전달값으로 항상 갱신(미전달 시 기존 유지).
function updateProductionStatus(id, isProduced, note) {
  const produced = isProduced ? 1 : 0
  if (note === undefined || note === null) {
    db.prepare(`
      UPDATE videos
      SET is_produced = ?, produced_at = CASE WHEN ? = 1 THEN datetime('now') ELSE '' END,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(produced, produced, Number(id))
  } else {
    db.prepare(`
      UPDATE videos
      SET is_produced = ?, produced_at = CASE WHEN ? = 1 THEN datetime('now') ELSE '' END,
          production_note = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(produced, produced, String(note), Number(id))
  }
  return getVideo(id)
}

// ── 제작영상(produced_videos) ────────────────────────────────────────────────
function rowToProduced(row) {
  if (!row) return null
  return {
    id: String(row.id),
    sourceVideoId: row.source_video_id != null ? String(row.source_video_id) : null,
    title: row.title || '',
    localFilePath: row.local_file_path || '',
    platform: row.platform || '',
    uploadUrl: row.upload_url || '',
    memo: row.memo || '',
    createdAt: row.created_at || '',
    uploadedAt: row.uploaded_at || '',
  }
}

function listProducedVideos() {
  const rows = db.prepare('SELECT * FROM produced_videos ORDER BY created_at DESC').all()
  return rows.map(rowToProduced)
}

function getProducedVideo(id) {
  return rowToProduced(db.prepare('SELECT * FROM produced_videos WHERE id = ?').get(Number(id)))
}

function createProducedVideo(input) {
  const r = db.prepare(`
    INSERT INTO produced_videos (source_video_id, title, local_file_path, platform, upload_url, memo, uploaded_at)
    VALUES (@source_video_id, @title, @local_file_path, @platform, @upload_url, @memo, @uploaded_at)
  `).run({
    source_video_id: input.source_video_id != null && input.source_video_id !== '' ? Number(input.source_video_id) : null,
    title: input.title || '',
    local_file_path: input.local_file_path || '',
    platform: input.platform || '',
    upload_url: input.upload_url || '',
    memo: input.memo || '',
    uploaded_at: input.uploaded_at || '',
  })
  return getProducedVideo(String(r.lastInsertRowid))
}

function updateProducedVideo(id, input) {
  db.prepare(`
    UPDATE produced_videos
    SET source_video_id = @source_video_id, title = @title, local_file_path = @local_file_path,
        platform = @platform, upload_url = @upload_url, memo = @memo, uploaded_at = @uploaded_at
    WHERE id = @id
  `).run({
    id: Number(id),
    source_video_id: input.source_video_id != null && input.source_video_id !== '' ? Number(input.source_video_id) : null,
    title: input.title || '',
    local_file_path: input.local_file_path || '',
    platform: input.platform || '',
    upload_url: input.upload_url || '',
    memo: input.memo || '',
    uploaded_at: input.uploaded_at || '',
  })
  return getProducedVideo(id)
}

function deleteProducedVideo(id) {
  const exists = db.prepare('SELECT id FROM produced_videos WHERE id = ?').get(Number(id))
  if (!exists) return { success: false }
  db.prepare('DELETE FROM produced_videos WHERE id = ?').run(Number(id))
  return { success: true }
}

function getDbFilePath() {
  return getDbPath()
}

module.exports = {
  initDb, listVideos, getVideo, createVideo, deleteVideo,
  toggleFavorite, updateMemo, updateTags, getDbFilePath,
  updateDownloadStatus, updateLocalFilePath, updateProductionStatus,
  listProducedVideos, getProducedVideo, createProducedVideo, updateProducedVideo, deleteProducedVideo,
}
