// 서버 전용: Claude API 호출
// ANTHROPIC_API_KEY 는 서버 환경 변수에만 둡니다. (브라우저 코드·Git 저장소에 절대 넣지 않기)
import Anthropic from '@anthropic-ai/sdk'

let client
const getClient = () => (client ??= new Anthropic()) // ANTHROPIC_API_KEY 를 자동으로 읽습니다.

export const MODEL = process.env.AI_MODEL || 'claude-opus-5-5'
const EFFORT = process.env.AI_EFFORT || 'high' // low | medium | high | xhigh | max

export class AIError extends Error {
  constructor(message, status = 502) {
    super(message)
    this.status = status
  }
}

// system + 사용자 메시지를 보내고, schema 모양의 JSON 결과를 돌려받습니다.
export async function runStructured({ system, prompt, schema }) {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new AIError('서버에 AI API 키(ANTHROPIC_API_KEY)가 설정되지 않았습니다. docs/01-설치-및-배포.md 를 참고해 관리자가 설정해 주세요.', 503)
  }
  let response
  try {
    response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system,
      messages: [{ role: 'user', content: prompt }],
      output_config: { effort: EFFORT, format: { type: 'json_schema', schema } },
      // 안전 분류기가 요청을 거절하면 Anthropic 권장 모델로 자동 재시도
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    })
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) throw new AIError('서버의 AI API 키가 올바르지 않습니다. 관리자에게 문의하세요.', 500)
    if (error instanceof Anthropic.RateLimitError) throw new AIError('AI 사용량이 일시적으로 많습니다. 잠시 후 다시 시도해 주세요.', 429)
    if (error instanceof Anthropic.BadRequestError) throw new AIError(`AI 요청 형식 오류: ${error.message}`, 400)
    if (error instanceof Anthropic.APIError) throw new AIError(`AI 서비스 오류 (${error.status})`, 502)
    throw new AIError('AI 서비스에 연결하지 못했습니다.', 502)
  }

  if (response.stop_reason === 'refusal') throw new AIError('AI가 이 요청을 처리하지 않았습니다. 질문이나 자료를 바꿔 다시 시도해 주세요.', 422)
  if (response.stop_reason === 'max_tokens') throw new AIError('자료가 너무 많아 답변이 잘렸습니다. 범위를 좁혀 다시 시도해 주세요.', 422)

  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
  let result
  try {
    result = JSON.parse(text)
  } catch {
    throw new AIError('AI 응답을 해석하지 못했습니다. 다시 시도해 주세요.', 502)
  }
  return {
    result,
    usage: {
      model: response.model,
      inputTokens: response.usage?.input_tokens ?? 0,
      outputTokens: response.usage?.output_tokens ?? 0,
    },
  }
}
