// The assistants' own icons, unmodified (see assets/ai-icons/SOURCE.txt).
import claude from "@/assets/ai-icons/claude-color.svg"
import deepseek from "@/assets/ai-icons/deepseek-color.svg"
import gemini from "@/assets/ai-icons/gemini-color.svg"
import mistral from "@/assets/ai-icons/mistral-color.svg"
import grok from "@/assets/ai-icons/grok.svg?raw"
import kimi from "@/assets/ai-icons/kimi.svg?raw"
import gpt from "@/assets/ai-icons/openai.svg?raw"
import qwen from "@/assets/ai-icons/qwen.svg?raw"

import type { AiId } from "../content"

const COLOUR: Partial<Record<AiId, string>> = { claude, gemini, deepseek, mistral }
// Monochrome files take the text colour, so they are inlined rather than linked.
const MONO: Partial<Record<AiId, string>> = { gpt, grok, qwen, kimi }

/** Decorative: the assistant's name is always written beside it. */
export default function AiIcon({ id, size }: { id: AiId; size: number }) {
  if (COLOUR[id]) return <img src={COLOUR[id]} alt="" width={size} height={size} className="shrink-0" />
  return (
    <span
      aria-hidden="true"
      className="block shrink-0 leading-none text-white"
      style={{ fontSize: size, width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: MONO[id] ?? "" }}
    />
  )
}
