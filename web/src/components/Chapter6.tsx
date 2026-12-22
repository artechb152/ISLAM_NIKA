'use client'

import SiteFooter from '@/components/SiteFooter'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import ChapterSearch from '@/components/chapter6/ChapterSearch'
import { PrayerDayStage } from '@/components/chapter6/stages'
import { HajjRouteMap } from '@/components/chapter6/HajjRouteMap'
import { RamadanTimeline } from '@/components/chapter6/RamadanTimeline'
import { boldize, P, Scrolly } from '@/components/chapter6/scrolly'
import StoryFilm from '@/components/chapter6/StoryFilm'
import { CH6 } from '@/lib/chapter6/data'
import { readPractice } from '@/lib/chapter6/practice-progress'
import {
  completedSections,
  markContentComplete,
  markSectionDone,
  resumeSectionId,
  saveCurrentSection,
  SECTION_ORDER,
} from '@/lib/chapter6/progress'
import type { Figure, Screen } from '@/lib/chapter6/types'
import MarkToNotebook from '@/components/MarkToNotebook'

const SCREENS = new Map(CH6.screens.map((screen) => [screen.id, screen]))

function screen(id: string): Screen {
  const value = SCREENS.get(id)
  if (!value) throw new Error(`Chapter 6 content is missing screen ${id}`)
  return value
}

/* a commandment's name is its screens' `section` in data.ts — the rail row and the section's
   h2 both read it from here, so the two can never disagree (they once did: „צום הרמדאן") */
const SECTION_NAME = {
  shahada: screen('sh-1').section,
  prayer: screen('pr-1').section,
  charity: screen('ch-1').section,
  ramadan: screen('rm-1').section,
  hajj: screen('hj-1').section,
}

const SECTION_LINKS = [
  { id: 'opening', label: 'פתיחת הפרק' },
  { id: 'pillars', label: 'חמש מצוות היסוד' },
  { id: 'shahada', label: SECTION_NAME.shahada },
  { id: 'prayer', label: SECTION_NAME.prayer },
  { id: 'charity', label: SECTION_NAME.charity },
  { id: 'ramadan', label: SECTION_NAME.ramadan },
  { id: 'hajj', label: SECTION_NAME.hajj },
] as const

/* pr-2[1..5]: each prayer's sentence, split into its name, its Arabic name in parentheses,
   and its time — sliced from the verbatim string, so the step can never drift from the data
   again (it did: the Asr line kept the pre-revision rule). Throws on a sentence of another shape. */
function prayerStep(index: number): { name: string; ar: string; when: string } {
  const text = para('pr-2', index)
  const match = /^(.+?) (\(.+?\)) (.+)$/.exec(text)
  if (!match) throw new Error(`Chapter 6: pr-2[${index}] is not "name (Arabic) time": ${text}`)
  return { name: match[1], ar: match[2], when: match[3] }
}

/* every paragraph is read from the verbatim data — nothing here retypes content */
function para(id: string, index: number): string {
  const value = screen(id).content?.[index]
  if (value === undefined) throw new Error(`Chapter 6 content is missing ${id}[${index}]`)
  return value
}

/* an emphasis that matches nothing is a bug, not a no-op — boldize skips it in
   silence, so development says so (chapters 3 and 4 caught real misses this way) */
function checkPhrases(text: string, of: string[]): void {
  if (process.env.NODE_ENV === 'production') return
  for (const phrase of of) if (!text.includes(phrase)) console.error(`Chapter 6: emphasis „${phrase}" is not in: ${text}`)
}

/* a verbatim paragraph rendered with its key phrases emphasised in <b> (see boldize) */
function KP({ text, of = [], className }: { text: string; of?: string[]; className?: string }) {
  checkPhrases(text, of)
  return <p className={className}>{boldize(text, of)}</p>
}

/* a line of data that is a quotation — wrapped in the source's own quotation marks */
const isQuote = (line: string) => /^".+"$/.test(line.trim())

/* A VERSE THE AUTHOR QUOTES, set apart: its reference line, then the words.
   Chapter 2's and chapter 3's verse voice — centred between two gold rules —
   and not the shahada's illuminated frame, which this chapter spends once. */
function VerseQuote({ cite, text }: { cite: string; text: string }) {
  return (
    <figure className="ch6-verse" data-reveal>
      <figcaption>{cite}</figcaption>
      <blockquote>{text}</blockquote>
    </figure>
  )
}

/* „להרחבה" — the author's fold-outs (4.10.2026). A native <details>: its text is
   in the DOM while closed, ChapterSearch opens it when a hit lands inside, and
   it needs no script to work. */
function More({ id }: { id: string }) {
  const more = screen(id).more
  if (!more) throw new Error(`Chapter 6: ${id} has no „more"`)
  return (
    <details className="ch6-more" data-reveal>
      <summary>
        <span className="ch6-more-mark" aria-hidden="true">+</span>
        להרחבה: {more.title}
      </summary>
      <div className="ch6-more-body">
        {more.content.map((line, i) =>
          isQuote(line) ? (
            <blockquote className="ch6-more-quote" key={i}>{line}</blockquote>
          ) : (
            <p key={i}>{line}</p>
          ),
        )}
        {more.figure && <Photo figure={more.figure} />}
      </div>
    </details>
  )
}

