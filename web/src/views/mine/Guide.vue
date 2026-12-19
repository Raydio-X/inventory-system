<template>
  <div class="page guide-page">
    <!-- 顶部导航栏 -->
    <div class="nav-bar">
      <div class="nav-content">
        <div class="nav-back" @click="router.back()">
          <t-icon name="chevron-left" />
        </div>
        <div class="nav-title">
          <t-icon name="help-circle" class="nav-icon" />
          <span class="nav-text">使用说明</span>
        </div>
        <div class="nav-placeholder"></div>
      </div>
    </div>

    <!-- 分类 Tab -->
    <div class="tab-bar">
      <div
        v-for="(tab, index) in guideTabs"
        :key="tab"
        class="tab-item"
        :class="{ active: activeTab === index }"
        @click="switchTab(index)"
      >
        <t-icon :name="tabIcons[index]" class="tab-icon" />
        <span>{{ tab }}</span>
      </div>
    </div>

    <!-- 内容区 -->
    <div ref="contentRef" class="guide-content">
      <!-- Tab 1：功能操作指引 -->
      <template v-if="activeTab === 0">
        <div
          v-for="(module, mi) in guideModules"
          :key="module.id"
          class="guide-card"
        >
          <div class="card-header" @click="toggleCard(module.id)">
            <div class="card-title-wrap">
              <div class="card-icon-chip" :class="`tone-${mi % 4}`">
                <t-icon :name="module.icon" />
              </div>
              <div class="card-text">
                <span class="card-title">{{ module.title }}</span>
                <span class="card-sub">{{ module.steps.length }} 步操作 · {{ module.flow?.length || 0 }} 个流程节点</span>
              </div>
            </div>
            <t-icon
              name="chevron-down"
              class="card-arrow"
              :class="{ expanded: expandedCards.includes(module.id) }"
            />
          </div>
          <div v-show="expandedCards.includes(module.id)" class="card-body">
            <!-- 流程图 -->
            <div v-if="module.flow" class="flow-diagram">
              <template v-for="(s, i) in module.flow" :key="i">
                <div class="flow-step">
                  <div class="flow-icon">
                    <t-icon :name="s.icon" />
                  </div>
                  <span class="flow-label">{{ s.label }}</span>
                </div>
                <t-icon
                  v-if="i < module.flow.length - 1"
                  name="arrow-right"
                  class="flow-arrow"
                />
              </template>
            </div>

            <!-- 利润公式可视化 -->
            <div v-if="module.formulas" class="formula-group">
              <div v-for="f in module.formulas" :key="f.title" class="formula-item">
                <span class="formula-title">{{ f.title }}</span>
                <div class="formula-chips">
                  <template v-for="(c, i) in f.chips" :key="i">
                    <span v-if="c.op" class="chip-op">{{ c.op }}</span>
                    <span v-else class="chip" :class="{ result: c.result }">{{ c.t }}</span>
                  </template>
                </div>
              </div>
            </div>

            <div v-for="(step, i) in module.steps" :key="i" class="step-item">
              <span class="step-index">{{ i + 1 }}</span>
              <span class="step-text">
                {{ step.text }}
                <span v-if="step.highlight" class="step-highlight">{{ step.highlight }}</span>
                {{ step.textAfter || '' }}
              </span>
            </div>
          </div>
        </div>
      </template>

      <!-- Tab 2：误操作补救方法 -->
      <template v-else-if="activeTab === 1">
        <div
          v-for="scenario in rescueScenarios"
          :key="scenario.id"
          class="guide-card rescue-card"
          :class="`t-${scenario.tag.type}`"
        >
          <div class="card-header" @click="toggleCard(scenario.id)">
            <div class="card-title-wrap">
              <div class="card-icon-chip" :class="`t-${scenario.tag.type}`">
                <t-icon :name="scenario.icon" />
              </div>
              <div class="card-text">
                <span class="card-title">{{ scenario.title }}</span>
                <span class="card-sub">{{ scenario.flow?.length || 0 }} 步补救流程</span>
              </div>
            </div>
            <div class="header-right">
              <span class="rescue-tag" :class="scenario.tag.type">{{ scenario.tag.text }}</span>
              <t-icon
                name="chevron-down"
                class="card-arrow"
                :class="{ expanded: expandedCards.includes(scenario.id) }"
              />
            </div>
          </div>
          <div v-show="expandedCards.includes(scenario.id)" class="card-body">
            <!-- 补救流程图 -->
            <div v-if="scenario.flow" class="flow-diagram">
              <template v-for="(s, i) in scenario.flow" :key="i">
                <div class="flow-step">
                  <div class="flow-icon">
                    <t-icon :name="s.icon" />
                  </div>
                  <span class="flow-label">{{ s.label }}</span>
                </div>
                <t-icon
                  v-if="i < scenario.flow.length - 1"
                  name="arrow-right"
                  class="flow-arrow"
                />
              </template>
            </div>

            <div v-for="(line, i) in scenario.desc" :key="i" class="desc-item">
              <span class="desc-dot"></span>
              <span class="desc-text">{{ line }}</span>
            </div>
          </div>
        </div>
      </template>

      <!-- Tab 3：常见问题排查 -->
      <template v-else>
        <div
          v-for="faq in faqs"
          :key="faq.id"
          class="guide-card"
        >
          <div class="card-header" @click="toggleCard(faq.id)">
            <div class="card-title-wrap">
              <span class="faq-q">Q</span>
              <span class="card-title">{{ faq.q }}</span>
            </div>
            <t-icon
              name="chevron-down"
              class="card-arrow"
              :class="{ expanded: expandedCards.includes(faq.id) }"
            />
          </div>
          <div v-show="expandedCards.includes(faq.id)" class="card-body">
            <!-- 公式可视化 -->
            <div v-if="faq.formulas" class="formula-group">
              <div v-for="f in faq.formulas" :key="f.title" class="formula-item">
                <span class="formula-title">{{ f.title }}</span>
                <div class="formula-chips">
                  <template v-for="(c, i) in f.chips" :key="i">
                    <span v-if="c.op" class="chip-op">{{ c.op }}</span>
                    <span v-else class="chip" :class="{ result: c.result }">{{ c.t }}</span>
                  </template>
                </div>
              </div>
            </div>

            <div class="faq-answer">
              <span class="faq-a">A</span>
              <span class="desc-text">{{ faq.a }}</span>
            </div>
          </div>
        </div>
      </template>

      <!-- 底部提示 -->
      <div class="guide-footer">
        <t-icon name="info-circle" />
        <span>如仍有疑问，可在操作记录中查看单据详情核对数据</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { guideTabs, guideModules, rescueScenarios, faqs } from './guideData'

