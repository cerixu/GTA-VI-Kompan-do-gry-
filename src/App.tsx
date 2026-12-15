import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import {
  ArrowDownUp, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight,
  Compass, Crosshair, Filter, Heart,
  MapPin, Minus, Plus, Search, ShieldAlert, Shirt, Sparkles, Store, X,
} from 'lucide-react'
import './App.css'
import mapOffline from './data/map-locations.json'

type Tab = 'home' | 'map' | 'chapters' | 'style' | 'guides'
type ChecklistItem = { id: string; title: string; detail: string; kind: 'missable' | 'optional' | 'tip'; deadline?: string }
type MapPlace = (typeof mapOffline.places)[number]

const ART = {
  hero: '/artwork/an-extended-look-mobile.0f0-3vo3w9u26.jpg',
  poster: '/artwork/poster_full.02ig6s_80ei58.jpg',
  map: '/artwork/leonida-map.jpg',
  trailer: '/artwork/launch-trailer-mobile.11.007xolt5y2.jpg',
  vice: '/artwork/178oa87k22o9k5.0ybiy-vhgu.ck.jpg',
  characters: '/artwork/178ok8411a55o5.0bzs42.6~szfb.jpg',
  landscape: '/artwork/759127o57o8148.10o2xx0.4~r9c.jpg',
}

const GAME_UI = {
  home: '/game-ui/index_brief.webp',
  map: '/game-ui/index_map.webp',
  chapters: '/game-ui/filter_mission_main.webp',
  style: '/game-ui/filter_customization.webp',
  guides: '/game-ui/index_help.webp',
}
const GAME_UI_ACTIVE: Record<Tab, string> = {
  home: '/game-ui/index_brief_focus.webp',
  map: '/game-ui/index_map_focus.webp',
  chapters: '/game-ui/index_task_log_focus.webp',
  style: '/game-ui/filter_customization_neutral.webp',
  guides: '/game-ui/index_help_focus.webp',
}
const GAME_MAP_ICONS: Record<string, string> = {
  Places: '/game-ui/index_location.webp', Collectibles: '/game-ui/filter_exploration.webp',
  Activities: '/game-ui/filter_activities.webp', Crime: '/game-ui/filter_opportunities.webp', Other: '/game-ui/index_map.webp',
}

const mapPlaces: MapPlace[] = mapOffline.places
const countyNames: Record<string, string> = { 'Vice-Dale County': 'Hrabstwo Vice-Dale', 'Kelly County': 'Hrabstwo Kelly', 'Mariana County': 'Hrabstwo Mariana', 'Leonard County': 'Hrabstwo Leonard', 'Lummox County': 'Hrabstwo Lummox' }
const mapGroups: Record<string, string> = mapOffline.groups
const mapKinds: Record<string, string> = mapOffline.kinds
const mapGroupColors: Record<string, string> = { Collectibles: '#f0c46c', Activities: '#62d9e8', Crime: '#ff4c9a', Places: '#a898ff', Other: '#b3c18c' }
const mapCountyLabels = [
  { name: 'Hrabstwo Lummox', x: 52, y: 22 }, { name: 'Hrabstwo Kelly', x: 37, y: 42 },
  { name: 'Hrabstwo Leonard', x: 70, y: 53 }, { name: 'Hrabstwo Vice-Dale', x: 72, y: 70 },
  { name: 'Hrabstwo Mariana', x: 43, y: 84 },
]
const mapPosition = (place: MapPlace) => ({ x: Math.max(0, Math.min(100, place.x * .175 - 23)), y: Math.max(0, Math.min(100, place.y * .137 - 19.8)) })
const mapFilters = ['Wszystko', 'Places', 'Collectibles', 'Activities', 'Crime', 'Other']

const chapters = [
  { id: 1, title: 'Rozdział 1', subtitle: 'Zanim ruszysz dalej', image: ART.vice, note: 'Najwięcej rzeczy łatwo przeoczyć na początku. Sprawdź listę przed misją „Tourist Trap”.' },
  { id: 2, title: 'Rozdział 2', subtitle: 'Nowe możliwości', image: ART.characters, note: 'Zapisuj aktywności i przedmioty związane z bieżącym etapem.' },
  { id: 3, title: 'Rozdział 3', subtitle: 'Drogi się rozchodzą', image: ART.landscape, note: 'Przed finałem rozdziału dokończ opcjonalne wątki, które masz już rozpoczęte.' },
  { id: 4, title: 'Rozdział 4', subtitle: 'Stawka rośnie', image: ART.trailer, note: 'Przed dużymi misjami zrób ręczny zapis i sprawdź poboczne aktywności.' },
  { id: 5, title: 'Rozdział 5', subtitle: 'Ostatni akt', image: ART.poster, note: 'Zachowaj osobny zapis przed końcem historii, jeśli chcesz obejrzeć różne warianty.' },
]

const chapterOneItems: ChecklistItem[] = [
  { id: 'shirley-rum', title: 'Pomoc Shirley: rum', detail: 'Wróć do sąsiadki Jasona po odblokowaniu jej prośby i ukończ zlecenie przed „Pułapką na turystów”.', kind: 'missable', deadline: 'Przed „Pułapką na turystów”' },
  { id: 'shirley-scooter', title: 'Pomoc Shirley: skuter', detail: 'Druga krótka przysługa Shirley może zniknąć po przesunięciu fabuły.', kind: 'missable', deadline: 'Przed „Pułapką na turystów”' },
  { id: 'donnie-revolver', title: 'Rewolwer Donniego', detail: 'W misji „Don widzenia” sprawdź bagażnik, zanim pozbędziesz się samochodu.', kind: 'missable', deadline: 'Podczas „Don widzenia”' },
  { id: 'house-readables', title: 'Przejrzyj dom Jasona', detail: 'Zajrzyj do pomieszczeń i przeczytaj znalezione materiały przed zmianą lokum.', kind: 'optional', deadline: 'Przed końcem rozdziału' },
  { id: 'meditation', title: 'Medytacja na balkonie', detail: 'Po misji „Przyziemne sprawy” wypatruj zaproszenia w domu i skorzystaj z niego przed „Pułapką na turystów”. Wymóg osiągnięcia jest niejednoznaczny.', kind: 'tip', deadline: 'Przed „Pułapką na turystów”' },
  { id: 'manual-save', title: 'Zrób osobny zapis', detail: 'Zapis przed punktem przejścia ułatwia powrót do treści, która znika po zmianie rozdziału.', kind: 'tip' },
]

