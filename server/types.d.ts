declare module 'lunar-javascript' {
  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar
    getLunar(): Lunar
  }

  export class Lunar {
    getYear(): number
    getMonth(): number
    getDay(): number
    getMonthInChinese(): string
    getDayInChinese(): string
    getYearInChinese(): string
    getFestivals(): string[]
    getJieQi(): string | null
  }

  export const Foto: any
  export const Tao: any
  export const NineStar: any
  export const EightChar: any
  export const SolarWeek: any
  export const SolarMonth: any
  export const SolarSeason: any
  export const SolarHalfYear: any
  export const SolarYear: any
  export const LunarMonth: any
  export const LunarYear: any
  export const LunarTime: any
  export const ShouXingUtil: any
  export const SolarUtil: any
  export const LunarUtil: any
  export const FotoUtil: any
  export const TaoUtil: any
  export const HolidayUtil: any
  export const NineStarUtil: any
  export const I18n: any
}
