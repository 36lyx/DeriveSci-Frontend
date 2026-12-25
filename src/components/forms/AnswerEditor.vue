<template>
  <div class="answer-editor">
    <n-empty v-if="!subprobs.length" description="暂无小题" size="small" class="answer-editor__empty">
      <template #extra>
        <n-button size="small" secondary @click="addSubprob">添加小题</n-button>
      </template>
    </n-empty>

    <div v-for="(sub, si) in subprobs" :key="sub.key" class="answer-editor__sub">
      <n-card size="small" :bordered="true" class="answer-editor__sub-card">
        <template #header>
          <n-flex align="center" justify="space-between" :wrap="false">
            <n-text strong>小题 {{ si + 1 }}</n-text>
            <n-button
              size="tiny"
              quaternary
              type="error"
              aria-label="删除小题"
              @click="removeSubprob(si)"
            >
              <template #icon>
                <n-icon :component="TrashOutline" />
              </template>
            </n-button>
          </n-flex>
        </template>

        <n-flex vertical :size="12">
          <n-form-item
            label="标签"
            :show-feedback="false"
            :label-placement="fieldLabelPlacement"
            :label-width="fieldLabelWidth"
          >
            <n-input
              v-model:value="sub.label"
              placeholder="可选，支持 Markdown；留空则使用默认标签"
              :input-props="{ spellcheck: false }"
            />
          </n-form-item>

          <n-form-item
            label="判定方式"
            :show-feedback="false"
            :label-placement="fieldLabelPlacement"
            :label-width="fieldLabelWidth"
          >
            <n-select v-model:value="sub.mode" :options="modeOptions" />
          </n-form-item>

          <n-form-item
            label="复变量"
            :show-feedback="false"
            :label-placement="fieldLabelPlacement"
            :label-width="fieldLabelWidth"
          >
            <div class="answer-editor__tags">
              <n-dynamic-tags v-model:value="sub.imagVariables" />
              <n-text depth="3" class="answer-editor__hint">
                默认全部变量为实数；在此添加视为复数的变量名
              </n-text>
            </div>
          </n-form-item>

          <n-form-item
            v-if="sub.mode === 'antiderivative'"
            label="积分变量"
            :show-feedback="false"
            :label-placement="fieldLabelPlacement"
            :label-width="fieldLabelWidth"
          >
            <div class="answer-editor__tags">
              <n-dynamic-tags v-model:value="sub.variables" />
              <n-text depth="3" class="answer-editor__hint">
                可选；留空则由判题器推断
              </n-text>
            </div>
          </n-form-item>

          <div class="answer-editor__tps">
            <n-flex align="center" justify="space-between" class="answer-editor__tps-head">
              <n-text depth="3">测试点</n-text>
              <n-button size="tiny" secondary @click="addTestpoint(si)">添加测试点</n-button>
            </n-flex>

            <n-empty
              v-if="!sub.testpoints.length"
              description="暂无测试点"
              size="small"
              class="answer-editor__tp-empty"
            />

            <div v-for="(tp, ti) in sub.testpoints" :key="tp.key" class="answer-editor__tp">
              <n-flex align="center" justify="space-between" class="answer-editor__tp-head">
                <n-text depth="3">测试点 {{ ti + 1 }}</n-text>
                <n-button
                  size="tiny"
                  quaternary
                  type="error"
                  aria-label="删除测试点"
                  @click="removeTestpoint(si, ti)"
                >
                  <template #icon>
                    <n-icon :component="TrashOutline" />
                  </template>
                </n-button>
              </n-flex>

              <n-form-item
                label="上下文"
                :show-feedback="false"
                :label-placement="fieldLabelPlacement"
                :label-width="fieldLabelWidth"
              >
                <div class="answer-editor__ctx">
                  <div
                    v-for="(pair, pi) in tp.context"
                    :key="pair.key"
                    class="answer-editor__ctx-row"
                  >
                    <n-input
                      v-model:value="pair.name"
                      placeholder="变量"
                      :input-props="{ spellcheck: false }"
                    />
                    <n-text depth="3">=</n-text>
                    <n-input
                      v-model:value="pair.value"
                      placeholder="值 / 表达式"
                      :input-props="{ spellcheck: false }"
                    />
                    <n-button
                      size="tiny"
                      quaternary
                      type="error"
                      aria-label="删除变量"
                      @click="removeContextPair(si, ti, pi)"
                    >
                      <template #icon>
                        <n-icon :component="TrashOutline" />
                      </template>
                    </n-button>
                  </div>
                  <n-button size="tiny" secondary @click="addContextPair(si, ti)">
                    添加变量
                  </n-button>
                </div>
              </n-form-item>

              <n-form-item
                label="标准答案"
                :show-feedback="false"
                :label-placement="fieldLabelPlacement"
                :label-width="fieldLabelWidth"
              >
                <n-input
                  v-model:value="tp.gold"
                  class="answer-editor__gold"
                  type="textarea"
                  :autosize="{ minRows: 1, maxRows: 4 }"
                  placeholder="标准答案字符串"
                  :input-props="{ spellcheck: false }"
                />
              </n-form-item>
            </div>
          </div>
        </n-flex>
      </n-card>
    </div>

    <n-button v-if="subprobs.length" block dashed @click="addSubprob">添加小题</n-button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  NButton,
  NCard,
  NDynamicTags,
  NEmpty,
  NFlex,
  NFormItem,
  NIcon,
  NInput,
  NSelect,
  NText,
} from 'naive-ui'
import type { SelectOption } from 'naive-ui'
import { TrashOutline } from '@vicons/ionicons5'