const guideCards = [
  { id: 'start', category: 'Start', title: 'Pierwsze 30 minut', text: 'Poznaj sterowanie, obejrzyj telefon i mapę. Rób osobny zapis przed misjami, które wyraźnie przesuwają historię.', image: ART.hero, icon: Sparkles, time: '5 min' },
  { id: 'missables', category: '100%', title: 'Pomijalne rzeczy', text: 'Lista przedmiotów, scen i zadań, które mogą zniknąć. Sprawdzaj ją przed dużą misją fabularną.', image: ART.vice, icon: ShieldAlert, time: '8 min' },
  { id: 'map', category: 'Mapa', title: 'Jak czytać mapę Leonidy', text: 'Użyj filtrów, wyszukaj miejsce, przybliż mapę gestem szczypania i przeciągnij, żeby przesunąć widok.', image: ART.map, icon: Compass, time: '3 min' },
  { id: 'order', category: 'Plan', title: 'Kolejność bez pośpiechu', text: 'Zrób poboczne aktywności dostępne w okolicy, zanim rozpoczniesz kolejną misję główną. Postęp jest zapisywany na tym urządzeniu.', image: ART.landscape, icon: ArrowDownUp, time: '4 min' },
  { id: 'save', category: 'Porady', title: 'Zapisy i punkty bez powrotu', text: 'Trzymaj rotacyjne zapisy. Przed przejściem do nowego rozdziału przejrzyj listę pomijalnych zadań.', image: ART.trailer, icon: BookOpen, time: '3 min' },
  { id: 'explore', category: 'Odkrywanie', title: 'Eksploracja Leonidy', text: 'Odkryte miejsca zapisuj jako własne punkty. Filtry mapy pomagają odsiać aktywności od punktów orientacyjnych.', image: ART.characters, icon: MapPin, time: '6 min' },
]

type ClothingStore = { id: string | number; name: string; category?: string; area?: string; lat?: number | null; lng?: number | null }
type ClothingItem = { id: number; slug: string; name: string; category: string; categoryLabel?: string; character: string; color: string; type: string; price: number | null; sourceNote?: string; image: string; url: string; stores: ClothingStore[] }
type CommunityFit = { id: string; name: string; character: string; author: string; image: string; itemCount: number; storeCount: number; style: string; source: string; itemSlugs: string[] }
type GTAfitsData = { attribution: string; outfits: CommunityFit[]; items: ClothingItem[] }
const categoryNames: Record<string, string> = { Tops: 'Góry', Bottoms: 'Spodnie i spódnice', Footwear: 'Obuwie', Accessories: 'Akcesoria', Hair: 'Fryzury', Makeup: 'Makijaż', Manicure: 'Manicure', 'One Pieces': 'Stroje jednoczęściowe', Piercings: 'Piercing', Tattoos: 'Tatuaże' }
const styleNames: Record<string, string> = { Streetwear: 'Uliczna', Nightlife: 'Nocna', 'Biker & Racing': 'Motocyklowa', 'Alt & Goth': 'Alternatywna', 'All Black': 'Czerń', Casual: 'Codzienna', Sportswear: 'Sportowa', Baddie: 'Odważna', Luxury: 'Luksusowa', Couple: 'Dla par', Beachwear: 'Plażowa', Y2K: 'Y2K', Formal: 'Elegancka', Cosplay: 'Kostiumowa', Vintage: 'Retro', Heist: 'Napadowa', Western: 'Westernowa' }
const categoryName = (category: string) => categoryNames[category] ?? category
const polishStyle = (style: string) => style.split(' · ').map((tag) => styleNames[tag] ?? tag).join(' · ')

type SavedLook = { id: string; name: string; character: 'Lucia' | 'Jason'; referenceId: string; top: string; bottom: string; shoes: string; accessories: string; store: string; notes: string }

const guideCategories = ['Wszystko', 'Start', '100%', 'Mapa', 'Plan', 'Porady', 'Odkrywanie'] as const

function readJSON<T>(key: string, fallback: T): T {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) as T : fallback } catch { return fallback }
}