const router = useRouter()

const activeTab = ref(0)
// 每个 Tab 独立记忆展开状态，默认展开第一项
const expandedCards = ref([guideModules[0].id])
const contentRef = ref(null)
const tabIcons = ['view-list', 'rollback', 'search']

const tabExpandedIds = {
  0: ref([guideModules[0].id]),
  1: ref([rescueScenarios[0].id]),
  2: ref([faqs[0].id])
}

const switchTab = (index) => {
  activeTab.value = index
  expandedCards.value = tabExpandedIds[index].value
  // 切换后滚动回顶部
  if (contentRef.value) {
    contentRef.value.scrollTop = 0
  }
  window.scrollTo({ top: 0 })
}

const toggleCard = (id) => {
  const index = expandedCards.value.indexOf(id)
  if (index >= 0) {
    expandedCards.value.splice(index, 1)
  } else {
    expandedCards.value.push(id)
  }
}
</script>

<style lang="scss" scoped>
.guide-page {
  min-height: 100%;
  background: $bg-page;
  padding-top: calc(56px + $safe-area-top);
  padding-bottom: 40px;

  // 顶部导航栏 - 与退货页导航栏样式一致
  .nav-bar {
    background: linear-gradient(135deg, $primary-color, $primary-dark);
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    padding-top: $safe-area-top;
    width: calc(100% + 32px);
    margin-left: -16px;
    margin-right: -16px;
    box-sizing: border-box;

    .nav-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: calc(12px + $safe-area-top) 16px 12px;
    }

    .nav-back {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      cursor: pointer;
      transition: all 0.2s;

      .t-icon {
        font-size: 24px;
        color: white;
      }

      &:hover {
        background: rgba(255, 255, 255, 0.15);
      }
    }

    .nav-title {
      display: flex;
      align-items: center;
      gap: $spacing-sm;

      .nav-icon {
        font-size: 20px;
        color: white;
      }

      .nav-text {
        font-size: $font-lg;
        font-weight: 600;
        color: white;
      }
    }

    .nav-placeholder {
      width: 36px;
    }
  }

  // 分类 Tab - 吸顶分段控件
  .tab-bar {
    position: sticky;
    top: calc(56px + $safe-area-top);
    z-index: 90;
    display: flex;
    background: $bg-white;
    border-radius: 12px;
    padding: 5px;
    margin-bottom: $spacing-lg;
    box-shadow: $shadow-sm;

    .tab-item {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 10px 0;
      font-size: $font-sm;
      color: $text-secondary;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.25s;

      .tab-icon {
        font-size: 16px;
      }

      &.active {
        background: linear-gradient(135deg, $primary-color, $primary-dark);
        color: white;
        font-weight: 600;
        box-shadow: 0 2px 8px rgba($primary-color, 0.35);
      }
    }
  }

  // 内容区
  .guide-content {
    .guide-card {
      background: $bg-white;
      border-radius: $radius-lg;
      margin-bottom: $spacing-md;
      overflow: hidden;
      border: 1px solid $border-light;

      // 补救卡片：左侧色条标识补救类型 + 流程节点按类型着色
      &.rescue-card {
        &.t-success { border-left: 3px solid #2ba471; }
        &.t-warning { border-left: 3px solid $warning-color; }
        &.t-danger { border-left: 3px solid $error-color; }

        &.t-success .flow-icon,
        &.t-success .flow-step:last-of-type .flow-icon {
          border-color: rgba(#2ba471, 0.3);
          background: rgba(#2ba471, 0.06);
          .t-icon { color: #2ba471; }
        }

        &.t-warning .flow-icon,
        &.t-warning .flow-step:last-of-type .flow-icon {
          border-color: rgba($warning-color, 0.3);
          background: rgba($warning-color, 0.06);
          .t-icon { color: $warning-color; }
        }

        &.t-danger .flow-icon,
        &.t-danger .flow-step:last-of-type .flow-icon {
          border-color: rgba($error-color, 0.3);
          background: rgba($error-color, 0.06);
          .t-icon { color: $error-color; }
        }

        &.t-success .desc-dot { background: #2ba471; }
        &.t-warning .desc-dot { background: $warning-color; }
        &.t-danger .desc-dot { background: $error-color; }
      }

      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px $spacing-lg;
        cursor: pointer;

        &:active {
          background: $bg-hover;
        }

        .card-title-wrap {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
          min-width: 0;

          // 渐变图标芯片（Tab1 四色轮换）
          .card-icon-chip {
            width: 38px;
            height: 38px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 10px;
            flex-shrink: 0;

            .t-icon {
              font-size: 20px;
            }

            &.tone-0 {
              background: linear-gradient(135deg, rgba($primary-color, 0.14), rgba($primary-color, 0.06));
              .t-icon { color: $primary-color; }
            }

            &.tone-1 {
              background: linear-gradient(135deg, rgba(#2ba471, 0.14), rgba(#2ba471, 0.06));
              .t-icon { color: #2ba471; }
            }

            &.tone-2 {
              background: linear-gradient(135deg, rgba(#ed7b2f, 0.14), rgba(#ed7b2f, 0.06));
              .t-icon { color: #ed7b2f; }
            }

            &.tone-3 {
              background: linear-gradient(135deg, rgba(#8a5cf6, 0.14), rgba(#8a5cf6, 0.06));
              .t-icon { color: #8a5cf6; }
            }

            // 补救卡片按类型着色
            &.t-success {
              background: linear-gradient(135deg, rgba(#2ba471, 0.14), rgba(#2ba471, 0.06));
              .t-icon { color: #2ba471; }
            }

            &.t-warning {
              background: linear-gradient(135deg, rgba($warning-color, 0.14), rgba($warning-color, 0.06));
              .t-icon { color: $warning-color; }
            }

            &.t-danger {
              background: linear-gradient(135deg, rgba($error-color, 0.14), rgba($error-color, 0.06));
              .t-icon { color: $error-color; }
            }
          }

          .card-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
          }

          .faq-q {
            width: 22px;
            height: 22px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba($primary-color, 0.1);
            color: $primary-color;
            border-radius: 6px;
            font-size: $font-xs;
            font-weight: 700;
            flex-shrink: 0;
          }

          .card-title {
            font-size: $font-md;
            font-weight: 600;
            color: $text-primary;
            line-height: 1.3;
          }

          .card-sub {
            font-size: $font-xs;
            color: $text-placeholder;
            line-height: 1.3;
          }
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .rescue-tag {
          font-size: $font-xs;
          padding: 2px 8px;
          border-radius: 10px;
          flex-shrink: 0;

          &.success {
            background: rgba(#2ba471, 0.1);
            color: #2ba471;
          }

          &.warning {
            background: rgba($warning-color, 0.1);
            color: $warning-color;
          }

          &.danger {
            background: rgba($error-color, 0.1);
            color: $error-color;
          }
        }

        .card-arrow {
          font-size: 18px;
          color: $text-placeholder;
          transition: transform 0.2s;
          flex-shrink: 0;

          &.expanded {
            transform: rotate(180deg);
          }
        }
      }

      .card-body {
        padding: 4px $spacing-lg $spacing-lg;
        border-top: 1px solid $border-lighter;

        // 流程图 - 图标节点 + 箭头（浅色面板承载）
        .flow-diagram {
          display: flex;
          align-items: flex-start;
          flex-wrap: wrap;
          row-gap: 12px;
          padding: $spacing-md $spacing-sm;
          background: $bg-page;
          border-radius: $radius-md;
          margin-top: $spacing-md;

          .flow-step {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
            width: 64px;
            flex-shrink: 0;

            .flow-icon {
              width: 40px;
              height: 40px;
              display: flex;
              align-items: center;
              justify-content: center;
              background: $bg-white;
              border: 1px solid rgba($primary-color, 0.15);
              border-radius: 12px;
              box-shadow: $shadow-sm;

              .t-icon {
                font-size: 20px;
                color: $primary-color;
              }
            }

            .flow-label {
              font-size: $font-xs;
              color: $text-secondary;
              text-align: center;
              line-height: 1.3;
            }
          }

          // 末节点强调为成功色，表示流程完成
          .flow-step:last-of-type .flow-icon {
            background: rgba(#2ba471, 0.08);
            border-color: rgba(#2ba471, 0.25);

            .t-icon {
              color: #2ba471;
            }
          }

          .flow-arrow {
            font-size: 14px;
            color: rgba($primary-color, 0.4);
            flex-shrink: 0;
            margin: 13px 1px 0;
          }
        }

        // 利润公式可视化 - 彩色公式卡片
        .formula-group {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin: $spacing-md 0 $spacing-sm;

          .formula-item {
            background: $bg-page;
            border-radius: $radius-md;
            padding: 10px 12px;

            .formula-title {
              display: block;
              font-size: $font-xs;
              color: $text-placeholder;
              margin-bottom: 8px;
            }

            .formula-chips {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 6px;

              .chip {
                background: rgba($primary-color, 0.08);
                color: $primary-color;
                font-size: $font-xs;
                font-weight: 500;
                padding: 3px 8px;
                border-radius: 6px;

                &.result {
                  background: rgba(#2ba471, 0.12);
                  color: #2ba471;
                  font-weight: 600;
                }
              }

              .chip-op {
                font-size: $font-sm;
                color: $text-secondary;
                font-weight: 600;
              }
            }
          }
        }

        .step-item {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: $spacing-md;
          position: relative;

          // 步骤时间线连接线
          &:not(:last-child)::before {
            content: '';
            position: absolute;
            left: 9px;
            top: 22px;
            bottom: -14px;
            width: 1px;
            background: $border-light;
          }

          .step-index {
            width: 18px;
            height: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba($primary-color, 0.1);
            color: $primary-color;
            border-radius: 50%;
            font-size: $font-xs;
            font-weight: 600;
            flex-shrink: 0;
            margin-top: 1px;
            position: relative;
            z-index: 1;
          }

          .step-text {
            font-size: $font-sm;
            color: $text-secondary;
            line-height: 1.6;
          }

          .step-highlight {
            display: inline-block;
            background: rgba($primary-color, 0.08);
            color: $primary-color;
            font-size: $font-xs;
            padding: 1px 6px;
            border-radius: 4px;
            margin: 0 2px;
            white-space: nowrap;
          }
        }

        .desc-item {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: $spacing-md;

          .desc-dot {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: $primary-color;
            flex-shrink: 0;
            margin-top: 8px;
          }

          .desc-text {
            font-size: $font-sm;
            color: $text-secondary;
            line-height: 1.6;
          }
        }

        .faq-answer {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: $spacing-md;

          .faq-a {
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(#2ba471, 0.1);
            color: #2ba471;
            border-radius: 4px;
            font-size: $font-xs;
            font-weight: 700;
            flex-shrink: 0;
          }

          .desc-text {
            font-size: $font-sm;
            color: $text-secondary;
            line-height: 1.6;
          }
        }
      }
    }

    .guide-footer {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: $spacing-xl 0 $spacing-md;
      font-size: $font-xs;
      color: $text-placeholder;

      .t-icon {
        font-size: 14px;
      }
    }
  }
}
</style>
