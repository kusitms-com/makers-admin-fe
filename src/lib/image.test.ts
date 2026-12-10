import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compressFormDataImages, toWebpFile } from './image'

// jsdom에는 createImageBitmap·canvas 인코딩이 없어 브라우저 동작을 흉내 낸다.
function mockImage({ width, height }: { width: number; height: number }) {
  const close = vi.fn()
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }))
  return { close }
}

function mockCanvas(output: { size: number; type?: string } | null) {
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D)
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    callback,
  ) {
    callback(
      output
        ? new Blob([new Uint8Array(output.size)], { type: output.type ?? 'image/webp' })
        : null,
    )
  })
  return { drawImage, toBlob }
}

function makeFile(name: string, type: string, size = 1000) {
  return new File([new Uint8Array(size)], name, { type })
}

describe('toWebpFile', () => {
  beforeEach(() => {
    mockImage({ width: 800, height: 600 })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('JPG를 webp로 바꾸고 확장자와 type을 교체한다', async () => {
    const { toBlob } = mockCanvas({ size: 300 })

    const result = await toWebpFile(makeFile('photo.final.JPG', 'image/jpeg'))

    expect(result.name).toBe('photo.final.webp')
    expect(result.type).toBe('image/webp')
    expect(result.size).toBe(300)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.82)
    expect(createImageBitmap).toHaveBeenCalledWith(expect.any(File), {
      imageOrientation: 'from-image',
    })
  })

  it('PNG는 더 높은 품질로 변환한다', async () => {
    const { toBlob } = mockCanvas({ size: 300 })

    await toWebpFile(makeFile('logo.png', 'image/png'))

    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.92)
  })

  it('긴 변이 2560px을 넘으면 비율을 유지해 줄인다', async () => {
    mockImage({ width: 5120, height: 2880 })
    const { drawImage } = mockCanvas({ size: 300 })

    await toWebpFile(makeFile('wide.jpg', 'image/jpeg'))

    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2560, 1440)
  })

  it.each([
    ['icon.svg', 'image/svg+xml'],
    ['anim.gif', 'image/gif'],
    ['doc.pdf', 'application/pdf'],
  ])('%s는 변환하지 않는다', async (name, type) => {
    const file = makeFile(name, type)

    await expect(toWebpFile(file)).resolves.toBe(file)
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('2560px 이하인 webp는 다시 압축하지 않는다', async () => {
    const { toBlob } = mockCanvas({ size: 300 })
    const file = makeFile('already.webp', 'image/webp')

    await expect(toWebpFile(file)).resolves.toBe(file)
    expect(toBlob).not.toHaveBeenCalled()
  })

  it('애니메이션 webp는 크기와 관계없이 그대로 둔다', async () => {
    mockImage({ width: 5120, height: 2880 })
    const header = new Uint8Array(30)
    header.set(new TextEncoder().encode('RIFF'), 0)
    header.set(new TextEncoder().encode('WEBPVP8X'), 8)
    header[20] = 0x02
    const file = new File([header], 'anim.webp', { type: 'image/webp' })

    await expect(toWebpFile(file)).resolves.toBe(file)
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('정지 webp는 2560px을 넘으면 줄인다', async () => {
    mockImage({ width: 5120, height: 2880 })
    const { drawImage } = mockCanvas({ size: 300 })
    const header = new Uint8Array(1000)
    header.set(new TextEncoder().encode('RIFF'), 0)
    header.set(new TextEncoder().encode('WEBPVP8X'), 8)

    const result = await toWebpFile(new File([header], 'big.webp', { type: 'image/webp' }))

    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2560, 1440)
    expect(result.size).toBe(300)
  })

  it('이미지를 읽지 못하면 원본을 돌려준다', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode failed')))
    const file = makeFile('broken.jpg', 'image/jpeg')

    await expect(toWebpFile(file)).resolves.toBe(file)
  })

  it('인코딩 결과가 없으면 원본을 돌려준다', async () => {
    mockCanvas(null)
    const file = makeFile('photo.jpg', 'image/jpeg')

    await expect(toWebpFile(file)).resolves.toBe(file)
  })

  it('브라우저가 webp 대신 PNG를 만들면 원본을 돌려준다', async () => {
    mockCanvas({ size: 300, type: 'image/png' })
    const file = makeFile('photo.jpg', 'image/jpeg')

    await expect(toWebpFile(file)).resolves.toBe(file)
  })

  it('결과가 원본보다 크면 원본을 돌려준다', async () => {
    mockCanvas({ size: 2000 })
    const file = makeFile('small.png', 'image/png')

    await expect(toWebpFile(file)).resolves.toBe(file)
  })
})

describe('compressFormDataImages', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('파일만 변환하고 문자열 필드와 순서는 그대로 둔다', async () => {
    mockImage({ width: 800, height: 600 })
    mockCanvas({ size: 300 })
    const formData = new FormData()
    formData.append('name', '밋업데이')
    formData.append('activities[0].imageFile1', makeFile('a.jpg', 'image/jpeg'))
    formData.append('planner', '김기획')
    formData.append('planner', '이기획')

    const result = await compressFormDataImages(formData)

    const entries: [string, FormDataEntryValue][] = []
    result.forEach((value, key) => {
      entries.push([key, value])
    })
    expect(entries.map(([key]) => key)).toEqual([
      'name',
      'activities[0].imageFile1',
      'planner',
      'planner',
    ])
    expect(result.getAll('planner')).toEqual(['김기획', '이기획'])
    expect((result.get('activities[0].imageFile1') as File).name).toBe('a.webp')
  })

  it('한 장의 인코딩과 해제가 끝난 뒤 다음 장을 디코딩한다', async () => {
    const log: string[] = []
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(() => {
        log.push('decode')
        return Promise.resolve({ width: 800, height: 600, close: () => log.push('close') })
      }),
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      log.push('encode')
      // 실제 인코딩처럼 나중에 끝나게 해야 병렬 처리를 잡아낼 수 있다.
      setTimeout(() => {
        callback(new Blob([new Uint8Array(300)], { type: 'image/webp' }))
      }, 0)
    })
    const formData = new FormData()
    formData.append('first', makeFile('a.jpg', 'image/jpeg'))
    formData.append('second', makeFile('b.jpg', 'image/jpeg'))

    await compressFormDataImages(formData)

    expect(log).toEqual(['decode', 'encode', 'close', 'decode', 'encode', 'close'])
  })
})
