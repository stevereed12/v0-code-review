"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="border border-[#262620] overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-[#0a0a0a] transition-colors"
      >
        <span className="font-mono text-sm text-[#f4f0e6]">{question}</span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-[#c8ff00] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#6e6a5e] shrink-0" />
        )}
      </button>
      {isOpen && (
        <div className="px-4 pb-4 text-sm text-[#6e6a5e] leading-relaxed">
          {answer}
        </div>
      )}
    </div>
  )
}

export function FaqList({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <FAQItem key={item.question} question={item.question} answer={item.answer} />
      ))}
    </div>
  )
}
