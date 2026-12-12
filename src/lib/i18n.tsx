import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Lang = 'ar' | 'en'
type Ctx = {
  lang: Lang
  setLang: (l: Lang) => void
  toggle: () => void
  dir: 'rtl' | 'ltr'
  t: (ar: string, en: string) => string
  pick: (ar: string, en: string) => string
}

const KEY = 'sufra.lang'
const LangCtx = createContext<Ctx>({
  lang: 'ar',
  setLang: () => {},
  toggle: () => {},
  dir: 'rtl',
  t: (ar) => ar,
  pick: (ar) => ar
})

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(KEY)
    return saved === 'en' ? 'en' : 'ar'
  })
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    localStorage.setItem(KEY, lang)
  }, [lang, dir])

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang: setLangState,
      toggle: () => setLangState((l) => (l === 'ar' ? 'en' : 'ar')),
      dir,
      t: (ar, en) => (lang === 'ar' ? ar : en),
      pick: (ar, en) => (lang === 'ar' ? ar : en)
    }),
    [lang, dir]
  )

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

export function useLang() {
  return useContext(LangCtx)
}

export function useT() {
  return useContext(LangCtx).t
}

export function LangToggle({ light = false }: { light?: boolean }) {
  const { lang, toggle } = useLang()
  return (
    <button
      className="lang-btn"
      onClick={toggle}
      style={light ? { color: 'rgba(246,239,227,.85)', borderColor: 'rgba(246,239,227,.4)' } : undefined}
      title={lang === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
    >
      {lang === 'ar' ? 'EN' : 'عربي'}
    </button>
  )
}