import type { AnswerMode, AnswerSchema } from '@/api/types'
import { useResponsive } from '@/composables/useResponsive'

const { mobile } = useResponsive()
const fieldLabelPlacement = computed(() => (mobile.value ? 'top' : 'left'))
const fieldLabelWidth = computed(() => (mobile.value ? 'auto' : 88))

interface ContextPairDraft {
  key: string
  name: string
  value: string
}

interface TestpointDraft {
  key: string
  context: ContextPairDraft[]
  gold: string
}

interface SubprobDraft {
  key: string
  label: string
  mode: AnswerMode
  imagVariables: string[]
  variables: string[]
  testpoints: TestpointDraft[]
}

const model = defineModel<AnswerSchema[]>({ default: () => [] })

let seq = 0
function nextKey(prefix: string) {
  seq += 1
  return `${prefix}-${seq}`
}

const modeOptions: SelectOption[] = [
  { label: '一般判定（exact）', value: 'exact' },
  { label: '积分式判定（antiderivative）', value: 'antiderivative' },
]

function emptyTestpoint(): TestpointDraft {
  return { key: nextKey('tp'), context: [], gold: '' }
}

function emptySubprob(): SubprobDraft {
  return {
    key: nextKey('sub'),
    label: '',
    mode: 'exact',
    imagVariables: [],
    variables: [],
    testpoints: [emptyTestpoint()],
  }
}

function parseContext(raw: unknown): ContextPairDraft[] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return []
  return Object.entries(raw as Record<string, unknown>).map(([name, value]) => ({
    key: nextKey('ctx'),
    name: String(name),
    value: value == null ? '' : String(value),
  }))
}

function parseTestpoint(raw: unknown): TestpointDraft {
  if (typeof raw === 'string') {
    return { key: nextKey('tp'), context: [], gold: raw }
  }
  if (Array.isArray(raw)) {
    if (raw.length === 0) return emptyTestpoint()
    if (raw.length === 1) {
      return {
        key: nextKey('tp'),
        context: [],
        gold: raw[0] == null ? '' : String(raw[0]),
      }
    }
    return {
      key: nextKey('tp'),
      context: parseContext(raw[0]),
      gold: raw[1] == null ? '' : String(raw[1]),
    }
  }
  return emptyTestpoint()
}

function parseSchema(raw: AnswerSchema | Record<string, unknown>): SubprobDraft {
  const legacyTag = (raw as { tag?: unknown }).tag
  const labelRaw =
    (typeof raw.label === 'string' && raw.label) ||
    (typeof legacyTag === 'string' && legacyTag) ||
    ''
  const modeRaw = String(raw.mode || 'exact').trim().toLowerCase()
  const mode: AnswerMode = modeRaw === 'antiderivative' ? 'antiderivative' : 'exact'
  const imag = Array.isArray(raw.imag_variables)
    ? raw.imag_variables.map((v) => String(v).trim()).filter(Boolean)
    : []
  const vars = Array.isArray(raw.variables)
    ? raw.variables.map((v) => String(v).trim()).filter(Boolean)
    : []
  const tps = Array.isArray(raw.tps) ? raw.tps.map(parseTestpoint) : []
  return {
    key: nextKey('sub'),
    label: labelRaw,
    mode,
    imagVariables: imag,
    variables: vars,
    testpoints: tps.length ? tps : [emptyTestpoint()],
  }
}

