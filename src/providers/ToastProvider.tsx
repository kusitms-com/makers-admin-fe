import type { ReactNode } from 'react'
import { Toast } from '@/components/common/Toast'
import { useToastStore } from '@/hooks/common/useToast'

export function ToastProvider({ children }: { children: ReactNode }) {
  const toasts = useToastStore((state) => state.toasts)

  return (
    <>
      {children}
      {/* Figma 기준 화면 하단 중앙. 사이드바를 뺀 본문 영역의 가운데에 맞춘다. */}
      <div className="fixed bottom-[18px] left-[calc(50%+var(--spacing-sidebar)/2)] z-50 flex -translate-x-1/2 flex-col items-center gap-3">
        {toasts.map((item) => (
          <Toast
            key={item.id}
            type={item.type}
            message={item.message}
            className={
              item.leaving ? 'motion-safe:animate-toast-out' : 'motion-safe:animate-toast-in'
            }
          />
        ))}
      </div>
    </>
  )
}