function App() {
  const [gtafitsOffline, setGtafitsOffline] = useState<GTAfitsData>({ attribution: '', outfits: [], items: [] })
  const [catalogReady, setCatalogReady] = useState(false)
  const communityFits = gtafitsOffline.outfits
  const clothingItems = gtafitsOffline.items
  const [tab, setTab] = useState<Tab>('home')
  const [currentChapter, setCurrentChapter] = useState(() => readJSON('leonida-current-chapter', 1))
  const [completed, setCompleted] = useState<Record<string, boolean>>(() => readJSON('leonida-checks', {}))
  const [query, setQuery] = useState('')
  const [mapQuery, setMapQuery] = useState('')
  const [guideQuery, setGuideQuery] = useState('')
  const [selectedFilter, setSelectedFilter] = useState<string>('Wszystko')
  const [selectedGuideCategory, setSelectedGuideCategory] = useState<string>('Wszystko')
  const [selectedPlace, setSelectedPlace] = useState<MapPlace | null>(null)
  const [expandedChapter, setExpandedChapter] = useState<number | null>(1)
  const [selectedGuide, setSelectedGuide] = useState<(typeof guideCards)[number] | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [fitCharacter, setFitCharacter] = useState<'Lucia' | 'Jason'>('Lucia')
  const [fitFilter, setFitFilter] = useState('Wszystkie')
  const [fitQuery, setFitQuery] = useState('')
  const [fitGalleryLimit, setFitGalleryLimit] = useState(96)
  const [selectedFitId, setSelectedFitId] = useState('305219949')
  const [fitDetailOpen, setFitDetailOpen] = useState(false)
  const [catalogQuery, setCatalogQuery] = useState('')
  const [catalogCategory, setCatalogCategory] = useState('Wszystkie')
  const [catalogCharacter, setCatalogCharacter] = useState<'Wszyscy' | 'Lucia' | 'Jason'>('Wszyscy')
  const [catalogLimit, setCatalogLimit] = useState(96)
  const [selectedItem, setSelectedItem] = useState<ClothingItem | null>(null)
  const [styleMode, setStyleMode] = useState<'Pomysły GTAfits' | 'Katalog ubrań' | 'Moje projekty'>('Pomysły GTAfits')
  const [savedLooks, setSavedLooks] = useState<SavedLook[]>(() => readJSON('leonida-saved-looks', []))
  const [builderOpen, setBuilderOpen] = useState(false)
  const [draftLook, setDraftLook] = useState<Omit<SavedLook, 'id'>>({ name: '', character: 'Lucia', referenceId: '305219949', top: '', bottom: '', shoes: '', accessories: '', store: '', notes: '' })
  const mapViewport = useRef<HTMLDivElement>(null)
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null)

  useEffect(() => { localStorage.setItem('leonida-current-chapter', JSON.stringify(currentChapter)) }, [currentChapter])
  useEffect(() => { localStorage.setItem('leonida-checks', JSON.stringify(completed)) }, [completed])
  useEffect(() => { fetch('/gtafits/catalog.json').then((response) => response.json()).then((data: GTAfitsData) => { setGtafitsOffline(data); setCatalogReady(true) }).catch(() => setCatalogReady(true)) }, [])

  const filteredPlaces = useMemo(() => mapPlaces.filter((place) => {
    const matchesGroup = selectedFilter === 'Wszystko' || place.group === selectedFilter
    const matchesQuery = `${place.name} ${place.district ?? ''} ${mapKinds[place.kind] ?? place.kind} ${mapGroups[place.group] ?? place.group}`.toLowerCase().includes(mapQuery.toLowerCase())
    return matchesGroup && matchesQuery
  }), [selectedFilter, mapQuery])
  const mapMarkers = useMemo(() => {
    const cell = Math.max(2.5, 15 / zoom)
    const buckets = new Map<string, { points: MapPlace[]; x: number; y: number }>()
    for (const place of filteredPlaces) {
      const position = mapPosition(place)
      const key = `${Math.floor(position.x / cell)}:${Math.floor(position.y / cell)}`
      const bucket = buckets.get(key) ?? { points: [], x: 0, y: 0 }
      bucket.points.push(place)
      bucket.x += position.x
      bucket.y += position.y
      buckets.set(key, bucket)
    }
    return [...buckets.values()].map((bucket) => ({
      ...bucket,
      x: bucket.x / bucket.points.length,
      y: bucket.y / bucket.points.length,
      primary: bucket.points[0],
      total: bucket.points.length,
    }))
  }, [filteredPlaces, zoom])
  const fitsForCharacter = useMemo(() => communityFits.filter((fit) => fit.character === fitCharacter && (fitFilter === 'Wszystkie' || polishStyle(fit.style).toLowerCase().includes(fitFilter.toLowerCase())) && `${fit.name} ${fit.author} ${polishStyle(fit.style)}`.toLowerCase().includes(fitQuery.toLowerCase())), [communityFits, fitCharacter, fitFilter, fitQuery])
  const selectedFit = communityFits.find((fit) => fit.id === selectedFitId) ?? fitsForCharacter[0] ?? communityFits.find((fit) => fit.character === fitCharacter) ?? communityFits[0]
  const selectedFitItems = (selectedFit?.itemSlugs ?? []).map((slug) => clothingItems.find((item) => item.slug === slug)).filter((item): item is ClothingItem => !!item)
  const styleFilters = useMemo(() => ['Wszystkie', ...new Set(communityFits.flatMap((fit) => fit.style.split(' · ').filter(Boolean).map((style) => styleNames[style] ?? style)))], [communityFits])
  const catalogCategories = useMemo(() => ['Wszystkie', ...new Set(clothingItems.map((item) => categoryName(item.category)))], [clothingItems])
  const filteredClothing = useMemo(() => clothingItems.filter((item) => (catalogCategory === 'Wszystkie' || categoryName(item.category) === catalogCategory) && (catalogCharacter === 'Wszyscy' || item.character === catalogCharacter) && `${item.name} ${categoryName(item.category)} ${item.type} ${item.color} ${item.stores.map((store) => `${store.name} ${store.area}`).join(' ')}`.toLowerCase().includes(catalogQuery.toLowerCase())), [clothingItems, catalogCategory, catalogCharacter, catalogQuery])

  const checklistCount = chapterOneItems.length
  const completedCount = chapterOneItems.filter((item) => completed[item.id]).length
  const percent = Math.round(completedCount / checklistCount * 100)
  const activeChapter = chapters.find((chapter) => chapter.id === currentChapter) ?? chapters[0]

  function setZoomAround(nextZoom: number, x?: number, y?: number) {
    const clamped = Math.min(5.5, Math.max(.8, nextZoom))
    if (x !== undefined && y !== undefined && mapViewport.current) {
      const rect = mapViewport.current.getBoundingClientRect()
      const cx = x - rect.left - rect.width / 2
      const cy = y - rect.top - rect.height / 2
      const ratio = clamped / zoom
      setOffset((old) => ({ x: cx - (cx - old.x) * ratio, y: cy - (cy - old.y) * ratio }))
    }
    setZoom(clamped)
  }

  useEffect(() => { localStorage.setItem('leonida-saved-looks', JSON.stringify(savedLooks)) }, [savedLooks])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    event.currentTarget.setPointerCapture(event.pointerId)
    if (pointers.current.size === 1) {
      dragStart.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }
      setDragging(true)
    } else if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()]
      pinchStart.current = { distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom }
      dragStart.current = null
      setDragging(false)
    }
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = [...pointers.current.values()]
      const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      setZoom(Math.min(3.2, Math.max(.8, pinchStart.current.zoom * distance / pinchStart.current.distance)))
    } else if (dragStart.current) {
      setOffset({ x: dragStart.current.ox + event.clientX - dragStart.current.x, y: dragStart.current.oy + event.clientY - dragStart.current.y })
    }
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinchStart.current = null
    if (pointers.current.size === 1) {
      const [id, point] = [...pointers.current.entries()][0]
      dragStart.current = { x: point.x, y: point.y, ox: offset.x, oy: offset.y }
      void id
    } else {
      dragStart.current = null
      setDragging(false)
    }
  }

  const homeTab = tab === 'home'
  const toggleCompleted = (id: string) => setCompleted((old) => ({ ...old, [id]: !old[id] }))
  const changeTab = (next: Tab) => { setTab(next); setSearchOpen(false); setSelectedGuide(null) }
  const tabItems: { key: Tab; label: string; icon: string }[] = [
    { key: 'home', label: 'Główna', icon: GAME_UI.home }, { key: 'map', label: 'Mapa', icon: GAME_UI.map },
    { key: 'chapters', label: 'Rozdziały', icon: GAME_UI.chapters }, { key: 'style', label: 'Stylizacje', icon: GAME_UI.style }, { key: 'guides', label: 'Poradniki', icon: GAME_UI.guides },
  ]

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => changeTab('home')} aria-label="Strona główna">
          <span className="brand-game-logo"><img src={ART.poster} alt="Grand Theft Auto VI"/></span>
          <span className="brand-name">LEONIDA <i>GTA VI</i></span>
        </button>
        <div className="top-actions">
          <button className="icon-button search-trigger" aria-label="Szukaj" onClick={() => setSearchOpen(true)}><Search size={18}/></button>
          <button className="avatar-button game-settings-button" onClick={() => setMenuOpen((open) => !open)} aria-label="Menu"><img src="/game-ui/index_settings.webp" alt=""/></button>
        </div>
        {menuOpen && <div className="small-menu"><button onClick={() => { setMenuOpen(false); setSelectedGuide({ ...guideCards[0], title: 'Źródła i informacje', text: 'Materiały wizualne i mapa: Rockstar Games. Interfejsowe ikony gry: tekstury Rockstar Games opublikowane w GTA VI Explorer. Punkty mapy: Open GTA 6 Map (fbritoferreira), CC BY 4.0. Dane zapisane w aplikacji działają offline. Nazwy i opisy misji: polskie poradniki społeczności.' }) }}>Źródła i informacje</button><button onClick={() => { setCompleted({}); setCurrentChapter(1); setMenuOpen(false) }}>Wyczyść postęp</button></div>}
      </header>

      <main className="main-content">
        {homeTab && <section className="home-view gta-home">
          <div className="gta-home-cover" style={{ backgroundImage: `linear-gradient(180deg,rgba(8,10,19,.03) 3%,rgba(8,10,19,.04) 42%,#080a13 100%), url(${ART.hero})` }}>
            <div className="gta-cover-top"><span>VICE CITY</span><span>LEONIDA</span></div>
            <div className="gta-cover-bottom"><span className="gta-cover-kicker">ROZDZIAŁ</span><h1>0{currentChapter}</h1></div>
            <span className="gta-cover-credit">GRAFIKA ROCKSTAR GAMES</span>
          </div>

          <div className="gta-progress-strip" role="button" tabIndex={0} onClick={() => changeTab('chapters')} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') changeTab('chapters') }}>
            <img src="/game-ui/index_progress.webp" alt=""/><div className="gta-progress-info"><span>POSTĘP ROZDZIAŁU 0{currentChapter}</span><strong>{completedCount} <i>/ {checklistCount}</i></strong></div>
            <div className="gta-progress-track"><i style={{ width: `${percent}%` }}/></div><img className="gta-progress-chevron" src="/game-ui/index_progress_focus.webp" alt="Otwórz plan"/>
          </div>

          <div className="gta-menu-heading"><span>MENU</span><i>LEONIDA · {mapPlaces.length.toLocaleString('pl-PL')} PUNKTÓW</i></div>
          <div className="gta-menu-grid">
            <button className="gta-menu-tile tile-map" onClick={() => changeTab('map')} style={{ backgroundImage: `linear-gradient(0deg,#080a13e8,transparent 90%),url(${ART.map})` }}><span className="gta-tile-icon"><img src={GAME_UI.map} alt=""/></span><span className="gta-tile-copy"><small>10 150 MIEJSC</small><strong>Mapa</strong></span><img className="gta-tile-arrow" src="/game-ui/index_map_focus.webp" alt=""/></button>
            <button className="gta-menu-tile tile-chapters" onClick={() => changeTab('chapters')} style={{ backgroundImage: `linear-gradient(0deg,#080a13e8,transparent 90%),url(${ART.vice})` }}><span className="gta-tile-icon"><img src={GAME_UI.chapters} alt=""/></span><span className="gta-tile-copy"><small>KOLEJNOŚĆ · POMIJALNE</small><strong>Rozdziały</strong></span><img className="gta-tile-arrow" src="/game-ui/index_task_log_focus.webp" alt=""/></button>
            <button className="gta-menu-tile tile-style" onClick={() => changeTab('style')} style={{ backgroundImage: `linear-gradient(0deg,#080a13e8,transparent 90%),url(${ART.hero})` }}><span className="gta-tile-icon"><img src={GAME_UI.style} alt=""/></span><span className="gta-tile-copy"><small>{clothingItems.length} ELEMENTÓW</small><strong>Stylizacje</strong></span><img className="gta-tile-arrow" src="/game-ui/index_activities_focus.webp" alt=""/></button>
            <button className="gta-menu-tile tile-guides" onClick={() => changeTab('guides')} style={{ backgroundImage: `linear-gradient(0deg,#080a13e8,transparent 90%),url(${ART.landscape})` }}><span className="gta-tile-icon"><img src={GAME_UI.guides} alt=""/></span><span className="gta-tile-copy"><small>PORADNIKI · WSKAZÓWKI</small><strong>Poradniki</strong></span><img className="gta-tile-arrow" src="/game-ui/index_help_focus.webp" alt=""/></button>
          </div>

          <button className="gta-missable-bar" onClick={() => { setExpandedChapter(1); changeTab('chapters') }}><img src="/game-ui/filter_mission_side.webp" alt=""/><span><small>DO SPRAWDZENIA PRZED</small><strong>„Pułapką na turystów”</strong></span><img className="gta-missable-arrow" src="/game-ui/index_brief_focus.webp" alt="Otwórz checklistę"/></button>
          <div className="content-credit">Grafika © Rockstar Games · Interfejsowe ikony gry © Rockstar Games, zasób: <a href="https://six.mics.dev/ui-art" target="_blank" rel="noreferrer">GTA VI Explorer</a></div>
        </section>}

        {tab === 'map' && <section className="map-view">
          <div className="page-heading map-heading"><div><div className="section-label">{mapPlaces.length.toLocaleString('pl-PL')} PUNKTÓW · DZIAŁA OFFLINE</div><h1>Mapa <em>Leonidy</em></h1></div><button className="square-button" onClick={() => { setOffset({ x: 0, y: 0 }); setZoom(1) }} title="Wycentruj mapę"><Crosshair size={17}/></button></div>
          <div className="map-search"><Search size={16}/><input aria-label="Szukaj miejsca" placeholder="Nazwa miejsca lub punktu" value={mapQuery} onChange={(e) => setMapQuery(e.target.value)}/>{mapQuery && <button className="clear-search" onClick={() => setMapQuery('')}><X size={14}/></button>}<span className="map-search-divider"/><button className="filter-toggle" onClick={() => setSelectedFilter(selectedFilter === 'Wszystko' ? 'Places' : 'Wszystko')}><Filter size={15}/> Filtry</button></div>
          <div className="filter-row" role="group" aria-label="Filtruj typy miejsc">{mapFilters.map((filter) => <button key={filter} className={`filter-chip gta-map-filter ${selectedFilter === filter ? 'active' : ''}`} onClick={() => setSelectedFilter(filter)}>{filter !== 'Wszystko' && <img src={GAME_MAP_ICONS[filter]} alt=""/>}{filter === 'Wszystko' ? filter : mapGroups[filter]}</button>)}</div>
          <div className="map-panel" ref={mapViewport} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={(e) => { e.preventDefault(); setZoomAround(zoom * (e.deltaY < 0 ? 1.12 : .9), e.clientX, e.clientY) }}>
            <div className="map-grid-bg"/>
            <div className={`map-canvas ${dragging ? 'dragging' : ''}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>
              <div className="map-artboard"><img src={ART.map} className="official-map" draggable="false" alt="Oficjalna mapa Leonidy od Rockstar Games"/>
                {mapCountyLabels.map((county) => <span className="map-county-label" key={county.name} style={{ left: `${county.x}%`, top: `${county.y}%` }}>{county.name}</span>)}
                {mapMarkers.map((marker) => <button key={`${marker.primary.id}-${marker.total}`} className={`map-marker ${selectedPlace?.id === marker.primary.id ? 'selected' : ''} ${marker.total > 1 ? 'cluster-marker' : ''}`} style={{ left: `${marker.x}%`, top: `${marker.y}%`, '--marker-color': mapGroupColors[marker.primary.group] ?? '#ff4c9a' } as CSSProperties} onClick={(event) => { event.stopPropagation(); if (marker.total === 1 || zoom >= 5.25) setSelectedPlace(marker.primary); else setZoomAround(zoom * 1.45, event.clientX, event.clientY) }} aria-label={marker.total > 1 ? `${marker.total} punktów` : marker.primary.name} title={marker.total > 1 ? `${marker.total} punktów` : marker.primary.name}><span className="marker-dot">{marker.total > 1 ? marker.total.toLocaleString('pl-PL') : <img src={GAME_MAP_ICONS[marker.primary.group] ?? GAME_MAP_ICONS.Other} alt=""/>}</span>{marker.total === 1 && <span className="marker-label">{marker.primary.name}</span>}</button>)}
              </div>
            </div>
            <div className="map-controls" onPointerDown={(e) => e.stopPropagation()}><button onClick={() => setZoomAround(zoom + .25)} aria-label="Przybliż"><Plus size={18}/></button><button onClick={() => setZoomAround(zoom - .25)} aria-label="Oddal"><Minus size={18}/></button><span className="control-divider"/><button onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }) }} aria-label="Resetuj widok"><Crosshair size={16}/></button></div>
            <div className="scale-indicator"><span className="scale-number">{Math.round(zoom * 100)}%</span><div className="scale-rule" style={{ width: `${Math.min(76, 26 + 9 * zoom)}px` }}/><span>SKALA</span></div>
            <div className="map-legend"><span><i className="legend-dot magenta"/> Przestępstwa</span><span><i className="legend-dot cyan"/> Aktywności</span><span><i className="legend-dot yellow"/> Znajdźki</span><span><i className="legend-dot violet"/> Miejsca</span></div>
            <div className="map-attribution">Mapa © Rockstar Games · Dane: <a href="https://github.com/fbritoferreira/gta6" target="_blank" rel="noreferrer">Open GTA 6 Map, CC BY 4.0</a></div>
          </div>
          <div className="map-results"><div className="map-results-head"><span>{filteredPlaces.length.toLocaleString('pl-PL')} PUNKTÓW</span><button onClick={() => { setSelectedFilter('Wszystko'); setMapQuery('') }}>WYCZYŚĆ FILTRY <X size={12}/></button></div>{filteredPlaces.slice(0, 5).map((place) => <button key={place.id} className="place-row" onClick={() => { setSelectedPlace(place); setOffset({ x: 0, y: 0 }); setZoom(1.5) }}><span className="place-pin" style={{ color: mapGroupColors[place.group] }}><MapPin size={14}/></span><span className="place-info"><strong>{place.name}</strong><small>{mapKinds[place.kind] ?? place.kind} · {countyNames[place.district ?? ''] ?? place.district ?? 'Leonida'}</small></span><ChevronRight size={15}/></button>)}</div>
          {selectedPlace && <div className="place-sheet"><button className="sheet-close" onClick={() => setSelectedPlace(null)} aria-label="Zamknij"><X size={17}/></button><span className="section-label">{mapKinds[selectedPlace.kind] ?? selectedPlace.kind} · {countyNames[selectedPlace.district ?? ''] ?? selectedPlace.district ?? 'Leonida'}</span><strong>{selectedPlace.name}</strong><button className="text-button" onClick={() => setCompleted((old) => ({ ...old, [`place:${selectedPlace.id}`]: !old[`place:${selectedPlace.id}`] }))}>{completed[`place:${selectedPlace.id}`] ? <Check size={14}/> : <Heart size={14}/>} {completed[`place:${selectedPlace.id}`] ? 'ZAPISANO' : 'ZAPISZ PUNKT'}</button></div>}
        </section>}

        {tab === 'chapters' && <section className="chapters-view">
          <div className="page-heading"><div><div className="section-label">DOBRZE ROZPLANUJ KOLEJNOŚĆ</div><h1>Plan <em>rozdziałów</em></h1><p>Checklisty i rzeczy do sprawdzenia przed kolejnym punktem historii.</p></div><button className="chapter-select" onClick={() => setCurrentChapter((currentChapter % 5) + 1)}>GRAM: {activeChapter.title.toUpperCase()} <ChevronDown size={14}/></button></div>
          <div className="spoiler-note"><ShieldAlert size={15}/><span><strong>Spoilery:</strong> nazwy misji i wskazówki fabularne pojawiają się po rozwinięciu rozdziału.</span></div>
          <div className="chapter-list">{chapters.map((chapter) => {
            const opened = expandedChapter === chapter.id
            const items = chapter.id === 1 ? chapterOneItems : [{ id: `chapter-${chapter.id}-manual-save`, title: 'Utwórz osobny zapis', detail: 'Przed dużą misją utwórz nowy zapis i nie nadpisuj jedynego save’a.', kind: 'tip' as const }, { id: `chapter-${chapter.id}-sidequests`, title: 'Sprawdź aktywne poboczne wątki', detail: 'Dokończ zadania, które już pojawiły się na mapie. Niektóre aktywności są powiązane z aktualnym etapem.', kind: 'optional' as const }, { id: `chapter-${chapter.id}-explore`, title: 'Odwiedź nowe miejsca', detail: 'Zaznacz interesujące punkty na mapie i wróć do nich przed przejściem dalej.', kind: 'tip' as const }]
            const done = items.filter((item) => completed[item.id]).length
            return <article className={`chapter-card ${opened ? 'opened' : ''}`} key={chapter.id}>
              <button className="chapter-card-head" onClick={() => setExpandedChapter(opened ? null : chapter.id)}>
                <div className="chapter-art" style={{ backgroundImage: `url(${chapter.image})` }}/><div className="chapter-card-meta"><span className="chapter-mini">ROZDZIAŁ 0{chapter.id}</span><strong>{chapter.title}</strong><small>{chapter.subtitle}</small></div>
                <div className="chapter-progress"><span>{done}/{items.length}</span><div className="progress-track"><i style={{ width: `${items.length ? done / items.length * 100 : 0}%` }}/></div></div><ChevronDown size={16} className="chapter-chevron"/>
              </button>
              {opened && <div className="checklist-panel"><p className="chapter-note">{chapter.note}</p>{items.map((item) => <ChecklistRow key={item.id} item={item} checked={!!completed[item.id]} onToggle={() => toggleCompleted(item.id)}/>)}{chapter.id === 1 && <a className="source-link" href="https://gtadojo.com/guides/chapter-1-walkthrough-and-missables" target="_blank" rel="noreferrer">Źródło: GTA Dojo · lista rozdziału 1 <ArrowRight size={12}/></a>}</div>}
            </article>
          })}</div>
          <div className="check-progress-card"><div><span className="section-label">ROZDZIAŁ 1 · TWÓJ POSTĘP</span><strong>{percent}%</strong><small>{completedCount} z {checklistCount} wskazówek odhaczone</small></div><div className="progress-ring" style={{ background: `conic-gradient(var(--pink) ${percent * 3.6}deg, #282a3d 0deg)` }}><span>{percent}%</span></div></div>
        </section>}

        {tab === 'style' && !catalogReady && <section className="style-view"><div className="section-label">ŁADOWANIE KATALOGU STYLIZACJI…</div></section>}
        {tab === 'style' && catalogReady && <section className="style-view">
          <div className="page-heading style-heading"><div><div className="section-label">STYLIZACJE · {clothingItems.length} ELEMENTÓW</div><h1>Garderoba</h1></div></div>
          <div className="style-mode-tabs">{(['Pomysły GTAfits', 'Katalog ubrań', 'Moje projekty'] as const).map((mode) => <button key={mode} className={styleMode === mode ? 'active' : ''} onClick={() => setStyleMode(mode)}>{mode === 'Pomysły GTAfits' ? <Sparkles size={14}/> : mode === 'Katalog ubrań' ? <Store size={14}/> : <Heart size={14}/>} {mode === 'Pomysły GTAfits' ? 'Stylizacje' : mode === 'Katalog ubrań' ? 'Ubrania' : 'Projekty'}</button>)}</div>

          {styleMode === 'Pomysły GTAfits' && <>
            <div className="fit-character-switch"><span className="section-label">POSTAĆ · {communityFits.length.toLocaleString('pl-PL')} STYLIZACJI</span><div className="character-switch">{(['Lucia', 'Jason'] as const).map((name) => <button key={name} className={fitCharacter === name ? 'active' : ''} onClick={() => { setFitCharacter(name); setSelectedFitId(communityFits.find((fit) => fit.character === name)?.id ?? ''); setFitGalleryLimit(96) }}>{name === 'Lucia' ? 'LUCIA CAMINOS' : 'JASON DUVAL'}</button>)}</div></div>
            <div className="fit-live-card">
              <img src={selectedFit.image} alt={`Stylizacja ${selectedFit.name} na postaci ${selectedFit.character} · GTAfits`} className="fit-live-image"/>
              <div className="fit-live-shade"/>
              <div className="fit-live-stamp"><span className="live-dot"/> {selectedFit.character.toUpperCase()}</div>
              <div className="fit-live-caption"><span className="fit-style-tag">{polishStyle(selectedFit.style)}</span><h2>{selectedFit.name}</h2><p>{selectedFit.itemCount} elementów · {selectedFit.author}</p></div>
              <button className="fit-expand" onClick={() => setFitDetailOpen(true)} aria-label="Szczegóły stylizacji"><ArrowRight size={17}/></button>
            </div>
            <div className="fit-stats-row"><span><Shirt size={15}/><strong>{selectedFit.itemCount}</strong> elementów</span><span><Store size={15}/><strong>{selectedFit.storeCount}</strong> sklepów</span><button onClick={() => { setDraftLook((old) => ({ ...old, character: selectedFit.character as 'Lucia' | 'Jason', referenceId: selectedFit.id, name: selectedFit.name })); setStyleMode('Moje projekty'); setBuilderOpen(true) }}><Heart size={14}/> ZAPROJEKTUJ WŁASNĄ WERSJĘ</button></div>
            <div className="fit-detail-strip"><div className="section-label">ELEMENTY ZESTAWU · {selectedFitItems.length}</div>{selectedFitItems.slice(0, 5).map((item) => <button className="fit-piece fit-piece-button" key={item.slug} onClick={() => setSelectedItem(item)}><span className="piece-icon"><Shirt size={14}/></span><span>{item.name}<small>{categoryName(item.category)}</small></span><ChevronRight size={14}/></button>)}{selectedFitItems.length > 5 && <button className="text-button" onClick={() => setStyleMode('Katalog ubrań')}>POKAŻ KATALOG <ArrowRight size={13}/></button>}</div>
            <div className="fit-gallery-heading"><div><div className="section-label">STYLIZACJE SPOŁECZNOŚCI</div><h2>Wybierz styl</h2></div></div>
            <div className="fit-search"><Search size={16}/><input aria-label="Szukaj stylizacji lub autora" placeholder="Szukaj stylizacji, autora lub stylu" value={fitQuery} onChange={(event) => { setFitQuery(event.target.value); setFitGalleryLimit(96) }}/>{fitQuery && <button className="clear-search" onClick={() => setFitQuery('')} aria-label="Wyczyść wyszukiwanie"><X size={14}/></button>}</div>
            <div className="fit-filters">{styleFilters.map((filter) => <button key={filter} className={`filter-chip ${fitFilter === filter ? 'active' : ''}`} onClick={() => { setFitFilter(filter); setFitGalleryLimit(96) }}>{filter}</button>)}</div>
            <div className="fit-results-count">{fitsForCharacter.length.toLocaleString('pl-PL')} STYLIZACJI · {fitCharacter.toUpperCase()}</div>
            <div className="fit-gallery">{fitsForCharacter.slice(0, fitGalleryLimit).map((fit) => <button key={fit.id} className={`fit-thumb ${selectedFit.id === fit.id ? 'active' : ''}`} onClick={() => { setSelectedFitId(fit.id); setFitDetailOpen(false) }}><img src={fit.image} loading="lazy" alt={`Stylizacja ${fit.name} z GTAfits`}/><span className="fit-thumb-overlay"/><span className="fit-thumb-character">{fit.character.toUpperCase()}</span><strong>{fit.name}</strong><small>@{fit.author} · {fit.itemCount} elementów</small></button>)}</div>
            {fitsForCharacter.length > fitGalleryLimit && <button className="primary-button full-button fit-load-more" onClick={() => setFitGalleryLimit((limit) => limit + 96)}>POKAŻ KOLEJNE 96 · POZOSTAŁO {fitsForCharacter.length - fitGalleryLimit}</button>}
            <div className="gtafits-credit"><span>Źródło stylizacji i danych: <strong>GTAfits.com</strong></span></div>
          </>}

          {styleMode === 'Katalog ubrań' && <div className="catalog-view"><div className="catalog-toolbar"><div><span className="section-label">KATALOG · {filteredClothing.length.toLocaleString('pl-PL')} ELEMENTÓW</span><h2>Ubrania</h2></div></div><div className="catalog-search"><Search size={16}/><input value={catalogQuery} onChange={(event) => { setCatalogQuery(event.target.value); setCatalogLimit(96) }} placeholder="Szukaj ubrania, sklepu, koloru"/><button onClick={() => { setCatalogQuery(''); setCatalogCategory('Wszystkie'); setCatalogCharacter('Wszyscy'); setCatalogLimit(96) }}>WYCZYŚĆ</button></div><div className="catalog-person-tabs">{(['Wszyscy', 'Lucia', 'Jason'] as const).map((name) => <button key={name} className={catalogCharacter === name ? 'active' : ''} onClick={() => { setCatalogCharacter(name); setCatalogLimit(96) }}>{name}</button>)}</div><div className="catalog-categories">{catalogCategories.map((category) => <button className={`filter-chip ${catalogCategory === category ? 'active' : ''}`} key={category} onClick={() => { setCatalogCategory(category); setCatalogLimit(96) }}>{category}</button>)}</div><div className="clothing-grid">{filteredClothing.slice(0, catalogLimit).map((item) => <button className="clothing-card" key={item.slug} onClick={() => setSelectedItem(item)}><img src={item.image} loading="lazy" alt={item.name}/><span className="clothing-card-body"><small>{categoryName(item.category)} · {item.character}</small><strong>{item.name}</strong><span>{item.price ? `$${item.price}` : 'Cena niepodana'}</span></span></button>)}</div>{filteredClothing.length === 0 && <div className="empty-looks">Brak wyników</div>}{filteredClothing.length > catalogLimit && <button className="primary-button full-button fit-load-more" onClick={() => setCatalogLimit((limit) => limit + 96)}>POKAŻ KOLEJNE 96 · POZOSTAŁO {filteredClothing.length - catalogLimit}</button>}</div>}

          {styleMode === 'Moje projekty' && <div className="my-looks-view"><div className="catalog-toolbar"><div><span className="section-label">TWOJA GARDEROBA</span><h2>Zapisane projekty</h2></div><button className="primary-button compact" onClick={() => { setDraftLook({ name: '', character: fitCharacter, referenceId: selectedFit.id, top: '', bottom: '', shoes: '', accessories: '', store: '', notes: '' }); setBuilderOpen(true) }}><Plus size={14}/> NOWY PROJEKT</button></div>
            {savedLooks.length === 0 ? <div className="empty-looks"><div className="empty-icon"><Shirt size={25}/></div><strong>Brak zapisanych stylizacji</strong><button className="primary-button compact" onClick={() => setBuilderOpen(true)}><Plus size={14}/> NOWY PROJEKT</button></div> : <div className="saved-look-list">{savedLooks.map((look) => { const ref = communityFits.find((fit) => fit.id === look.referenceId) ?? communityFits[0]; const chosen = [look.top, look.bottom, look.shoes, look.accessories].map((id) => clothingItems.find((item) => item.slug === id)).filter(Boolean); return <article className="saved-look-card" key={look.id}><img src={ref.image} alt={look.name}/><div><span className="section-label">{look.character.toUpperCase()}</span><strong>{look.name}</strong><small>{chosen.map((item) => item!.name).join(' · ')}</small><small>{chosen.flatMap((item) => item!.stores.map((store) => store.name)).filter((name, index, list) => list.indexOf(name) === index).join(' · ')}</small></div><button className="delete-look" onClick={() => setSavedLooks((old) => old.filter((item) => item.id !== look.id))} aria-label="Usuń stylizację"><X size={15}/></button></article>})}</div>}
          </div>}
        </section>}

        {tab === 'guides' && <section className="guides-view">
          <div className="page-heading"><div><div className="section-label">KRÓTKO, KONKRETNIE, W TWOIM TEMPIE</div><h1>Poradniki <em>polowe</em></h1><p>Znajdź odpowiedź bez przekopywania się przez spoilery.</p></div></div>
          <div className="guide-search"><Search size={17}/><input placeholder="Szukaj poradnika..." value={guideQuery} onChange={(e) => setGuideQuery(e.target.value)}/>{guideQuery && <button onClick={() => setGuideQuery('')}><X size={14}/></button>}</div>
          <div className="guide-categories">{guideCategories.map((category) => <button className={`filter-chip ${selectedGuideCategory === category ? 'active' : ''}`} key={category} onClick={() => setSelectedGuideCategory(category)}>{category}</button>)}</div>
          {selectedGuide ? <div className="guide-detail"><button className="back-button" onClick={() => setSelectedGuide(null)}><ArrowLeft size={15}/> WSZYSTKIE PORADNIKI</button><div className="guide-detail-art" style={{ backgroundImage: `linear-gradient(0deg,#101321 0%,transparent 90%),url(${selectedGuide.image})` }}/><span className="section-label">{selectedGuide.category.toUpperCase()} · {selectedGuide.time.toUpperCase()}</span><h2>{selectedGuide.title}</h2><p>{selectedGuide.text}</p></div> : <div className="guide-grid">{guideCards.filter((guide) => (selectedGuideCategory === 'Wszystko' || guide.category === selectedGuideCategory) && `${guide.title} ${guide.text} ${guide.category}`.toLowerCase().includes(guideQuery.toLowerCase())).map((guide) => <button key={guide.id} className="guide-card" onClick={() => guide.id === 'map' ? changeTab('map') : setSelectedGuide(guide)}><div className="guide-card-image" style={{ backgroundImage: `linear-gradient(0deg,rgba(8,10,20,.62),transparent),url(${guide.image})` }}><span className="guide-tag">{guide.category}</span><span className="guide-time">{guide.time}</span></div><div className="guide-card-content"><strong>{guide.title}</strong><p>{guide.text}</p><span className="read-link">CZYTAJ PORADNIK <ArrowRight size={12}/></span></div></button>)}</div>}
          <div className="content-credit">Materiały wizualne © Rockstar Games · Zewnętrzne źródła poradników oznaczono przy checklistach</div>
        </section>}
      </main>

      <nav className="bottom-nav" aria-label="Nawigacja główna">{tabItems.map(({ key, label, icon }) => <button className={tab === key ? 'active' : ''} onClick={() => changeTab(key)} key={key} aria-current={tab === key ? 'page' : undefined}><span className="nav-game-icon"><img src={tab === key ? GAME_UI_ACTIVE[key] : icon} alt=""/></span><span>{label}</span></button>)}</nav>

      {searchOpen && <div className="search-overlay" role="dialog" aria-modal="true"><div className="search-modal"><div className="search-modal-head"><Search size={18}/><input autoFocus placeholder="Szukaj miejsca, aktywności, poradnika..." value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setSearchOpen(false); if (e.key === 'Enter') { setSearchOpen(false); changeTab(query.toLowerCase().includes('map') ? 'map' : 'guides') } }}/><button onClick={() => setSearchOpen(false)}><X size={17}/></button></div><div className="search-suggestions"><span className="section-label">SZYBKIE SKRÓTY</span><button onClick={() => { setSearchOpen(false); changeTab('map') }}><MapPin size={15}/> Miejsca na mapie <ArrowRight size={13}/></button><button onClick={() => { setSearchOpen(false); changeTab('chapters') }}><ShieldAlert size={15}/> Pomijalne rzeczy <ArrowRight size={13}/></button><button onClick={() => { setSearchOpen(false); changeTab('guides') }}><BookOpen size={15}/> Poradniki <ArrowRight size={13}/></button></div></div><button className="overlay-backdrop" onClick={() => setSearchOpen(false)} aria-label="Zamknij wyszukiwanie"/></div>}

      {fitDetailOpen && <div className="guide-modal-overlay" onClick={() => setFitDetailOpen(false)}><div className="fit-modal" onClick={(e) => e.stopPropagation()}><button className="sheet-close" onClick={() => setFitDetailOpen(false)} aria-label="Zamknij"><X size={17}/></button><img src={selectedFit.image} alt={`Stylizacja ${selectedFit.name} na ${selectedFit.character}`}/><div className="fit-modal-body"><span className="section-label">STYLIZACJA · {selectedFit.character.toUpperCase()}</span><h2>{selectedFit.name}</h2><p>@{selectedFit.author} · {selectedFit.itemCount} elementów · {selectedFit.storeCount} sklepów</p><div className="fit-modal-pieces">{selectedFitItems.map((item) => <button key={item.slug} onClick={() => setSelectedItem(item)}><Check size={13}/><span>{item.name}<small>{categoryName(item.category)} · {item.price ? `$${item.price}` : 'Cena niepodana'}</small></span><ChevronRight size={13}/></button>)}</div><button className="primary-button full-button" onClick={() => { setDraftLook((old) => ({ ...old, character: selectedFit.character as 'Lucia' | 'Jason', referenceId: selectedFit.id, name: selectedFit.name })); setFitDetailOpen(false); setStyleMode('Moje projekty'); setBuilderOpen(true) }}>ZAPROJEKTUJ STYLIZACJĘ <ArrowRight size={14}/></button></div></div></div>}

      {selectedItem && <div className="guide-modal-overlay" onClick={() => setSelectedItem(null)}><div className="item-modal" onClick={(event) => event.stopPropagation()}><button className="sheet-close" onClick={() => setSelectedItem(null)} aria-label="Zamknij"><X size={17}/></button><img src={selectedItem.image} alt={selectedItem.name}/><div className="item-modal-body"><span className="section-label">{categoryName(selectedItem.category)} · {selectedItem.character}</span><h2>{selectedItem.name}</h2><p>{selectedItem.price ? `Cena: $${selectedItem.price}` : 'Cena niepodana'}{selectedItem.color ? ` · ${selectedItem.color}` : ''}</p><div className="item-store-list"><span className="section-label">SKLEPY I ŹRÓDŁA</span>{selectedItem.stores.length ? selectedItem.stores.map((store) => <div key={store.id}><Store size={14}/><span><strong>{store.name}</strong><small>{[store.category, store.area].filter(Boolean).join(' · ') || 'Lokalizacja niepodana'}</small></span>{typeof store.lat === 'number' && typeof store.lng === 'number' && <small>{store.lat.toFixed(2)}, {store.lng.toFixed(2)}</small>}</div>) : <p>{selectedItem.sourceNote || 'Brak potwierdzonego sklepu w zapisanych danych.'}</p>}</div><button className="primary-button full-button" onClick={() => { setCatalogCategory(categoryName(selectedItem.category)); setCatalogCharacter(selectedItem.character as 'Lucia' | 'Jason'); setSelectedItem(null); setStyleMode('Katalog ubrań') }}>KATEGORIA: {categoryName(selectedItem.category)}</button></div></div></div>}

      {builderOpen && <div className="guide-modal-overlay" onClick={() => setBuilderOpen(false)}><form className="builder-modal" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); const look: SavedLook = { ...draftLook, id: String(Date.now()), name: draftLook.name.trim() || `Stylizacja ${savedLooks.length + 1}` }; setSavedLooks((old) => [look, ...old]); setBuilderOpen(false); setStyleMode('Moje projekty') }}><button type="button" className="sheet-close" onClick={() => setBuilderOpen(false)} aria-label="Zamknij"><X size={17}/></button><span className="section-label">PROJEKT STYLIZACJI</span><h2>Zaprojektuj stylizację</h2><div className="builder-character">{(['Lucia', 'Jason'] as const).map((name) => <button type="button" key={name} className={draftLook.character === name ? 'active' : ''} onClick={() => setDraftLook((old) => ({ ...old, character: name as 'Lucia' | 'Jason', referenceId: communityFits.find((fit) => fit.character === name)?.id ?? old.referenceId }))}>{name === 'Lucia' ? 'LUCIA CAMINOS' : 'JASON DUVAL'}</button>)}</div><label className="form-field">Nazwa stylizacji<input value={draftLook.name} onChange={(e) => setDraftLook((old) => ({ ...old, name: e.target.value }))} placeholder="Nazwa"/></label><label className="form-field">Inspiracja<select value={draftLook.referenceId} onChange={(e) => setDraftLook((old) => ({ ...old, referenceId: e.target.value }))}>{communityFits.filter((fit) => fit.character === draftLook.character).map((fit) => <option value={fit.id} key={fit.id}>{fit.name}</option>)}</select></label><div className="builder-fields">{([{ key: 'top', label: 'Góra', category: 'Góry' }, { key: 'bottom', label: 'Dół', category: 'Spodnie i spódnice' }, { key: 'shoes', label: 'Obuwie', category: 'Obuwie' }, { key: 'accessories', label: 'Akcesoria', category: 'Akcesoria' }] as const).map(({ key, label, category }) => <label className="form-field" key={key}>{label}<select value={draftLook[key]} onChange={(e) => setDraftLook((old) => ({ ...old, [key]: e.target.value }))}><option value="">Wybierz element</option>{clothingItems.filter((item) => item.character === draftLook.character && categoryName(item.category) === category).map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>)}</div><div className="builder-preview"><img src={communityFits.find((fit) => fit.id === draftLook.referenceId)?.image ?? selectedFit.image} alt="Podgląd inspiracji"/><span><span className="section-label">POSTAĆ · {draftLook.character.toUpperCase()}</span><strong>{communityFits.find((fit) => fit.id === draftLook.referenceId)?.name ?? selectedFit.name}</strong><small>Stylizacja źródłowa</small></span></div><div className="builder-selected-items"><span className="section-label">WYBRANE ELEMENTY</span><div>{(['top', 'bottom', 'shoes', 'accessories'] as const).map((key) => { const item = clothingItems.find((candidate) => candidate.slug === draftLook[key]); return item ? <button type="button" key={key} onClick={() => setSelectedItem(item)}><img src={item.image} alt=""/><span>{item.name}</span></button> : null })}</div></div><button type="submit" className="primary-button full-button"><Heart size={14}/> ZAPISZ PROJEKT</button></form></div>}

      {selectedGuide && tab !== 'guides' && <div className="guide-modal-overlay" onClick={() => setSelectedGuide(null)}><div className="guide-modal" onClick={(e) => e.stopPropagation()}><button className="sheet-close" onClick={() => setSelectedGuide(null)}><X size={17}/></button><div className="guide-detail-art" style={{ backgroundImage: `linear-gradient(0deg,#101321 0%,transparent 85%),url(${selectedGuide.image})` }}/><span className="section-label">{selectedGuide.category.toUpperCase()}</span><h2>{selectedGuide.title}</h2><p>{selectedGuide.text}</p><button className="primary-button" onClick={() => { setSelectedGuide(null); changeTab('guides') }}>OTWÓRZ PORADNIKI <ArrowRight size={15}/></button></div></div>}
    </div>
  )
}

function ChecklistRow({ item, checked, onToggle }: { item: ChecklistItem; checked: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false)
  return <div className={`check-row ${checked ? 'checked' : ''}`}><button className="check-circle" onClick={onToggle} aria-label={checked ? 'Odznacz' : 'Oznacz jako zrobione'}>{checked && <Check size={13}/>}</button><button className="check-text" onClick={() => setOpen((old) => !old)}><span className="check-title">{item.title}<i className={`item-kind ${item.kind}`}>{item.kind === 'missable' ? 'POMIJALNE' : item.kind === 'optional' ? 'OPCJONALNE' : 'WSKAZÓWKA'}</i></span>{item.deadline && <small className="deadline">{item.deadline}</small>}{open && <span className="check-detail">{item.detail}</span>}</button><button className="expand-row" onClick={() => setOpen((old) => !old)} aria-label="Pokaż szczegóły">{open ? <ChevronDown size={15}/> : <ChevronRight size={15}/>}</button></div>
}

export default App