function serializeContext(pairs: ContextPairDraft[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const pair of pairs) {
    const name = pair.name.trim()
    if (!name) continue
    out[name] = pair.value
  }
  return out
}

function serializeSchemas(list: SubprobDraft[]): AnswerSchema[] {
  return list.map((sub) => {
    const item: AnswerSchema = {
      mode: sub.mode || 'exact',
      tps: sub.testpoints.map((tp) => [serializeContext(tp.context), tp.gold]),
    }
    const label = sub.label.trim()
    if (label) item.label = label
    const imag = sub.imagVariables.map((v) => v.trim()).filter(Boolean)
    if (imag.length) item.imag_variables = imag
    if (sub.mode === 'antiderivative') {
      const vars = sub.variables.map((v) => v.trim()).filter(Boolean)
      if (vars.length) item.variables = vars
    }
    return item
  })
}

function schemasEqual(a: AnswerSchema[], b: AnswerSchema[]) {
  return JSON.stringify(a) === JSON.stringify(b)
}

const subprobs = ref<SubprobDraft[]>(
  Array.isArray(model.value) && model.value.length
    ? model.value.map((item) => parseSchema(item))
    : [],
)

let syncingFromModel = false
let syncingToModel = false

watch(
  model,
  (value) => {
    if (syncingToModel) return
    syncingFromModel = true
    const next = Array.isArray(value) ? value : []
    const current = serializeSchemas(subprobs.value)
    if (!schemasEqual(next, current)) {
      subprobs.value = next.length ? next.map((item) => parseSchema(item)) : []
    }
    syncingFromModel = false
  },
  { deep: true },
)

watch(
  subprobs,
  (value) => {
    if (syncingFromModel) return
    syncingToModel = true
    model.value = serializeSchemas(value)
    syncingToModel = false
  },
  { deep: true },
)

function addSubprob() {
  subprobs.value.push(emptySubprob())
}

function removeSubprob(index: number) {
  subprobs.value.splice(index, 1)
}

function addTestpoint(subIndex: number) {
  subprobs.value[subIndex]?.testpoints.push(emptyTestpoint())
}

function removeTestpoint(subIndex: number, tpIndex: number) {
  subprobs.value[subIndex]?.testpoints.splice(tpIndex, 1)
}

function addContextPair(subIndex: number, tpIndex: number) {
  subprobs.value[subIndex]?.testpoints[tpIndex]?.context.push({
    key: nextKey('ctx'),
    name: '',
    value: '',
  })
}

function removeContextPair(subIndex: number, tpIndex: number, pairIndex: number) {
  subprobs.value[subIndex]?.testpoints[tpIndex]?.context.splice(pairIndex, 1)
}

defineExpose({
  /** Validate before submit. Returns an error message or null. */
  validate(): string | null {
    for (let si = 0; si < subprobs.value.length; si += 1) {
      const sub = subprobs.value[si]!
      if (!sub.testpoints.length) {
        return `小题 ${si + 1} 至少需要一个测试点`
      }
      for (let ti = 0; ti < sub.testpoints.length; ti += 1) {
        const tp = sub.testpoints[ti]!
        if (!tp.gold.trim()) {
          return `小题 ${si + 1} 的测试点 ${ti + 1} 需要填写标准答案`
        }
        for (const pair of tp.context) {
          if (pair.value.trim() && !pair.name.trim()) {
            return `小题 ${si + 1} 的测试点 ${ti + 1} 存在未命名的上下文变量`
          }
        }
      }
    }
    return null
  },
})
</script>

<style scoped>
.answer-editor {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
}

.answer-editor__empty,
.answer-editor__tp-empty {
  padding: 8px 0;
}

.answer-editor__sub-card :deep(.n-card-header) {
  font-family: var(--font-sans);
  padding-bottom: 8px;
}

.answer-editor__tps {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px;
  border: 1px dashed var(--n-border-color);
  border-radius: var(--n-border-radius);
}

.answer-editor__tps-head,
.answer-editor__tp-head {
  margin-bottom: 4px;
}

.answer-editor__tp {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border: 1px solid var(--n-border-color);
  border-radius: var(--n-border-radius);
}

.answer-editor__ctx {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.answer-editor__ctx-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.4fr) auto;
  gap: 8px;
  align-items: center;
  width: 100%;
}

.answer-editor__tags {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.answer-editor__hint {
  font-size: 12px;
  line-height: 1.4;
}

.answer-editor__gold :deep(.n-input__textarea-el),
.answer-editor__gold :deep(textarea) {
  font-family: var(--font-mono);
}
</style>
