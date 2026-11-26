'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="text-2xl font-black">حدث خطأ غير متوقع</h1>
      <p className="text-gray-600">
        نعتذر عن ذلك. حاول مرة أخرى، وإذا استمرت المشكلة تواصل معنا.
      </p>
      <button
        onClick={reset}
        className="bg-brand-600 text-white px-5 py-2.5 rounded-lg font-medium"
      >
        إعادة المحاولة
      </button>
    </div>
  )
}