/* a photograph of a real thing — framed, captioned, with alt from its caption */
function Photo({ figure }: { figure: Figure }) {
  return (
    <figure className="ch6-photo" data-reveal>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/assets/chapter6/${figure.src}`} alt={figure.caption} loading="lazy" decoding="async" />
      <figcaption>
        {figure.caption}
        {figure.note && <span className="ch6-photo-note">{figure.note}</span>}
      </figcaption>
    </figure>
  )
}

/* the author's videos, embedded (youtube-nocookie, as chapters 2 and 4 do), with
   the plain link underneath as the way in where the frame cannot load */
function Video({ id, tall = false }: { id: string; tall?: boolean }) {
  const video = screen(id).video
  if (!video) throw new Error(`Chapter 6: ${id} has no video`)
  const href = `https://www.youtube.com/watch?v=${video.youtube}`
  return (
    <figure className={'ch6-video' + (tall ? ' is-tall' : '')} data-reveal>
      <figcaption>{video.lead}</figcaption>
      <div className="ch6-video-frame">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtube}`}
          title={video.lead}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
      <a className="ch6-video-link" href={href} target="_blank" rel="noopener noreferrer">
        לצפייה ב-YouTube
      </a>
    </figure>
  )
}
/* the same emphasis as a bare node — for the paras[] fed to the timeline / route-map panels */
function kb(text: string, of: string[] = []): ReactNode {
  return <>{boldize(text, of)}</>
}

function Paragraphs({ paragraphs }: { paragraphs?: string[] }) {
  return (
    <>
      {(paragraphs ?? []).map((paragraph, index) =>
        /^[؀-ۿ\s]+$/.test(paragraph) ? (
          <blockquote className="arabic-quote" lang="ar" dir="rtl" key={`${index}-${paragraph}`}>
            {paragraph}
          </blockquote>
        ) : (
          <p key={`${index}-${paragraph}`}>{paragraph}</p>
        )
      )}
    </>
  )
}

function SectionHeading({
  id,
  eyebrow,
  title,
  term,
  lead,
}: {
  id: string
  eyebrow?: string
  title: string
  term?: string
  lead?: string
}) {
  return (
    <header className="section-heading" data-reveal>
      {eyebrow && <span className="section-eyebrow">{eyebrow}</span>}
      <div>
        <h2 id={id}>{title}</h2>
        {term && <span className="section-term" lang="ar" dir="rtl">{term}</span>}
      </div>
      {/* the pillars carry an Arabic term + the shahada's diamond ornament beneath the title */}
      {term && <div className="title-ornament section-ornament" aria-hidden="true"><span /></div>}
      {lead && <p>{lead}</p>}
    </header>
  )
}

/* a small interface heading inside a scroll environment — never replaces content */
function Env({ children }: { children: string }) {
  return <h3 className="scrolly-env">{children}</h3>
}

function PillarIcon({ image, alt }: { image: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/assets/anim-video/${image}`} alt={alt} />
  )
}

const PILLAR_ICONS = ['icon-shahada.png', 'icon-prayer.png', 'icon-charity.png', 'icon-ramadan.png', 'icon-hajj.png']

/* sh-1[0] in its three registers — the root and its meaning emphasised, the
   Aramaic possibility on its own line, the biblical citation as an aside. It
   used to be RETYPED here for the sake of the registers, and drifted from the
   data when the author revised it; it is sliced from the data now, and throws
   if the sentence ever stops having that shape. */
function ShahadaIntro() {
  const text = para('sh-1', 0)
  const cut = text.indexOf('. ')
  const aside = /^(.*?) (\(.+\))\.$/.exec(text.slice(cut + 2))
  if (cut < 0 || !aside) throw new Error(`Chapter 6: sh-1[0] changed shape: ${text}`)
  const root = text.slice(0, cut + 1)
  checkPhrases(root, ['השורש הערבי ש-ה-ד', 'עדות'])
  return (
    <p className="shahada-intro">
      {boldize(root, ['השורש הערבי ש-ה-ד', 'עדות'])}
      <br />
      {aside[1]} <em>{aside[2]}</em>.
    </p>
  )
}

/* sh-2[0] — the lead-in, then the testimony inside its own quotation marks,
   set in the illuminated frame */
function ShahadaTestimony() {
  const text = para('sh-2', 0)
  const m = /^(.*?)\s*"(.+)"\s*$/.exec(text)
  if (!m) throw new Error(`Chapter 6: sh-2[0] changed shape: ${text}`)
  return (
    <>
      <p className="shahada-lead">{m[1]}</p>
      <blockquote className="shahada-quote">
        <span className="sq-mark sq-open" aria-hidden="true">”</span>
        <p>{m[2]}</p>
        <span className="sq-mark sq-close" aria-hidden="true">”</span>
      </blockquote>
    </>
  )
}

