<script setup lang="ts">
import { computed } from 'vue'
import lunar from 'lunar-javascript'
const { Solar } = lunar

interface Props {
  date: string
  compact?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  compact: false
})

const lunarInfo = computed(() => {
  try {
    const date = new Date(props.date)
    const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate())
    const lunar = solar.getLunar()

    return {
      year: lunar.getYear(),
      month: lunar.getMonth(),
      day: lunar.getDay(),
      monthCn: lunar.getMonthInChinese(),
      dayCn: lunar.getDayInChinese(),
      festival: lunar.getFestivals().join(' ') || '',
      term: lunar.getJieQi() || '',
      yearCn: lunar.getYearInChinese()
    }
  } catch (e) {
    console.warn('Lunar date calculation failed:', e)
    return null
  }
})

const zodiac = computed(() => {
  if (!lunarInfo.value) return ''
  const year = lunarInfo.value.year
  const zodiacs = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
  return zodiacs[(year - 4) % 12]
})

const fullLunarDate = computed(() => {
  if (!lunarInfo.value) return ''
  const { yearCn, monthCn, dayCn } = lunarInfo.value
  return `${yearCn}年${monthCn}${dayCn}`
})

const festivals = computed(() => {
  if (!lunarInfo.value) return []
  const festivals: string[] = []
  if (lunarInfo.value.festival) {
    festivals.push(...lunarInfo.value.festival.split(' ').filter((f: string) => f))
  }
  if (lunarInfo.value.term) {
    festivals.push(lunarInfo.value.term)
  }
  return festivals
})
</script>

<template>
  <div
    class="lunar-info"
    :class="{ 'compact': compact }"
  >
    <template v-if="lunarInfo">
      <div class="main-date">
        <span class="lunar-day">{{ lunarInfo.dayCn }}</span>
        <span v-if="!compact" class="lunar-month">{{ lunarInfo.monthCn }}</span>
      </div>
      <div v-if="!compact" class="additional-info">
        <div v-if="festivals.length > 0" class="festivals">
          <span
            v-for="(festival, idx) in festivals"
            :key="idx"
            class="festival-tag"
          >
            {{ festival }}
          </span>
        </div>
        <div class="meta-info">
          <span class="zodiac">肖{{ zodiac }}</span>
          <span class="year-label">{{ lunarInfo.yearCn }}年</span>
        </div>
      </div>
    </template>
    <template v-else>
      <span class="no-data">--</span>
    </template>
  </div>
</template>

<style scoped>
.lunar-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.lunar-info.compact {
  flex-direction: row;
  gap: 4px;
}

.main-date {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.2;
}

.lunar-day {
  font-size: inherit;
  font-weight: 500;
}

.lunar-month {
  font-size: 0.75em;
  color: #9ca3af;
}

.additional-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.festivals {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 2px;
}

.festival-tag {
  font-size: 0.65em;
  padding: 1px 4px;
  background: #fef3c7;
  color: #d97706;
  border-radius: 4px;
}

.meta-info {
  display: flex;
  gap: 6px;
  font-size: 0.65em;
  color: #9ca3af;
}

.zodiac {
  padding: 1px 4px;
  background: #f3f4f6;
  border-radius: 4px;
}

.year-label {
  padding: 1px 4px;
  background: #f3f4f6;
  border-radius: 4px;
}

.no-data {
  color: #9ca3af;
  font-size: inherit;
}
</style>
