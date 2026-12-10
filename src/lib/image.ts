// 홈페이지는 S3 이미지를 최적화 없이 원본 그대로 보여주므로, 업로드 전에 webp로 줄여 보낸다.
const MAX_EDGE = 2560
// 로고·글자 그래픽이 많은 PNG는 경계가 번지지 않게 품질을 높인다.
const PNG_QUALITY = 0.92
const PHOTO_QUALITY = 0.82
// 벡터·애니메이션은 canvas로 그리면 깨지므로 그대로 둔다.
const SKIP_TYPES = new Set(['image/svg+xml', 'image/gif'])

// createImageBitmap은 첫 프레임만 읽으므로, VP8X 헤더에 애니메이션 플래그가 있는 webp는 그대로 둔다.
async function isAnimatedWebp(file: File) {
  const header = new Uint8Array(await file.slice(0, 21).arrayBuffer())
  return String.fromCharCode(...header.subarray(12, 16)) === 'VP8X' && (header[20] & 0x02) !== 0
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', quality)
  })
}

// 이미지 파일 하나를 webp로 바꾼다. 변환할 필요가 없거나 실패하거나 더 커지면 원본을 돌려준다.
export async function toWebpFile(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || SKIP_TYPES.has(file.type)) return file

  let bitmap: ImageBitmap | undefined
  try {
    if (file.type === 'image/webp' && (await isAnimatedWebp(file))) return file
    // 변환하면 EXIF가 사라지므로 휴대폰 사진의 회전을 픽셀에 반영해 둔다.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    // 이미 webp인데 줄일 필요도 없으면 다시 압축해 화질만 잃는다.
    if (file.type === 'image/webp' && scale === 1) return file

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const context = canvas.getContext('2d')
    if (!context) return file
    // 기본값(low)은 크게 줄일 때 글자·가는 선이 계단처럼 깨진다.
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const blob = await canvasToWebp(canvas, file.type === 'image/png' ? PNG_QUALITY : PHOTO_QUALITY)
    // Safari는 canvas 메모리 한도가 작아 바로 돌려준다.
    canvas.width = 0
    canvas.height = 0
    // webp 인코딩을 지원하지 않는 브라우저(Safari 등)는 PNG를 돌려주므로 원본을 쓴다.
    if (blob?.type !== 'image/webp' || blob.size >= file.size) return file

    const baseName = file.name.replace(/\.[^.]+$/, '')
    return new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: file.lastModified,
    })
  } catch {
    return file
  } finally {
    bitmap?.close()
  }
}

// FormData의 파일 값을 모두 toWebpFile로 바꾼 새 FormData를 만든다. 필드 순서는 유지한다.
// 원본 해상도로 디코딩한 이미지가 장당 수십~100MB라, 여러 장을 동시에 열지 않도록 한 장씩 변환한다.
export async function compressFormDataImages(formData: FormData): Promise<FormData> {
  const entries: [string, FormDataEntryValue][] = []
  formData.forEach((value, key) => {
    entries.push([key, value])
  })

  const result = new FormData()
  for (const [key, value] of entries) {
    result.append(key, typeof value === 'string' ? value : await toWebpFile(value))
  }
  return result
}
