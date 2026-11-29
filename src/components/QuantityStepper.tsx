'use client'

interface QuantityStepperProps {
  value: number
  min?: number
  max?: number
  onChange: (value: number) => void
  disabled?: boolean
  size?: 'sm' | 'md'
}

export default function QuantityStepper({
  value,
  min = 1,
  max = 20,
  onChange,
  disabled = false,
  size = 'md',
}: QuantityStepperProps) {
  const btnCls =
    size === 'sm'
      ? 'w-9 h-9 text-base'
      : 'w-10 h-10 text-lg'
  const inputCls =
    size === 'sm'
      ? 'w-9 text-sm'
      : 'w-10 text-base'

  function decrement() {
    if (value > min) onChange(value - 1)
  }
  function increment() {
    if (value < max) onChange(value + 1)
  }
  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const n = parseInt(e.target.value, 10)
    if (!isNaN(n)) onChange(Math.min(max, Math.max(min, n)))
  }

  return (
    <div className="flex items-center gap-1" role="group" aria-label="الكمية">
      <button
        type="button"
        onClick={decrement}
        disabled={disabled || value <= min}
        aria-label="تقليل الكمية"
        className={`${btnCls} flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-gray-700 transition-colors`}
      >
        −
      </button>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={handleInput}
        disabled={disabled}
        aria-label="عدد القطع"
        className={`${inputCls} text-center border border-gray-200 rounded-lg py-1 bg-white font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:opacity-40 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
      />
      <button
        type="button"
        onClick={increment}
        disabled={disabled || value >= max}
        aria-label="زيادة الكمية"
        className={`${btnCls} flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-gray-700 transition-colors`}
      >
        +
      </button>
    </div>
  )
}