export default function Chapter6() {
  const [storyOpen, setStoryOpen] = useState(false)
  const opening = screen('01')
  const actions = opening.actionDetails ?? []
  const router = useRouter()
  const articleRef = useRef<HTMLElement | null>(null)
  const [drawer, setDrawer] = useState(false)
  const [isDesktop, setIsDesktop] = useState(true)
  const [collapsed, setCollapsed] = useState(false)
  const asideRef = useRef<HTMLElement | null>(null)
  const burgerRef = useRef<HTMLButtonElement | null>(null)
  const filmWrapRef = useRef<HTMLDivElement | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  /* the opening sentence, split for the scroll reveal exactly as the spec draws it —
     derived by slicing the verbatim string, so not a single word can drift */
  const openingText = opening.content?.[0] ?? ''
  const pillarsCut = openingText.indexOf('חמש מצוות אלו')
  const openingLead = pillarsCut > 0 ? openingText.slice(0, pillarsCut) : openingText
  const pillarsStatement = pillarsCut > 0 ? openingText.slice(pillarsCut) : ''
  const arkanCut = pillarsStatement.indexOf('(')
  const pillarsMain = arkanCut > 0 ? pillarsStatement.slice(0, arkanCut) : pillarsStatement
  const pillarsArkan = arkanCut > 0 ? pillarsStatement.slice(arkanCut) : ''

  /* ---------------- progress: current section, completion, resume ---------------- */
  const [currentSection, setCurrentSection] = useState('opening')
  const [doneSections, setDoneSections] = useState<Set<string>>(new Set())
  /* while a menu jump (or the resume jump) smooth-scrolls past sections, nothing that
     flies by may be marked as read — the spec forbids crediting skipped sections */
  const jumpUntil = useRef(0)

  useEffect(() => {
    setDoneSections(new Set(completedSections()))
    /* whatever is inside the viewport on ARRIVAL (browser scroll restoration included)
       was not read — only scrolling that happens after this window may earn completion */
    jumpUntil.current = Date.now() + 1500
    const resume = resumeSectionId()
    if (resume) {
      jumpUntil.current = Date.now() + 2000
      /* back to the START of the last section — never into the middle of an animation */
      requestAnimationFrame(() => {
        document.getElementById(resume)?.scrollIntoView({ behavior: 'auto', block: 'start' })
      })
    }
  }, [])

  useEffect(() => {
    const sections = SECTION_ORDER
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => !!node)
    if (!sections.length) return

    /* the section crossing the middle band of the viewport is "where the reader is" */
    const centre = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const id = entry.target.id
          setCurrentSection(id)
          if (Date.now() >= jumpUntil.current) saveCurrentSection(id)
        }
      },
      { rootMargin: '-42% 0px -42% 0px', threshold: 0 }
    )

    /* a commandment is finished only when the reader SCROLLS into the next one */
    const completion = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || Date.now() < jumpUntil.current) continue
          const index = SECTION_ORDER.indexOf(entry.target.id)
          if (index <= 0) continue
          const previous = SECTION_ORDER[index - 1]
          markSectionDone(previous)
          setDoneSections((current) => (current.has(previous) ? current : new Set(current).add(previous)))
        }
      },
      { rootMargin: '0px 0px -35% 0px', threshold: 0 }
    )

    sections.forEach((node) => {
      centre.observe(node)
      completion.observe(node)
    })
    return () => {
      centre.disconnect()
      completion.disconnect()
    }
  }, [])

  function onMenuJump(): void {
    jumpUntil.current = Date.now() + 1800
  }

  /* the header search (ChapterSearch) fires 'chapter:jump' right before it scrolls to a hit —
     the same grace as a menu jump, so the sections it flies past are not credited */
  useEffect(() => {
    function onJump(): void {
      jumpUntil.current = Date.now() + 1800
    }
    window.addEventListener('chapter:jump', onJump)
    return () => window.removeEventListener('chapter:jump', onJump)
  }, [])

  /* the last section (the hajj) has no anchor after it, so it is marked done when the reader
     reaches the closing block. That records the READING — every section of ch6:v1 — but no
     longer completes the chapter: islam:chapter:6='done' now belongs to the closing practice
     at /chapter6/practice, which is the only place that writes it. */
  useEffect(() => {
    const end = endRef.current
    if (!end) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || Date.now() < jumpUntil.current) continue
          markContentComplete()
          setDoneSections(new Set(SECTION_ORDER))
          observer.disconnect()
        }
      },
      /* A PIXEL margin, not a percentage. This block is the last thing in the document, with
         only ~70–90px of layout padding beneath it, so a -20% bottom margin (154px at 768px
         tall, 216px at 1080px) put the observer's edge permanently above it and the block could
         never intersect at any viewport size — the closing sections were never recorded. A
         small fixed margin still demands the block be properly in view, and is reachable. */
      { rootMargin: '0px 0px -24px 0px', threshold: 0 }
    )
    observer.observe(end)
    return () => observer.disconnect()
  }, [])

  /* the closing button carries a quiet "הושלם" once the practice has been finished; it still
     links there either way, because re-entering a finished practice must never be blocked */
  const [practiceDone, setPracticeDone] = useState(false)
  useEffect(() => {
    setPracticeDone(readPractice().completed)
  }, [])


  /* ---------------- scroll-driven reveals (reversible, reduced-motion aware) ---------------- */
  useEffect(() => {
    const root = articleRef.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return
    root.classList.add('js-reveal')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.classList.toggle('is-inview', entry.isIntersecting)
      },
      { rootMargin: '-6% 0px -6% 0px', threshold: 0 }
    )
    root.querySelectorAll('[data-reveal]').forEach((node) => observer.observe(node))
    return () => {
      observer.disconnect()
      root.classList.remove('js-reveal')
    }
  }, [])

  /* the opening film dims and recedes slightly as the reader scrolls on (spec, area 1) */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const wrap = filmWrapRef.current
    if (!wrap) return
    let raf = 0
    function measure(): void {
      raf = 0
      if (!wrap) return
      const rect = wrap.getBoundingClientRect()
      const gone = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)))
      wrap.style.opacity = String(1 - gone * 0.5)
      wrap.style.transform = `scale(${1 - gone * 0.04})`
    }
    function onScroll(): void {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    measure()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  /* Desktop (>=1024px) shows the section nav as a persistent, collapsible sidebar (YouTube-style);
     below that it is the off-canvas drawer. The collapsed state persists like the chapters menu. */
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem('ch6:side-collapsed') === '1')
    } catch {}
    const mq = window.matchMedia('(min-width:1024px)')
    const sync = (): void => setIsDesktop(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  function toggleCollapse(): void {
    setCollapsed((value) => {
      const next = !value
      try {
        localStorage.setItem('ch6:side-collapsed', next ? '1' : '0')
      } catch {}
      return next
    })
  }

  /* Logo click: always return to the chapters screen (the list of all chapters). */
  function goBack(): void {
    router.push('/chapters')
  }

  /* Drawer: lock scroll, close on Escape, trap focus, return focus to the hamburger — the same
     behaviour as the chapters-screen menu. */
  useEffect(() => {
    if (!drawer) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const aside = asideRef.current
    aside?.querySelector<HTMLElement>('button,[href]')?.focus()
    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setDrawer(false)
        return
      }
      if (event.key !== 'Tab' || !aside) return
      const f = Array.from(aside.querySelectorAll<HTMLElement>('button,[href]')).filter((n) => n.offsetParent !== null)
      if (!f.length) return
      const first = f[0]
      const last = f[f.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      burgerRef.current?.focus()
    }
  }, [drawer])

  return (
    <div className="chapter-page">
      {/* סימון משפט → "הוספה למחברת" */}
      <MarkToNotebook ch={6} />
      <header className="chapter-site-header">
        <div className="chapter-site-header-inner">
          <div className="chapter-hdr-start">
            <button
              type="button"
              ref={burgerRef}
              className="chapter-burger"
              aria-label={isDesktop ? 'כיווץ/הרחבה של התפריט' : 'פתיחת תפריט הפרק'}
              aria-controls="chapter-menu"
              aria-expanded={isDesktop ? !collapsed : drawer}
              onClick={() => (isDesktop ? toggleCollapse() : setDrawer(true))}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16" /></svg>
            </button>
            <button type="button" className="chapter-logo" onClick={goBack} aria-label="חזרה לעמוד הפרקים">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/logo-cream.png" alt="אסלאם" />
            </button>
          </div>
          <ChapterSearch containerRef={articleRef} />
        </div>
      </header>

      <div className="chapter-shell">
      <aside
        id="chapter-menu"
        ref={asideRef}
        className={'chapter-drawer' + (drawer ? ' is-open' : '') + (collapsed ? ' is-collapsed' : '')}
        aria-label="תפריט הפרק"
        aria-hidden={!isDesktop && !drawer ? true : undefined}
        inert={!isDesktop && !drawer}
      >
        <div className="menu-head">
          <button type="button" className="menu-close" aria-label="סגירת התפריט" onClick={() => setDrawer(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
          <p className="menu-title">תוכן הפרק</p>
          <span className="menu-sub">פרק 6 · חמש מצוות היסוד</span>
        </div>
        <nav className="chapter-menu-nav" aria-label="ניווט בפרק">
          <ol>
            {SECTION_LINKS.map((link, index) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  className={currentSection === link.id ? 'is-current' : undefined}
                  aria-current={currentSection === link.id ? 'true' : undefined}
                  onClick={() => {
                    onMenuJump()
                    setDrawer(false)
                  }}
                >
                  <span className="menu-num">{String(index + 1).padStart(2, '0')}</span>
                  <span className="menu-label">{link.label}</span>
                  {doneSections.has(link.id) && (
                    <svg className="menu-done" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7.5" /></svg>
                  )}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="menu-extra">
          <Link className="menu-x-item" href="/chapters" onClick={() => setDrawer(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M4 11.2 12 4.5l8 6.7M6.3 9.5v9.7h4.4v-5.4h2.6v5.4h4.4V9.5" /></svg>
            לכל פרקי הלמידה
          </Link>
        </div>
      </aside>
      {drawer && <div className="chapter-scrim" onClick={() => setDrawer(false)} aria-hidden="true" />}

      <div className="chapter-content">
      <div className="chapter-layout">
        <main className="chapter-article" ref={articleRef}>
          {/* ===================== area 1 — the opening ===================== */}
          <section className="opening-section article-section" id="opening" aria-label="פתיחת הפרק">
            {/* cinematic banner like the chapters page — video background + title over it */}
            <div className="ch6-hero">
              <div className="ch6-hero-media" aria-hidden="true">
                <video
                  className="ch6-hero-video"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  poster="/assets/chapter6/ch6-hero-poster.jpg"
                  tabIndex={-1}
                  onError={(event) => { event.currentTarget.hidden = true }}
                >
                  <source src="/assets/chapter6/ch6-hero.mp4" type="video/mp4" />
                </video>
              </div>
              <div className="ch6-hero-copy">
                <h1 id="chapter-title" className="ch6-hero-title">חמש מצוות היסוד</h1>
              </div>
            </div>
            {/* „עֻמַר בן אלח'טאב (הח'ליף השני)" stood here as the film's title.
                The lecturer's round of 22.12.2026 („במ"): „למחוק את עמר בן אלח'טאב
                מהכותרת לגמרי". The attribution in the story text itself stays. */}
            <div className="film-wrap" ref={filmWrapRef}>
              <StoryFilm />
            </div>
            <button
              className="story-toggle"
              type="button"
              aria-expanded={storyOpen}
              aria-controls="chapter-story"
              onClick={() => setStoryOpen((value) => !value)}
            >
              {storyOpen ? 'הסתרת הסיפור' : 'הצגת הסיפור'}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 9.5 12 15l5.5-5.5" /></svg>
            </button>
            <div
              className={'story-reveal' + (storyOpen ? ' is-open' : '')}
              id="chapter-story"
              aria-hidden={!storyOpen}
              inert={!storyOpen}
            >
              <div>
                <article className="story-copy" aria-labelledby="story-title">
                  <h2 id="story-title">{opening.drawerTitle}</h2>
                  <Paragraphs paragraphs={opening.drawerContent} />
                </article>
              </div>
            </div>
          </section>

          {/* ============ area 1, part 2 — from the film to the five pillars ============ */}
          <section className="pillars-section article-section" id="pillars" aria-labelledby="pillars-title">
            <h2 id="pillars-title" className="sr-only">חמש מצוות היסוד</h2>
            <p className="pillars-lead" data-reveal>{openingLead}</p>
            <div className="pillars-statement" data-reveal>
              <b>{pillarsMain}</b>
              {pillarsArkan && <span>{pillarsArkan}</span>}
            </div>
            <div className="pillars-path" aria-label="חמש מצוות היסוד">
              <span className="pillars-line" aria-hidden="true" />
              {actions.map((action, index) => {
                const target = SECTION_LINKS[index + 2]
                return (
                  <a
                    href={`#${target.id}`}
                    key={action.commandment}
                    onClick={onMenuJump}
                    data-reveal
                    style={{ transitionDelay: `${index * 110}ms` }}
                  >
                    <span className="pillar-icon"><PillarIcon image={PILLAR_ICONS[index]} alt="" /></span>
                    <b>{action.commandment}</b>
                    {/* the peek: the action verb, revealed on hover (desktop) and shown inline
                        on touch — space is reserved either way so the row never shifts */}
                    <small className="pillar-peek">{action.action}</small>
                  </a>
                )
              })}
            </div>
          </section>

          {/* ===================== area 2 — the shahada ===================== */}
          <section className="commandment-section shahada-section article-section" id="shahada" aria-labelledby="shahada-title">
            {/* the shahada opens as an illustrated hero: the reading column on the RIGHT (the
                natural RTL side) — the word's origin, the testimony in an illuminated frame,
                then when it is heard — with a large watercolor minaret cutout on the LEFT */}
            <div className="shahada-hero">
              <div className="shahada-minaret" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/chapter6/shahada-minaret.png" alt="" loading="lazy" decoding="async" />
              </div>
              <div className="shahada-body" data-reveal>
                <header className="shahada-head">
                  <h2 id="shahada-title">
                    {SECTION_NAME.shahada} <span className="shahada-ar" lang="ar" dir="rtl">(الشهادة)</span>
                  </h2>
                  <div className="title-ornament" aria-hidden="true"><span /></div>
                </header>
                <ShahadaIntro />
                <More id="sh-1" />
                <ShahadaTestimony />
                {/* the two testimonies, when it is heard, the convert's declaration, and
                    what the declaration rejects — the author's order (4.10.2026) */}
                <KP className="shahada-when-text" text={para('sh-2', 1)} of={['"שתי עדויות"']} />
                <KP className="shahada-when-text" text={para('sh-3', 0)} of={['בקריאה לתפילה', 'במהלך התפילה']} />
                <KP className="shahada-when-text" text={para('sh-3', 1)} of={['שלוש פעמים בפני שני עדים כשרים']} />
                <KP className="shahada-when-text" text={para('sh-3', 2)} of={['ייחוד האל']} />
              </div>
            </div>
          </section>

          {/* ===================== area 3 — the prayer ===================== */}
          <section className="commandment-section prayer-section article-section" id="prayer" aria-labelledby="prayer-title">
            {/* the title reads as a normal editorial heading (like every other section); only the
                paragraphs live in the photo-scrolly. Four grouped steps, the five-prayers step
                keeps the click-to-change-the-sky interaction; the qibla is its own block below. */}
            <SectionHeading id="prayer-title" title={SECTION_NAME.prayer} term="(الصلاة)" />
            {/* pr-1 — the night journey → five prayers, as regular parchment reading (like the
                shahada): no immersive scene, just the text on the paper (sub-heading removed) */}
            <div className="prayer-block" data-reveal>
              <KP text={para('pr-1', 0)} of={['המסע הלילי והעלייה לשמיים']} />
              <KP text={para('pr-1', 1)} of={['חמש התפילות']} />
              <More id="pr-1" />
            </div>

            {/* pr-2 — THE DAY JOURNEY: the five daily prayers read on one screen while the day
                passes behind them (dawn → night), scroll-driven. The opening "על המוסלמי…" line
                stays; each prayer's verbatim sentence (pr-2[1..5], via prayerStep) rides its own
                moment of the day. No buttons. */}
            <div className="prayer-day">
              <Scrolly full art={(s) => <PrayerDayStage {...s} />}>
                <div className="pd-open">
                  <P text={para('pr-2', 0)} />
                  <span className="pd-scrollcue" aria-hidden="true">גללו לאורך היום ↓</span>
                </div>
                {[1, 2, 3, 4, 5].map((i) => {
                  const step = prayerStep(i)
                  return (
                    <div className="pd-step" key={i}>
                      <h3 className="pd-name">{step.name} <span className="pd-ar">{step.ar}</span></h3>
                      <p>{step.when}</p>
                    </div>
                  )
                })}
              </Scrolly>
            </div>
            {/* the author's dawn fold-out — the white thread and the black — under the day
                it explains, not inside a stage card where it would ride the scroll */}
            <div className="prayer-block" data-reveal>
              <More id="pr-2" />
            </div>

            {/* pr-3, pr-4 — purification & intention, and where one prays — back on the regular
                parchment background (like the shahada) */}
            <div className="prayer-block" data-reveal>
              <Env>{screen('pr-3').title}</Env>
              <KP text={para('pr-3', 0)} of={['להיטהר']} />
              <KP text={para('pr-3', 1)} of={['בכוונה (נייה)']} />
              <Video id="pr-3" tall />
            </div>
            <div className="prayer-block" data-reveal>
              <Env>{screen('pr-4').title}</Env>
              <KP text={para('pr-4', 0)} of={["תפילת יום השישי (צַלַאה' אַלְגֻ'מְעַה)", "דרשה (חֻ'טְבָּה)"]} />
              <KP text={para('pr-4', 1)} of={[]} />
              <KP text={para('pr-4', 2)} of={['אישה מחויבת להתפלל כמו גבר']} />
              <Photo figure={screen('pr-4').figure!} />
            </div>
            {/* the qibla, as its own calm reading block: the text of the direction change beside
                the one calibrated map that now draws BOTH directions from Medina */}
            <div className="qibla-feature" data-reveal>
              <Env>{screen('pr-5').title}</Env>
              <div className="content-block">
                <KP text={para('pr-5', 0)} of={['(קִבְּלָה)', 'מכה']} />
                <KP text={para('pr-5', 1)} of={['ירושלים', 'למכה']} />
                <VerseQuote cite={para('pr-5', 2)} text={para('pr-5', 3)} />
                <KP text={para('pr-5', 4)} of={[]} />
                <KP text={para('pr-5', 5)} of={['כיוון התפילה הראשון']} />
                <KP text={para('pr-5', 6)} of={['בעל שני כיווני התפילה']} />
              </div>
              <div className="qibla-mapcol">
                <figure className="map-figure qibla-map">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="qibla-mapimg" src="/assets/chapter6/qibla-route-map.jpg" alt="מפת אזור החִג'אז והלבנט" loading="lazy" decoding="async" />
                  <svg className="qibla-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path className="qline-first" d="M62 42 L40 19" />
                    <path className="qline-second" d="M62 42 L60 66" />
                  </svg>
                  <span className="map-pin jerusalem">ירושלים</span>
                  <span className="map-pin medina">מדינה</span>
                  <span className="map-pin makkah">מכה</span>
                </figure>
                <div className="qibla-legend" aria-hidden="true">
                  <span className="leg first">כיוון ראשון · לירושלים (17 חודשים)</span>
                  <span className="leg second">כיוון שני · למכה</span>
                </div>
              </div>
            </div>
          </section>

          {/* ===================== area 4 — the charity ===================== */}
          <section className="commandment-section charity-section article-section" id="charity" aria-labelledby="charity-title">
            {/* charity as an illustrated hero, the mirror of the shahada: a large watercolor of
                giving — coins and grain poured from hand to hand — bleeds in from the RIGHT edge
                of the screen (the minaret stands on the left), the reading column beside it. The
                2.5% still lives in the text. */}
            <SectionHeading id="charity-title" title={SECTION_NAME.charity} term="(الزكاة)" />
            <div className="charity-hero">
              <div className="charity-illus" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/chapter6/charity-illustration.png" alt="" loading="lazy" decoding="async" />
              </div>
              <div className="charity-body" data-reveal>
                <div className="content-block">
                  <Env>{screen('ch-1').title}</Env>
                  <KP text={para('ch-1', 0)} of={['בנאמנות השבטית']} />
                  <KP text={para('ch-1', 1)} of={['חובה אישית', '2.5%']} />
                  <KP text={para('ch-1', 2)} of={['לעניים, נזקקים, יתומים']} />
                  <KP text={para('ch-1', 3)} of={['בעיד אלפטר']} />
                  <KP text={para('ch-1', 4)} of={['מלחמות "רִדַּה"']} />
                </div>
                <div className="content-block">
                  <Env>{screen('ch-2').title}</Env>
                  <KP text={para('ch-2', 0)} of={['"בכפליים"']} />
                  <KP text={para('ch-2', 1)} of={['היא חובה']} />
                </div>
              </div>
            </div>
          </section>

          {/* ===================== area 5 — the Ramadan fast ===================== */}
          <section className="commandment-section ramadan-section article-section" id="ramadan" aria-labelledby="ramadan-title">
            {/* editorial heading, then three blocks: how the fast was born (a timeline), a fast
                day (three arches), and the close of the month (three cards) */}
            <SectionHeading id="ramadan-title" title={SECTION_NAME.ramadan} term="(الصوم)" />

            {/* what the fast is for, and what it is not — the author's opening (4.10.2026) */}
            <div className="rm-ed-block" data-reveal>
              <h3 className="rm-ed-head">{screen('rm-1').title}</h3>
              <KP text={para('rm-1', 0)} of={['התקרבותו של המוסלמי לאללה']} />
              <KP text={para('rm-1', 1)} of={['אינו חג']} />
              <VerseQuote cite={para('rm-1', 2)} text={para('rm-1', 3)} />
            </div>

            {/* how the fast was born — a vertical accordion timeline; click an era to open it */}
            <div className="rm-ed-block" data-reveal>
              <h3 className="rm-ed-head">איך נולד הצום</h3>
              {/* narrative moments, not a dated axis — the year labels were removed because the
                  source presents ליל אלקדר (610) after the Medina period (622), which read as a
                  timeline running backwards */}
              <RamadanTimeline
                items={[
                  { label: 'טרום־אסלאם', title: 'מנהג מדברי קדום', paras: [kb(para('rm-2', 0), ['סותרות']), kb(para('rm-2', 1), ['לצום במהלך השנה ימים מסוימים'])], icon: 'palm' },
                  { label: 'עאשוראא', title: 'צום יום העאשוראא', paras: [kb(para('rm-2', 2), ['ביום העאשוראא'])], icon: 'mosque' },
                  { label: 'רמדאן', title: 'הצום לחודש רמדאן', paras: [kb(para('rm-3', 0), ['לצום בו'])], icon: 'crescent' },
                  { label: 'ליל אלקדר', title: 'ליל אלקדר', paras: [kb(para('rm-3', 1), ['ליל אלקדר']), kb(para('rm-3', 2), ['הועתק מיום העאשוראא לחודש רמדאן'])], icon: 'book' },
                ]}
              />
            </div>

            {/* the fast day, as a row of arched scenes moving through the hours */}
            <div className="rm-ed-block" data-reveal>
              <h3 className="rm-ed-head">יום של צום</h3>
              <div className="rm-day">
                {[
                  { img: 'ramadan-fast-dawn.jpg', title: 'עלות השחר', sub: 'תחילת הצום' },
                  { img: 'ramadan-fast-sunset.jpg', title: 'שקיעה · אפטאר', sub: 'שבירת הצום' },
                  { img: 'ramadan-fast-night.jpg', title: 'סֻחוּר', sub: 'לפנות בוקר' },
                ].map((c) => (
                  <div className="rm-day-card" key={c.title}>
                    <span className="rm-day-arch">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/assets/chapter6/${c.img}`} alt="" loading="lazy" decoding="async" />
                    </span>
                    <h4 className="rm-day-title">{c.title}</h4>
                    <p className="rm-day-sub">{c.sub}</p>
                  </div>
                ))}
              </div>
              <KP className="rm-dayline" text={para('rm-4', 0)} of={['מעלות השחר ועד שהשמש שוקעת', '"אִפְטַאר"', '"סֻחוּר"']} />
            </div>

            {/* the close of the month — the last ten nights (Laylat al-Qadr), then Eid and the moon-sighting */}
            <div className="rm-ed-block" data-reveal>
              <h3 className="rm-ed-head">סוף החודש</h3>
              <div className="rm-two">
                <div className="rm-card">
                  <h4>{screen('rm-5').title}</h4>
                  <KP text={para('rm-5', 0)} of={['קדושים במיוחד', 'ליל אלקדר']} />
                </div>
                <div className="rm-card">
                  <h4>{screen('rm-6').title}</h4>
                  <KP text={para('rm-6', 0)} of={['חג שבירת הצום']} />
                  <KP text={para('rm-6', 1)} of={['החג הקטן']} />
                  <KP text={para('rm-6', 2)} of={[]} />
                </div>
                <div className="rm-card">
                  <h4>{screen('rm-7').title}</h4>
                  <KP text={para('rm-7', 0)} of={['המולד האמיתי', 'המולד הממוצע']} />
                  <KP text={para('rm-7', 1)} of={[]} />
                </div>
              </div>
            </div>
          </section>

          {/* ===================== area 6 — the hajj ===================== */}
          <section className="commandment-section hajj-section article-section" id="hajj" aria-labelledby="hajj-title">
            {/* the framing (who, when, why) reads first, as a normal editorial block */}
            <SectionHeading id="hajj-title" title={SECTION_NAME.hajj} term="(الحج)" />
            <div className="hajj-intro content-block-wide" data-reveal>
              <Env>{screen('hj-1').title}</Env>
              <KP text={para('hj-1', 0)} of={['מנהג פגאני קדום']} />
              <KP text={para('hj-1', 1)} of={["בין ה-8 ל-10 לחודש ד'ו אלחג'ה"]} />
              <KP text={para('hj-1', 2)} of={['פעם אחת בחייו של המוסלמי', 'רק אם ביכולתו']} />
            </div>
            {/* the journey itself: an interactive route map anchored on Mecca — six stations sit as
                numbered stops along a trail; clicking one opens its scene and verbatim text. */}
            <div className="hajj-map-block" data-reveal>
              <h3 className="rm-ed-head hjm-head">{screen('hj-v').title}</h3>
              <HajjRouteMap
                stops={[
                  { label: 'אחראם', place: 'המיקאת', img: 'ihram-real.jpg', title: screen('hj-2').title, paras: [kb(para('hj-2', 0), ['(אחראם)']), kb(para('hj-2', 1)), kb(para('hj-2', 2)), kb(para('hj-2', 3), ['מיקאת'])], x: 80, y: 19 },
                  { label: 'טוואף', place: 'מכה', img: 'tawaf-real.jpg', title: screen('hj-3').title, paras: [kb(para('hj-3', 0), ['(טוואף) שבע פעמים'])], x: 80, y: 74 },
                  { label: 'סעי', place: 'מכה · צפא ומרוה', img: 'hajj-sai.jpg', title: screen('hj-4').title, paras: [kb(para('hj-4', 0), ['צפא ומרוה (סעי)']), kb(para('hj-4', 1), ['מעיין הזמזם'])], x: 84, y: 80 },
                  { label: 'ערפה', place: 'מישור ערפה', img: 'arafat-real.jpg', title: screen('hj-5').title, paras: [kb(para('hj-5', 0), ['העמידה במישור ערפה']), kb(para('hj-5', 1)), kb(para('hj-5', 2), ['ה"עמידה" (וקוף)']), kb(para('hj-5', 3))], x: 22, y: 24 },
                  { label: 'מוזדליפה ומינא', place: 'מוזדליפה ומינא', img: 'hajj-muzdalifah.jpg', title: screen('hj-6').title, paras: [kb(para('hj-6', 0), ['מוזדליפה']), kb(para('hj-6', 1), ['"מינא"']), kb(para('hj-6', 2))], x: 44, y: 60 },
                  { label: 'הקפת הפרידה', place: 'מכה', img: 'kaaba-real.jpg', title: screen('hj-7').title, paras: [kb(para('hj-7', 0), ['חג הקורבן']), kb(para('hj-7', 1)), kb(para('hj-7', 2))], x: 70, y: 86 },
                ]}
              />
            </div>
            <Video id="hj-v" />
            {/* The road's blessing closes the section: the lead-in, the Arabic,
                its Hebrew transliteration, then what it means. The indices are
                the last four entries of hj-7 and are counted from the end —
                writing them as literals broke the moment the source gained the
                transliteration line and silently printed it in place of the
                translation. */}
            <div className="blessing" data-reveal>
              <P text={para('hj-7', 3)} />
              <blockquote className="arabic-quote" lang="ar" dir="rtl">{para('hj-7', 4)}</blockquote>
              <p className="blessing-translit">{para('hj-7', 5)}</p>
              <P text={para('hj-7', 6)} className="blessing-he" />
            </div>
            {/* the close: the chapter hands off to its practice. Reaching this block records the
                reading; the chapter itself is completed there. There is deliberately no second
                way out here — the route back to the chapters list is on the practice page. */}
            <div className="chapter-end" id="chapter-end" data-reveal ref={endRef}>
              <Link className="chapter-end-back" href="/chapter6/practice">
                לתרגול המסכם
              </Link>
              {practiceDone && <span className="chapter-end-done">הושלם</span>}
            </div>
          </section>

        </main>
      </div>
      <SiteFooter />
      </div>
      </div>
    </div>
  )
}
