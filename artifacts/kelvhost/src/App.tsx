import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useAuth, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { frFR } from '@clerk/localizations';
import { shadcn } from '@clerk/themes';
import {
  CheckoutItemKind,
  DnsRecordInputType,
  getGetCheckoutStatusQueryKey,
  getGetBillingCoordinatesQueryKey,
  getGetTicketQueryKey,
  downloadInvoicePdf,
  getListDnsRecordsQueryKey,
  getListDomainsQueryKey,
  getListHostingProductsQueryKey,
  getListHostingServicesQueryKey,
  getListTicketsQueryKey,
  getSearchDomainsQueryKey,
  TicketInputPriority,
  useCreateCheckout,
  useCreateDnsRecord,
  useCreateTicket,
  useCreateTicketMessage,
  useDeleteDnsRecord,
  useGetBillingCoordinates,
  useGetCheckoutStatus,
  useGetTicket,
  useGetAdminOverview,
  useDeliverAdminService,
  useListDnsRecords,
  useListDomains,
  useListHostingProducts,
  useListHostingServices,
  useListInvoices,
  useListTickets,
  useUpdateAdminDomain,
  useUpdateAdminInvoice,
  useUpdateAdminService,
  useSearchDomains,
  useUpdateDomainWhois,
  useUpdateBillingCoordinates,
  useUpdateAdminTicket,
  setBaseUrl,
} from '@workspace/api-client-react';
import type {
  CustomerDomain,
  DnsRecord,
  DomainSearchResult,
  HostingProduct,
  HostingService,
  Ticket,
  TicketDetail,
  AdminOverview,
  BillingCoordinates,
  Invoice,
} from '@workspace/api-client-react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Copy,
  CreditCard,
  FileDown,
  Globe2,
  Headset,
  Landmark,
  LockKeyhole,
  LogOut,
  MailCheck,
  Menu,
  MessageCircle,
  Gamepad2,
  Settings2,
  Pencil,
  Pickaxe,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  ShoppingBag,
  MonitorCog,
  UserRound,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { SiAmericanexpress, SiMastercard, SiVisa, SiPterodactyl, SiProxmox, SiVmware, SiUbuntu } from 'react-icons/si';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link, Redirect, Route, Router as WouterRouter, Switch, useLocation, useParams } from 'wouter';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import NotFound from '@/pages/not-found';
import { AdminStoreSettings } from '@/components/AdminStoreSettings';

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const discordUrl = 'https://discord.gg/xbeBPHR9zR';
const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || null;
setBaseUrl(apiBaseUrl);
const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(' ');
type CartItem = {
  kind: typeof CheckoutItemKind[keyof typeof CheckoutItemKind];
  productId: string;
  name: string;
  price: number;
  quantity: number;
  years?: number;
  category?: string;
  billing?: string;
  months?: number;
  discount?: number;
  setupFee?: number;
};

function Logo() {
  return <Link href="/" className="group flex items-center gap-3" data-testid="link-logo"><span className="relative flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#ef7658] text-[#202a42] shadow-[4px_4px_0_hsl(224_31%_17%/.16)]"><span className="font-display text-xl font-bold tracking-[-.08em]">K</span><span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#f7f1e5] bg-[#8bc8b4]" /></span><span className="font-display text-[1.35rem] font-bold tracking-[-.06em] text-[#202a42]">kelvhost<span className="text-[#ef7658]">.</span></span></Link>;
}

function PaymentMethods({ compact = false }: { compact?: boolean }) {
  return <div className={cx('kh-payment-methods', compact && 'kh-payment-methods-compact')} aria-label="Moyens de paiement disponibles via Whop">
    <div className="kh-payment-copy"><LockKeyhole className="h-4 w-4" /><span>{compact ? 'Paiement sécurisé par Whop' : 'Moyens de paiement acceptés via Whop'}</span></div>
    <div className="kh-payment-logos" aria-hidden="true">
      <span className="kh-payment-logo visa"><SiVisa /></span>
      <span className="kh-payment-logo mastercard"><SiMastercard /></span>
      <span className="kh-payment-logo amex"><SiAmericanexpress /></span>
      <span className="kh-payment-logo whop"><span>W</span></span>
    </div>
    {!compact && <p className="kh-payment-note">Les options finales, dont les éventuels moyens locaux, sont affichées directement dans le checkout Whop.</p>}
  </div>;
}

function Header({ cartCount, onCart }: { cartCount: number; onCart: () => void }) {
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const { isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const links = [{ href: '/', label: 'Domaines', id: 'find-domain' }, { href: '/hosting', label: 'Hébergement', id: 'hosting' }];
  return <header className="kh-header"><div className="kh-header-inner"><Logo /><nav className="kh-nav"><div className="kh-services"><button className="kh-nav-link kh-nav-button" onClick={() => setServicesOpen(!servicesOpen)} data-testid="button-services-menu">Services <ChevronDown className="ml-1 inline h-3.5 w-3.5" /></button>{servicesOpen && <div className="kh-services-menu"><Link href="/" data-testid="link-menu-domains">Noms de domaine</Link><Link href="/hosting" data-testid="link-menu-hosting">Serveurs VPS & Python</Link><a href={discordUrl} target="_blank" rel="noreferrer" data-testid="link-menu-discord">Support Discord</a></div>}</div>{links.map((link) => <Link key={link.href} href={link.href} className="kh-nav-link" data-testid={`link-${link.id}`}>{link.label}</Link>)}<a href={discordUrl} target="_blank" rel="noreferrer" className="kh-nav-link" data-testid="link-discord">Discord</a><button onClick={onCart} className="kh-cart-link" data-testid="button-open-cart"><ShoppingBag className="h-4 w-4" /> Panier {cartCount > 0 && <span className="kh-cart-count" data-testid="text-cart-count">{cartCount}</span>}</button>{isSignedIn && <Link href="/admin" className="kh-nav-link" data-testid="link-admin">Administration</Link>}{isSignedIn ? <button onClick={() => signOut({ redirectUrl: basePath || '/' })} className="kh-nav-link kh-nav-button" data-testid="button-sign-out">Déconnexion</button> : <Link href="/sign-in" className="kh-account-link" data-testid="link-sign-in">Mon espace</Link>}</nav><div className="kh-mobile-actions"><button onClick={onCart} className="kh-cart-link" data-testid="button-mobile-cart"><ShoppingBag className="h-5 w-5" />{cartCount > 0 && <span className="kh-cart-count">{cartCount}</span>}</button><button onClick={() => setOpen(!open)} className="rounded-xl border-0 bg-transparent p-2 text-[#1d1830]" aria-label="Ouvrir le menu" data-testid="button-mobile-menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button></div></div>{open && <nav className="kh-menu-panel">{links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} data-testid={`link-mobile-${link.id}`}>{link.label}</Link>)}<a href={discordUrl} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} data-testid="link-mobile-discord">Rejoindre Discord</a>{isSignedIn && <Link href="/admin" onClick={() => setOpen(false)} data-testid="link-mobile-admin">Administration</Link>}{isSignedIn ? <button onClick={() => signOut({ redirectUrl: basePath || '/' })} data-testid="button-mobile-sign-out">Déconnexion</button> : <Link href="/sign-in" onClick={() => setOpen(false)} data-testid="link-mobile-sign-in">Mon espace</Link>}</nav>}</header>;
}

function Shell({ children, cartCount, onCart }: { children: ReactNode; cartCount: number; onCart: () => void }) {
  return <div className="grain min-h-[100dvh]"><Header cartCount={cartCount} onCart={onCart} />{children}<footer className="kh-foot"><div className="kh-foot-inner"><div className="kh-foot-brand"><Logo /><p>Des domaines simples, des serveurs qui suivent, et une équipe française joignable quand il le faut.</p><PaymentMethods compact /></div><div><h4>Explorer</h4><Link href="/">Noms de domaine</Link><Link href="/hosting">Hébergement</Link><Link href="/account">Mon espace client</Link></div><div><h4>Assistance</h4><a href={discordUrl} target="_blank" rel="noreferrer" data-testid="footer-discord">Rejoindre Discord</a><Link href="/account">Ouvrir un ticket</Link><Link href="/sign-in">Connexion</Link></div><div><h4>Kelvhost</h4><span className="block mt-2 text-xs text-[#aaa4ba]">France · Paiement Whop</span><span className="block mt-2 text-xs text-[#aaa4ba]">Domaines & infrastructure</span></div></div><div className="kh-foot-bottom"><span>© 2025 Kelvhost</span><span>Une infrastructure à taille humaine.</span></div></footer></div>;
}

function SearchForm({ initial = '', onSearch, compact = false }: { initial?: string; onSearch: (value: string) => void; compact?: boolean }) {
  const [value, setValue] = useState(initial);
  return <form className={cx('kh-search w-full', compact && 'max-w-[680px]')} onSubmit={(event) => { event.preventDefault(); onSearch(value.trim()); }} data-testid="form-domain-search"><div className="kh-search-field"><Search className="h-5 w-5 shrink-0 text-[#817895]" /><input value={value} onChange={(event) => setValue(event.target.value)} placeholder="votreprojet.fr" aria-label="Rechercher un nom de domaine" data-testid="input-domain-search" />{value && <button type="button" onClick={() => setValue('')} className="rounded-full border-0 bg-transparent p-1 text-[#8a8e96]" aria-label="Effacer la recherche" data-testid="button-clear-search"><X className="h-4 w-4" /></button>}</div><button type="submit" className="kh-button kh-button-yellow shrink-0" data-testid="button-search-domain"><span>Rechercher</span><ArrowRight className="h-4 w-4" /></button></form>;
}

function StatusPill({ available, status }: { available?: boolean; status?: string }) {
  const positive = available ?? ['active', 'actif', 'ouvert', 'en cours'].includes((status ?? '').toLowerCase());
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]', positive ? 'bg-[#d9eee7] text-[#287563]' : 'bg-[#f8dfd7] text-[#b44e37')} data-testid={available === undefined ? `status-domain-${status}` : `status-availability-${positive ? 'available' : 'unavailable'}`}><span className={cx('h-1.5 w-1.5 rounded-full', positive ? 'bg-[#3a9c83]' : 'bg-[#d66b4f]')} />{available === undefined ? (status === 'active' ? 'Actif' : status || 'En attente') : positive ? 'Disponible' : 'Déjà pris'}</span>;
}

function Home({ cart, addToCart }: { cart: CartItem[]; addToCart: (item: CartItem) => void }) {
  const [query, setQuery] = useState('');
  const search = useSearchDomains({ q: query }, { query: { enabled: Boolean(query), queryKey: getSearchDomainsQueryKey({ q: query }) } });
  const hostingQuery = useListHostingProducts({ query: { queryKey: getListHostingProductsQueryKey() } });
  const results = search.data ?? [];
  const products = (hostingQuery.data ?? []).filter((product) => product.available).slice(0, 3);
  return <main><section className="kh-hero"><div className="kh-hero-inner"><div className="animate-rise"><div className="kh-eyebrow"><span className="kh-eyebrow-dot" /> L’infrastructure française, sans détour</div><h1>Votre projet mérite <em>son adresse.</em></h1><p className="kh-hero-copy">Réservez votre nom de domaine, déployez votre serveur et gardez le contrôle depuis un seul espace.</p><SearchForm onSearch={setQuery} /><div className="kh-trust-row"><span><ShieldCheck className="h-4 w-4" /> WHOIS privé inclus</span><span><Zap className="h-4 w-4" /> Activation rapide</span><span><LockKeyhole className="h-4 w-4" /> Paiement sécurisé</span></div></div><div className="kh-orbit"><div className="kh-orbit-card"><div className="kh-orbit-top"><span>Votre infrastructure</span><b>Prête à partir</b></div><div className="kh-stack"><div className="kh-stack-item dark"><span className="kh-stack-number">01</span><div><strong>Une adresse claire</strong><small>Domaine et DNS sans détour</small></div></div><div className="kh-stack-item lilac"><span className="kh-stack-number">02</span><div><strong>Un serveur qui suit</strong><small>VPS ou Python, selon le projet</small></div></div><div className="kh-stack-item yellow"><span className="kh-stack-number">03</span><div><strong>Un support humain</strong><small>Une réponse, pas un labyrinthe</small></div></div></div></div></div></div></section>{query ? <section className="kh-results" aria-live="polite"><div className="kh-section-heading"><div><p className="kh-eyebrow">Résultats pour</p><h2>Choisissez votre adresse.</h2></div><SearchForm initial={query} compact onSearch={setQuery} /></div>{search.isLoading && <div className="kh-result-grid">{[1,2,3,4].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-[#eeeafa]" />)}</div>}{search.isError && <ErrorState message="La recherche n’a pas abouti." onRetry={() => search.refetch()} />}{!search.isLoading && !search.isError && results.length === 0 && <EmptyState icon={<Search className="h-6 w-6" />} title="Aucun résultat pour le moment" description="Essayez un autre nom, sans accent ni espace." />}{!search.isLoading && !search.isError && results.length > 0 && <div className="kh-result-grid">{results.map((result, index) => <DomainResultCard key={`${result.domain}-${index}`} result={result} inCart={cart.some((item) => item.name === result.domain)} onAdd={() => addToCart(domainCartItem(result))} />)}</div>}</section> : <><section className="kh-section"><div className="kh-promise"><div className="kh-promise-main"><p className="kh-eyebrow">La promesse Kelvhost</p><h2>Moins d’onglets. Plus de projet.</h2><p>Une adresse, un serveur et une équipe joignable au même endroit.</p><Link href="/hosting" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#f4d878]" data-testid="link-discover-hosting">Découvrir l’hébergement <ArrowRight className="h-4 w-4" /></Link></div><div className="kh-promise-detail"><p className="kh-eyebrow">Pensé pour publier</p><h3>Votre projet grandit avec vous.</h3><p className="mt-4 max-w-[560px] text-sm leading-6 text-[#6d6780]">Les produits réels du catalogue Kelvhost, réunis dans un parcours lisible et un panier unique.</p><div className="kh-feature-list"><div className="kh-feature"><Globe2 className="h-5 w-5 text-[#7150d8]" /><b>Domaines</b><span>Une adresse qui vous appartient.</span></div><div className="kh-feature"><Server className="h-5 w-5 text-[#7150d8]" /><b>VPS & Python</b><span>Les ressources pour lancer la suite.</span></div><div className="kh-feature"><Headset className="h-5 w-5 text-[#7150d8]" /><b>Support français</b><span>Des réponses quand vous en avez besoin.</span></div></div></div></div></section><HostingDiscovery products={products} query={hostingQuery} addToCart={addToCart} /></>}</main>;
}

function HomeRedirect({ cart, addToCart }: { cart: CartItem[]; addToCart: (item: CartItem) => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center px-5"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  }
  return isSignedIn ? <Redirect to="/account" /> : <Home cart={cart} addToCart={addToCart} />;
}

function HostingDiscovery({ products, query, addToCart }: { products: HostingProduct[]; query: ReturnType<typeof useListHostingProducts>; addToCart: (item: CartItem) => void }) {
  return <section className="kh-offers-band"><div className="kh-section"><div className="kh-section-heading"><div><p className="kh-eyebrow">Hébergement réel</p><h2>Un endroit solide pour votre projet.</h2><p>Les offres ci-dessous viennent du catalogue Kelvhost. Pas de prix inventés, pas de ligne fine.</p></div><Link href="/hosting" className="kh-button kh-button-primary" data-testid="link-home-all-hosting">Comparer les offres <ArrowRight className="h-4 w-4" /></Link></div>{query.isLoading && <div className="kh-offer-grid">{[1,2,3].map((item) => <div key={item} className="h-80 animate-pulse rounded-[22px] bg-[#e5e0f1]" />)}</div>}{query.isError && <div className="mt-8"><ErrorState message="Les offres ne sont pas disponibles pour l’instant." onRetry={() => query.refetch()} /></div>}{!query.isLoading && !query.isError && products.length === 0 && <div className="mt-8"><EmptyState icon={<Server className="h-6 w-6" />} title="Le catalogue est en préparation" description="Revenez bientôt pour découvrir les offres disponibles." /></div>}{!query.isLoading && !query.isError && products.length > 0 && <div className="kh-offer-grid">{products.map((product) => <HostingProductCard key={product.id} product={product} inCart={false} onAdd={(months, discount) => addToCart(hostingCartItem(product, months, discount))} compact />)}</div>}</div></section>;
}

function DomainResultCard({ result, inCart, onAdd }: { result: DomainSearchResult; inCart: boolean; onAdd: () => void }) {
  return <article className="kh-result" data-testid={`card-domain-result-${result.domain}`}><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate">{result.domain}</h3><span className="kh-status">{result.available ? 'Disponible' : 'Déjà pris'}</span></div><p>Extension {result.extension} · enregistrement inclus</p></div><div className="flex shrink-0 items-center gap-4"><div className="text-right"><span className="font-display text-xl font-bold">{formatPrice(result.price)} €</span><span className="block text-[11px] text-[#858a91]">TTC / an</span></div><button disabled={!result.available || inCart} onClick={onAdd} className={cx('kh-button', inCart ? 'bg-[#e2f4ed] text-[#3f8a6e]' : result.available ? 'kh-button-primary' : 'cursor-not-allowed bg-[#eeeaf2] text-[#aaa5b0]')} data-testid={`button-add-domain-${result.domain}`}>{inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{inCart ? 'Ajouté' : 'Ajouter'}</button></div></article>;
}

function Hosting({ cart, addToCart }: { cart: CartItem[]; addToCart: (item: CartItem) => void }) {
  const query = useListHostingProducts({ query: { queryKey: getListHostingProductsQueryKey() } });
  const [filter, setFilter] = useState<'Tous' | 'VPS' | 'Python' | 'Pterodactyl' | 'Minecraft' | 'Dedicated'>('Tous');
  const products = query.data ?? [];
  const visibleProducts = products.filter((product) => filter === 'Tous' || product.category === filter);
  const categories = [
    { id: 'Tous' as const, label: 'Toutes les offres', description: 'Comparez toute l’infrastructure Kelvhost.' },
    { id: 'VPS' as const, label: 'VPS KVM', description: 'Des machines virtuelles pour vos projets.' },
    { id: 'Python' as const, label: 'Bot Python', description: 'Un hébergement simple pour vos bots.' },
    { id: 'Pterodactyl' as const, label: 'Pterodactyl', description: 'Un panel de jeux prêt à démarrer.' },
    { id: 'Minecraft' as const, label: 'Minecraft', description: 'Java Edition, prêt pour vos aventures.' },
    { id: 'Dedicated' as const, label: 'Serveurs dédiés', description: 'Une machine physique, votre contrôle total.' },
  ];
  return <main><section className="kh-hosting-hero"><div className="kh-hosting-hero-inner"><div><p className="kh-eyebrow">Catalogue d’hébergement</p><h1>Le bon serveur pour la suite.</h1><p>Des produits disponibles, leurs caractéristiques exactes et un prix TTC clair. Choisissez, ajoutez au panier, puis laissez Whop faire le reste.</p></div><div className="kh-hosting-stat"><Server className="h-5 w-5 text-[#f4d878]" /><strong>VPS, Python, jeux, dédiés & Pterodactyl</strong><span className="text-xs text-[#b9b2c8]">Une offre pour chaque projet.</span></div></div></section><section className="kh-hosting-page"><div className="kh-category-panel" aria-label="Catégories d’hébergement">{categories.map((category) => { const count = category.id === 'Tous' ? products.length : products.filter((product) => product.category === category.id).length; return <button key={category.id} type="button" className={cx('kh-category-card', filter === category.id && 'active', category.id === 'Pterodactyl' && 'ptero', category.id === 'Minecraft' && 'minecraft', category.id === 'Dedicated' && 'dedicated')} onClick={() => setFilter(category.id)}><span className="kh-category-index">{String(count).padStart(2, '0')}</span><span className="kh-category-copy"><strong>{category.label}</strong><small>{category.description}</small></span><ArrowRight className="kh-category-arrow h-4 w-4" /></button>; })}</div>{filter === 'Pterodactyl' && <PterodactylPanelBanner />}{filter === 'Minecraft' && <MinecraftShowcase />}{filter === 'Dedicated' && <DedicatedShowcase />}<div className="kh-catalog-toolbar"><div><p className="kh-eyebrow">Offres disponibles</p><h2>{categories.find((category) => category.id === filter)?.label}</h2></div>{!query.isLoading && !query.isError && <span className="font-mono-brand text-xs text-[#838892]" data-testid="text-hosting-count">{visibleProducts.length} offre{visibleProducts.length > 1 ? 's' : ''}</span>}</div>{query.isLoading && <div className="kh-offer-grid">{[1,2,3,4].map((item) => <div key={item} className="h-80 animate-pulse rounded-[22px] bg-[#eeeafa]" />)}</div>}{query.isError && <div className="mt-8"><ErrorState message="Impossible de charger le catalogue." onRetry={() => query.refetch()} /></div>}{!query.isLoading && !query.isError && visibleProducts.length === 0 && <div className="mt-8"><EmptyState icon={<Server className="h-7 w-7" />} title="Aucune offre dans ce filtre" description="Essayez une autre catégorie ou revenez au catalogue complet." /></div>}{!query.isLoading && !query.isError && visibleProducts.length > 0 && <div className={cx('kh-offer-grid', filter === 'Pterodactyl' && 'kh-ptero-grid', filter === 'Minecraft' && 'kh-minecraft-grid', filter === 'Dedicated' && 'kh-dedicated-grid')}>{visibleProducts.map((product, index) => <HostingProductCard key={product.id} product={product} inCart={cart.some((item) => item.productId === product.id)} onAdd={(months, discount) => addToCart(hostingCartItem(product, months, discount))} index={index} />)}</div>}<div className="mt-16 grid gap-5 border-t border-[#e9e2f2] pt-8 sm:grid-cols-3"><div><ShieldCheck className="h-5 w-5 text-[#7150d8]" /><p className="mt-3 font-display text-lg font-bold">Prix affichés TTC</p><p className="mt-1 text-sm leading-6 text-[#777d87]">Ce que vous voyez est ce que vous payez.</p></div><div><Zap className="h-5 w-5 text-[#7150d8]" /><p className="mt-3 font-display text-lg font-bold">Mise en ligne rapide</p><p className="mt-1 text-sm leading-6 text-[#777d87]">Votre service rejoint votre espace après le paiement.</p></div><div><Headset className="h-5 w-5 text-[#7150d8]" /><p className="mt-3 font-display text-lg font-bold">Besoin d’aide ?</p><p className="mt-1 text-sm leading-6 text-[#777d87]">L’équipe Kelvhost vous répond depuis votre espace client.</p></div></div></section></main>;
}

function PterodactylPanelBanner() {
  return <section className="kh-ptero-banner" aria-label="Expérience Pterodactyl Kelvhost"><div className="kh-ptero-banner-copy"><div className="kh-ptero-brand"><span className="kh-ptero-brand-mark"><Server className="h-4 w-4" /></span><span>Pterodactyl by Kelvhost</span><span className="kh-ptero-live"><span /> En ligne</span></div><h2>Un panel clair pour garder vos serveurs sous contrôle.</h2><p>Déployez votre serveur de jeu avec une interface familière : ressources lisibles, réseau stable et accès rapide depuis votre espace client.</p></div><div className="kh-ptero-metrics"><div><span>CPU</span><strong>12 vCore</strong><small>Ressources dédiées</small></div><div><span>RAM</span><strong>32 Go</strong><small>Évolutive selon l’offre</small></div><div><span>Réseau</span><strong>1 Gbit/s</strong><small>Protection incluse</small></div></div></section>;
}

function MinecraftShowcase() {
  return <section className="kh-minecraft-showcase" aria-label="Minecraft Java Edition"><div className="kh-minecraft-art" aria-hidden="true"><div className="kh-minecraft-sun" /><div className="kh-minecraft-mountain mountain-one" /><div className="kh-minecraft-mountain mountain-two" /><div className="kh-minecraft-tree tree-one" /><div className="kh-minecraft-tree tree-two" /><div className="kh-minecraft-cube"><span /><span /><span /><span /></div></div><div className="kh-minecraft-copy"><div className="kh-minecraft-kicker"><Gamepad2 className="h-4 w-4" /> Minecraft: Java Edition</div><h2>Construisez votre monde, sans limite.</h2><p>Minecraft: Java Edition est un jeu de construction et d'aventure où vous pouvez créer et explorer des mondes générés aléatoirement. Jouez en solo ou avec des amis dans un monde infini rempli de possibilités.</p><div className="kh-minecraft-platform"><span><Pickaxe className="h-4 w-4" /> CPU Intel Xeon E5-2680 v4</span><span><Server className="h-4 w-4" /> RAM DDR4 2400 Mhz</span><span><Zap className="h-4 w-4" /> SSD · France · DDoS Game</span></div></div></section>;
}

function DedicatedShowcase() {
  return <section className="kh-dedicated-showcase" aria-label="Serveurs dédiés"><div className="kh-dedicated-server-art" aria-hidden="true"><div className="kh-server-rack"><span /><span /><span /><span /><span /></div><div className="kh-server-glow" /></div><div className="kh-dedicated-copy"><div className="kh-dedicated-kicker"><Server className="h-4 w-4" /> Infrastructure physique · France</div><h2>Votre machine. Votre contrôle. Vos règles.</h2><p>Les serveurs dédiés sont des machines physiques qui vous offrent un contrôle total sur votre environnement. Installez le système d’exploitation de votre choix et configurez le serveur selon vos besoins.</p><div className="kh-dedicated-platform"><span><ShieldCheck className="h-4 w-4" /> DDoS Game</span><span><Zap className="h-4 w-4" /> 1 Gbps</span><span><MonitorCog className="h-4 w-4" /> SSD</span><span><Globe2 className="h-4 w-4" /> Datacenter France</span></div></div></section>;
}

function HostingProductCard({ product, inCart, onAdd, compact = false, index = 0 }: { product: HostingProduct; inCart: boolean; onAdd: (months?: number, discount?: number) => void; compact?: boolean; index?: number }) {
  const isPterodactyl = product.category === 'Pterodactyl';
  const isMinecraft = product.category === 'Minecraft';
  const isDedicated = product.category === 'Dedicated';
  const [selectedMonths, setSelectedMonths] = useState(product.billingOptions?.[0]?.months ?? 1);
  const selectedOption = product.billingOptions?.find((option) => option.months === selectedMonths);
  const discount = selectedOption?.discount ?? 0;
  const periodTotal = Number((product.price * selectedMonths * (1 - discount)).toFixed(2));
  const periodLabel = selectedOption?.label ?? product.billing;
  return <article className={cx('kh-product', !compact && 'min-h-[345px]', isPterodactyl && 'kh-product-ptero', isMinecraft && 'kh-product-minecraft', isDedicated && 'kh-product-dedicated')} style={{ '--kh-card-delay': `${index * 80}ms` } as CSSProperties} data-testid={`card-hosting-product-${product.id}`}>{isMinecraft && <MinecraftProductMark />}{isDedicated && <DedicatedProductMark />}<div className="kh-product-head"><span className="kh-product-tag">{isDedicated ? 'Serveur dédié' : product.category}</span><StatusPill available={product.available} /></div><h3>{product.name}</h3>{(isMinecraft || isDedicated) && product.description && <p className="kh-product-description">{product.description}</p>}<div className="kh-price">{formatPrice(periodTotal / selectedMonths)} € <small>TTC / mois</small></div>{isDedicated && product.setupFee ? <div className="kh-setup-fee">+ {formatPrice(product.setupFee)} € <span>frais de configuration, une seule fois</span></div> : null}{(isMinecraft || isDedicated) && <div className="kh-billing-selector"><span>Choisissez votre période de facturation</span><div>{(product.billingOptions ?? []).map((option) => <button key={option.months} type="button" className={cx(option.months === selectedMonths && 'active')} onClick={() => setSelectedMonths(option.months)} data-testid={`button-billing-${product.id}-${option.months}`}><strong>{option.label}</strong>{option.discount > 0 && <small>-{Math.round(option.discount * 100)}%</small>}</button>)}</div><p>Total abonnement : <strong>{formatPrice(periodTotal)} €</strong>{isDedicated && product.setupFee ? <><br /><span>+ configuration : <strong>{formatPrice(product.setupFee)} €</strong></span></> : null}</p></div>}{isDedicated && product.distributions && <DedicatedDistributionBadges distributions={product.distributions} />}{!compact && <ul className="kh-specs">{product.specs.map((spec, specIndex) => <li key={`${product.id}-spec-${specIndex}`} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7150d8]" />{spec}</li>)}</ul>}{compact && <p className="kh-specs">{product.specs.join(' · ')}</p>}<button disabled={!product.available || inCart} onClick={() => onAdd(selectedMonths, discount)} className={cx('kh-button w-full', inCart ? 'bg-[#e2f4ed] text-[#3f8a6e]' : product.available ? 'kh-button-primary' : 'cursor-not-allowed bg-[#eeeaf2] text-[#aaa5b0]')} data-testid={`button-add-hosting-${product.id}`}>{inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{inCart ? 'Ajouté au panier' : product.available ? (isPterodactyl ? 'Commander' : 'Ajouter au panier') : 'Indisponible'}</button></article>;
}

function MinecraftProductMark() {
  return <div className="kh-minecraft-product-mark" aria-hidden="true"><div className="kh-minecraft-pixel-face"><span /><span /><span /><span /></div><span className="kh-minecraft-product-wordmark">JAVA</span></div>;
}

function DedicatedProductMark() {
  return <div className="kh-dedicated-product-mark" aria-hidden="true"><span className="kh-dedicated-rack-icon"><span /><span /><span /></span><span className="kh-dedicated-product-wordmark">DEDICATED</span></div>;
}

function DedicatedDistributionBadges({ distributions }: { distributions: string[] }) {
  const icons: Record<string, ReactNode> = {
    Pterodactyl: <SiPterodactyl />,
    Proxmox: <SiProxmox />,
    Virtualizor: <span className="kh-text-logo">V</span>,
    VmWare: <SiVmware />,
    "Windows Server": <span className="kh-text-logo">⊞</span>,
  };
  return <div className="kh-distributions"><span className="kh-distributions-label">Distributions installables</span><div>{distributions.map((distribution) => <span key={distribution} className="kh-distribution-badge">{icons[distribution] ?? <SiUbuntu />}{distribution}</span>)}</div></div>;
}
function Account() {
  const domainsQuery = useListDomains();
  const servicesQuery = useListHostingServices({ query: { queryKey: getListHostingServicesQueryKey() } });
  const ticketsQuery = useListTickets({ query: { queryKey: getListTicketsQueryKey() } });
  const invoicesQuery = useListInvoices();
  const domains = domainsQuery.data ?? [];
  const services = servicesQuery.data ?? [];
  const tickets = ticketsQuery.data ?? [];
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const selected = domains.find((domain) => domain.id === selectedId) ?? domains[0];
  useEffect(() => { if (selected && selectedId === null) setSelectedId(selected.id); }, [selected, selectedId]);
   return <AccountFrame active="dashboard" eyebrow="Espace client" title="Vos projets, au même endroit." description="Un aperçu rapide de vos domaines, services, factures et demandes en cours.">
     <section className="kh-dashboard-grid">
       <div className="kh-account-panel kh-dashboard-welcome"><div><p className="kh-eyebrow">Tout est sous contrôle</p><h2>Votre infrastructure avance.</h2><p>Retrouvez les raccourcis essentiels et l’état de vos services sans parcourir une longue page.</p></div><div className="kh-dashboard-orbit"><span className="kh-orbit-dot dot-one" /><span className="kh-orbit-dot dot-two" /><span className="kh-orbit-core"><ShieldCheck className="h-7 w-7" /></span></div></div>
       <div className="kh-dashboard-stat-grid">
         <Link href="/account/domains" className="kh-dashboard-stat" data-testid="link-dashboard-domains"><span className="kh-stat-icon lilac"><Globe2 className="h-5 w-5" /></span><span className="kh-stat-label">Domaines</span><strong>{domainsQuery.isLoading ? '…' : domains.length}</strong><small>Gérer les DNS <ArrowRight className="h-3 w-3" /></small></Link>
         <Link href="/account/services" className="kh-dashboard-stat" data-testid="link-dashboard-services"><span className="kh-stat-icon mint"><Server className="h-5 w-5" /></span><span className="kh-stat-label">Services actifs</span><strong>{servicesQuery.isLoading ? '…' : services.length}</strong><small>Voir l’infrastructure <ArrowRight className="h-3 w-3" /></small></Link>
         <Link href="/account/support" className="kh-dashboard-stat" data-testid="link-dashboard-tickets"><span className="kh-stat-icon coral"><MessageCircle className="h-5 w-5" /></span><span className="kh-stat-label">Support</span><strong>{ticketsQuery.isLoading ? '…' : tickets.length}</strong><small>Suivre les demandes <ArrowRight className="h-3 w-3" /></small></Link>
         <Link href="/account/billing" className="kh-dashboard-stat" data-testid="link-dashboard-invoices"><span className="kh-stat-icon yellow"><FileDown className="h-5 w-5" /></span><span className="kh-stat-label">Factures</span><strong>{invoicesQuery.isLoading ? '…' : (invoicesQuery.data ?? []).length}</strong><small>Télécharger un PDF <ArrowRight className="h-3 w-3" /></small></Link>
       </div>
     </section>
     <section className="kh-account-section"><SectionHeader eyebrow="Vos domaines" title="Une adresse, tous les réglages." count={domains.length} countLabel="domaine" /><DomainOverview query={domainsQuery} domains={domains} selected={selected} selectedId={selectedId} onSelect={setSelectedId} /></section>
     <section className="kh-account-section"><SectionHeader eyebrow="Services actifs" title="L’infrastructure qui tourne déjà." count={services.length} countLabel="service" /><ServiceList query={servicesQuery} services={services} /></section>
     <section className="kh-account-section kh-dashboard-activity"><div><SectionHeader eyebrow="Derniers échanges" title="Le support, sans détour." count={tickets.length} countLabel="ticket" /><p className="kh-section-note">Une question en cours ? Reprenez la conversation là où vous l’avez laissée.</p></div><Link href="/account/support" className="kh-button kh-button-primary" data-testid="link-dashboard-support">Ouvrir le support <ArrowRight className="h-4 w-4" /></Link></section>
   </AccountFrame>;
}

type AccountSection = 'dashboard' | 'services' | 'domains' | 'support' | 'billing' | 'profile';

const accountNavigation: Array<{ href: string; label: string; section: AccountSection; icon: ReactNode }> = [
  { href: '/account', label: 'Vue d’ensemble', section: 'dashboard', icon: <Landmark className="h-4 w-4" /> },
  { href: '/account/services', label: 'Services', section: 'services', icon: <Server className="h-4 w-4" /> },
  { href: '/account/domains', label: 'Domaines & DNS', section: 'domains', icon: <Globe2 className="h-4 w-4" /> },
  { href: '/account/support', label: 'Support', section: 'support', icon: <Headset className="h-4 w-4" /> },
  { href: '/account/billing', label: 'Factures', section: 'billing', icon: <FileDown className="h-4 w-4" /> },
  { href: '/account/profile', label: 'Profil & facturation', section: 'profile', icon: <UserRound className="h-4 w-4" /> },
];

function AccountFrame({ active, eyebrow, title, description, children }: { active: AccountSection; eyebrow: string; title: string; description: string; children: ReactNode }) {
  return <main className="kh-account-shell"><div className="kh-account-layout"><aside className="kh-account-sidebar"><div className="kh-account-sidebar-intro"><span className="kh-sidebar-mark">K</span><div><p className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#aaa4ba]">Espace client</p><strong>Votre cockpit Kelvhost</strong></div></div><nav className="kh-account-nav" aria-label="Navigation de l’espace client">{accountNavigation.map((item) => <Link key={item.href} href={item.href} className={cx('kh-account-nav-link', active === item.section && 'active')} data-testid={`link-account-${item.section}`}><span>{item.icon}</span>{item.label}{active === item.section && <span className="kh-nav-active-dot" />}</Link>)}</nav><div className="kh-sidebar-foot"><LockKeyhole className="h-4 w-4 text-[#8bc8b4]" /><span>Session protégée par Clerk</span></div></aside><div className="kh-account-content"><div className="kh-account-mobile-nav">{accountNavigation.map((item) => <Link key={item.href} href={item.href} className={cx('kh-mobile-account-link', active === item.section && 'active')} data-testid={`link-mobile-account-${item.section}`}>{item.icon}<span>{item.label}</span></Link>)}</div><header className="kh-account-heading"><div><p className="kh-eyebrow"><span className="kh-eyebrow-dot" />{eyebrow}</p><h1>{title}</h1><p>{description}</p></div><div className="kh-account-heading-stamp"><span className="kh-live-dot" /> Espace sécurisé <span>·</span> France</div></header>{children}</div></div></main>;
}

function DomainOverview({ query, domains, selected, selectedId, onSelect }: { query: ReturnType<typeof useListDomains>; domains: CustomerDomain[]; selected?: CustomerDomain; selectedId: number | null; onSelect: (id: number) => void }) {
  if (query.isLoading) return <div className="grid gap-4 lg:grid-cols-[.8fr_1.5fr]"><div className="h-80 animate-pulse rounded-[22px] bg-[#eeeafa]" /><div className="h-80 animate-pulse rounded-[22px] bg-[#eeeafa]" /></div>;
  if (query.isError) return <ErrorState message="Votre espace domaines est momentanément indisponible." onRetry={() => query.refetch()} />;
  if (!domains.length) return <EmptyState icon={<Globe2 className="h-7 w-7" />} title="Votre carnet est encore vide" description="Recherchez votre premier domaine et donnez une adresse à votre projet." action={<Link href="/" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5]" data-testid="link-empty-search">Trouver mon domaine <ArrowRight className="h-4 w-4" /></Link>} />;
  return <div className="grid items-start gap-5 lg:grid-cols-[.8fr_1.5fr]"><div className="space-y-3">{domains.map((domain) => <button key={domain.id} onClick={() => onSelect(domain.id)} className={cx('w-full rounded-[20px] border p-5 text-left transition-all', selectedId === domain.id ? 'border-[#202a42] bg-[#202a42] text-[#f7f1e5] shadow-[6px_7px_0_hsl(15_82%_59%/.65)]' : 'border-[#ded6c8] bg-[#fcf8f0] hover:-translate-y-0.5 hover:border-[#bdb3a3]')} data-testid={`button-select-domain-${domain.id}`}><div className="flex items-center justify-between gap-3"><span className="truncate font-display text-lg font-bold">{domain.domain}</span><ChevronRight className={cx('h-4 w-4 shrink-0', selectedId === domain.id ? 'text-[#ef7658]' : 'text-[#959aa1]')} /></div><div className={cx('mt-4 flex items-center justify-between text-xs', selectedId === domain.id ? 'text-[#b9bdc6]' : 'text-[#848a93]')}><StatusPill status={domain.status} /><span>Expire le {formatDate(domain.expiresAt)}</span></div></button>)}</div>{selected && <DomainDetails domain={selected} />}</div>;
}

function DomainsPage() {
  const query = useListDomains();
  const domains = query.data ?? [];
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = domains.find((domain) => domain.id === selectedId) ?? domains[0];
  useEffect(() => { if (selected && selectedId === null) setSelectedId(selected.id); }, [selected, selectedId]);
  return <AccountFrame active="domains" eyebrow="Domaines & DNS" title="Vos adresses, avec leurs réglages." description="Pilotez vos domaines, leur confidentialité et chaque enregistrement DNS depuis un seul endroit."><DomainOverview query={query} domains={domains} selected={selected} selectedId={selectedId} onSelect={setSelectedId} /></AccountFrame>;
}

function ServicesPage() {
  const query = useListHostingServices({ query: { queryKey: getListHostingServicesQueryKey() } });
  const services = query.data ?? [];
  return <AccountFrame active="services" eyebrow="Infrastructure" title="Les services qui font tourner vos projets." description="Retrouvez vos offres actives, leurs caractéristiques et leur état de fonctionnement."><ServiceList query={query} services={services} /><div className="kh-page-cta"><div><p className="kh-eyebrow">Besoin de plus de ressources ?</p><h2>Le prochain serveur est déjà au catalogue.</h2><p>Comparez les offres réelles Kelvhost et ajoutez celle qui correspond à votre prochaine étape.</p></div><Link href="/hosting" className="kh-button kh-button-yellow" data-testid="link-services-catalog">Voir les offres <ArrowRight className="h-4 w-4" /></Link></div></AccountFrame>;
}

function SupportPage() {
  const ticketsQuery = useListTickets({ query: { queryKey: getListTicketsQueryKey() } });
  const servicesQuery = useListHostingServices({ query: { queryKey: getListHostingServicesQueryKey() } });
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  return <AccountFrame active="support" eyebrow="Support Kelvhost" title="Une question ? On la suit jusqu’au bout." description="Ouvrez une demande, retrouvez vos échanges et gardez une ligne directe avec l’équipe française."><TicketCenter tickets={ticketsQuery.data ?? []} query={ticketsQuery} services={servicesQuery.data ?? []} selectedTicketId={selectedTicketId} onSelect={setSelectedTicketId} /></AccountFrame>;
}

function BillingPage() {
  const query = useListInvoices();
  return <AccountFrame active="billing" eyebrow="Facturation" title="Vos factures, prêtes à télécharger." description="Un historique clair de vos paiements et des documents accessibles quand vous en avez besoin."><InvoiceSection query={query} /><div className="kh-billing-note"><CreditCard className="h-5 w-5 text-[#76552c]" /><p><strong>Vos paiements sont sécurisés par Whop.</strong> Kelvhost ne conserve aucune coordonnée bancaire. Les factures restent disponibles ici après confirmation de votre commande.</p></div><PaymentMethods /></AccountFrame>;
}

function ProfilePage() {
  return <AccountFrame active="profile" eyebrow="Profil & facturation" title="Votre compte, vos préférences." description="Mettez à jour votre identité, vos coordonnées de facturation et les accès de votre session sécurisée."><ProfileArea /></AccountFrame>;
}

const emptyBillingCoordinates: BillingCoordinates = { company: '', address: '', postalCode: '', city: '', country: 'France', vatNumber: '' };

function ProfileArea() {
  const { user } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const client = useQueryClient();
  const billingQuery = useGetBillingCoordinates();
  const updateBilling = useUpdateBillingCoordinates();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [billing, setBilling] = useState<BillingCoordinates>(emptyBillingCoordinates);
  const [billingSaved, setBillingSaved] = useState(false);

  useEffect(() => { setFirstName(user?.firstName ?? ''); setLastName(user?.lastName ?? ''); }, [user?.firstName, user?.lastName]);
  useEffect(() => {
    if (billingQuery.data) setBilling(billingQuery.data);
  }, [billingQuery.data]);
  const email = user?.primaryEmailAddress?.emailAddress ?? 'Adresse e-mail non renseignée';
  const name = [firstName, lastName].filter(Boolean).join(' ') || 'Votre profil Kelvhost';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.trim().toUpperCase() || email.charAt(0).toUpperCase();
  const saveIdentity = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setSaved(false);
    try { await user?.update({ firstName: firstName.trim() || undefined, lastName: lastName.trim() || undefined }); setEditing(false); setSaved(true); window.setTimeout(() => setSaved(false), 2400); } finally { setSaving(false); }
  };
  const copyEmail = async () => { await navigator.clipboard?.writeText(email); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };
  const saveBilling = (event: FormEvent) => {
    event.preventDefault();
    updateBilling.mutate({ data: billing }, {
      onSuccess: (savedBilling) => {
        setBilling(savedBilling);
        void client.invalidateQueries({ queryKey: getGetBillingCoordinatesQueryKey() });
        setBillingSaved(true);
        window.setTimeout(() => setBillingSaved(false), 2400);
      },
    });
  };
  return <section className="mb-16" aria-labelledby="profile-area-title">
    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">Votre identité</p><h2 id="profile-area-title" className="mt-2 font-display text-3xl font-bold tracking-[-.055em]">Profil, facturation, sécurité.</h2></div><span className="flex items-center gap-2 text-xs font-semibold text-[#287563]"><span className="h-2 w-2 rounded-full bg-[#3a9c83]" /> Session sécurisée</span></div>
    <div className="grid gap-5 lg:grid-cols-[.92fr_1.08fr]">
      <div className="overflow-hidden rounded-[24px] bg-[#202a42] text-[#f7f1e5] shadow-[8px_8px_0_hsl(15_82%_59%/.72)]"><div className="flex items-start justify-between border-b border-[#414961] p-6 sm:p-7"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.18em] text-[#8bc8b4]">Compte Kelvhost</p><div className="mt-7 flex items-center gap-4"><button type="button" onClick={() => openUserProfile()} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[20px] bg-[#ef7658] font-display text-2xl font-bold text-[#202a42]" aria-label="Modifier la photo de profil" data-testid="button-edit-profile-photo">{user?.imageUrl ? <img src={user.imageUrl} alt="" className="h-full w-full object-cover" /> : initials}<span className="absolute bottom-1 right-1 rounded-full bg-[#f7f1e5] p-1 text-[#202a42]"><Pencil className="h-3 w-3" /></span></button><div className="min-w-0"><h3 className="truncate font-display text-2xl font-bold tracking-[-.05em]">{name}</h3><p className="mt-1 truncate text-sm text-[#b9bdc6]">{email}</p></div></div></div><UserRound className="h-5 w-5 text-[#f3c780]" /></div>{editing ? <form onSubmit={saveIdentity} className="space-y-3 p-6 sm:p-7" data-testid="form-profile-identity"><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-[#b9bdc6]">Prénom<input value={firstName} onChange={(event) => setFirstName(event.target.value)} className="mt-2 w-full rounded-xl border border-[#596279] bg-[#2d3854] px-3 py-2.5 text-sm text-[#f7f1e5] outline-none focus:border-[#ef7658]" data-testid="input-profile-first-name" /></label><label className="text-xs font-semibold text-[#b9bdc6]">Nom<input value={lastName} onChange={(event) => setLastName(event.target.value)} className="mt-2 w-full rounded-xl border border-[#596279] bg-[#2d3854] px-3 py-2.5 text-sm text-[#f7f1e5] outline-none focus:border-[#ef7658]" data-testid="input-profile-last-name" /></label></div><div className="flex gap-2 pt-2"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#ef7658] px-3.5 py-2.5 text-sm font-bold text-[#202a42] disabled:opacity-60" data-testid="button-save-profile-identity">{saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer</button><button type="button" onClick={() => setEditing(false)} className="rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#b9bdc6] hover:bg-[#2d3854]" data-testid="button-cancel-profile-identity">Annuler</button></div></form> : <div className="space-y-4 p-6 sm:p-7"><div className="flex items-center justify-between gap-4 rounded-2xl bg-[#2d3854] p-4"><div className="min-w-0"><p className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#8bc8b4]">E-mail de connexion</p><p className="mt-2 truncate text-sm font-semibold">{email}</p></div><button type="button" onClick={() => void copyEmail()} className="shrink-0 rounded-lg p-2 text-[#b9bdc6] hover:bg-[#414961] hover:text-[#f7f1e5]" aria-label="Copier l’adresse e-mail" data-testid="button-copy-profile-email">{copied ? <Check className="h-4 w-4 text-[#8bc8b4]" /> : <Copy className="h-4 w-4" />}</button></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#414961] pt-4"><p className="text-xs leading-5 text-[#b9bdc6]">{saved ? 'Votre identité a été mise à jour.' : 'Nom et prénom visibles sur votre espace client.'}</p><button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#f7f1e5] px-3.5 py-2.5 text-sm font-bold text-[#202a42] hover:bg-[#f3c780]" data-testid="button-edit-profile-identity"><Pencil className="h-4 w-4" /> Modifier</button></div></div>}</div>
      <div className="rounded-[24px] border border-[#ded6c8] bg-[#fcf8f0] p-6 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.18em] text-[#2d816e]">Accès et sécurité</p><h3 className="mt-2 font-display text-2xl font-bold tracking-[-.05em]">Gardez le contrôle.</h3><p className="mt-2 max-w-[430px] text-sm leading-6 text-[#707681]">Les réglages sensibles de votre compte sont gérés par Clerk, sans mot de passe conservé par Kelvhost.</p></div><div className="rounded-2xl bg-[#d9eee7] p-3 text-[#287563]"><ShieldCheck className="h-6 w-6" /></div></div><div className="mt-6 grid gap-3 sm:grid-cols-2"><button type="button" onClick={() => openUserProfile()} className="flex items-center justify-between gap-3 rounded-2xl border border-[#ded6c8] bg-[#f0e8da] p-4 text-left transition-colors hover:border-[#bdb3a3] hover:bg-[#f7f1e5]" data-testid="button-open-account-settings"><span><span className="block text-sm font-bold">Réglages du compte</span><span className="mt-1 block text-xs text-[#777d87]">E-mail et accès</span></span><Pencil className="h-4 w-4 text-[#ef7658]" /></button><button type="button" onClick={() => signOut({ redirectUrl: basePath || '/' })} className="flex items-center justify-between gap-3 rounded-2xl border border-[#edc4b8] bg-[#f8dfd7]/60 p-4 text-left hover:bg-[#f8dfd7]" data-testid="button-profile-sign-out"><span><span className="block text-sm font-bold text-[#a14b39]">Se déconnecter</span><span className="mt-1 block text-xs text-[#a56b5c]">Fermer cette session</span></span><LogOut className="h-4 w-4 text-[#b44e37]" /></button></div><div className="mt-5 flex items-start gap-3 border-t border-[#ded6c8] pt-5 text-xs leading-5 text-[#777d87]"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#2d816e]" /><p>Votre session est chiffrée. Kelvhost ne vous demandera jamais votre mot de passe par e-mail.</p></div></div>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[1.08fr_.92fr]"><form onSubmit={saveBilling} className="rounded-[24px] border border-[#ded6c8] bg-[#fcf8f0] p-6 sm:p-7" data-testid="form-billing-coordinates"><div className="flex items-start justify-between gap-4"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.18em] text-[#8b8f96]">Coordonnées de facturation</p><h3 className="mt-2 font-display text-2xl font-bold tracking-[-.05em]">Une facture à votre nom.</h3></div><Landmark className="h-5 w-5 text-[#ef7658]" /></div><div className="mt-6 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-[#626873] sm:col-span-2">Entreprise ou nom complet<input value={billing.company} onChange={(event) => setBilling({ ...billing, company: event.target.value })} placeholder="Ex. Atelier Lune" className="mt-2 w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3.5 py-3 text-sm outline-none focus:border-[#ef7658]" data-testid="input-billing-company" /></label><label className="text-xs font-semibold text-[#626873] sm:col-span-2">Adresse<input value={billing.address} onChange={(event) => setBilling({ ...billing, address: event.target.value })} placeholder="12 rue des Fleurs" className="mt-2 w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3.5 py-3 text-sm outline-none focus:border-[#ef7658]" data-testid="input-billing-address" /></label><label className="text-xs font-semibold text-[#626873]">Code postal<input value={billing.postalCode} onChange={(event) => setBilling({ ...billing, postalCode: event.target.value })} placeholder="69001" className="mt-2 w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3.5 py-3 text-sm outline-none focus:border-[#ef7658]" data-testid="input-billing-postal-code" /></label><label className="text-xs font-semibold text-[#626873]">Ville<input value={billing.city} onChange={(event) => setBilling({ ...billing, city: event.target.value })} placeholder="Lyon" className="mt-2 w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3.5 py-3 text-sm outline-none focus:border-[#ef7658]" data-testid="input-billing-city" /></label><label className="text-xs font-semibold text-[#626873]">Pays<select value={billing.country} onChange={(event) => setBilling({ ...billing, country: event.target.value })} className="mt-2 w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3.5 py-3 text-sm font-semibold outline-none focus:border-[#ef7658]" data-testid="select-billing-country"><option>France</option><option>Belgique</option><option>Suisse</option><option>Luxembourg</option><option>Autre</option></select></label><label className="text-xs font-semibold text-[#626873]">N° de TVA <span className="font-normal text-[#969aa1]">(facultatif)</span><input value={billing.vatNumber} onChange={(event) => setBilling({ ...billing, vatNumber: event.target.value })} placeholder="FR 12 345678901" className="mt-2 w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3.5 py-3 text-sm outline-none focus:border-[#ef7658]" data-testid="input-billing-vat" /></label></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ded6c8] pt-5"><p className="text-xs text-[#858a91]">{billingSaved ? 'Coordonnées enregistrées sur cet appareil.' : 'Ces préférences restent modifiables à tout moment.'}</p><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42]" data-testid="button-save-billing"><Save className="h-4 w-4" /> Enregistrer</button></div></form><div className="rounded-[24px] bg-[#f3c780] p-6 text-[#202a42] sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.18em] text-[#76552c]">Paiement sécurisé</p><h3 className="mt-2 max-w-[330px] font-display text-3xl font-bold leading-[.96] tracking-[-.06em]">Vos coordonnées bancaires ne transitent pas ici.</h3></div><CreditCard className="h-6 w-6 text-[#76552c]" /></div><p className="mt-6 max-w-[390px] text-sm leading-6 text-[#76552c]">Au moment du paiement, vous êtes redirigé vers Whop, notre prestataire sécurisé. Kelvhost reçoit uniquement la confirmation de votre commande.</p><div className="mt-8 space-y-3 border-t border-[#d9aa63] pt-5 text-sm font-semibold"><div className="flex items-center gap-2"><Check className="h-4 w-4" /> Paiement chiffré par Whop</div><div className="flex items-center gap-2"><Check className="h-4 w-4" /> Aucune carte enregistrée chez Kelvhost</div><div className="flex items-center gap-2"><Check className="h-4 w-4" /> Facture disponible dans cet espace</div></div></div></div>
  </section>;
}

function InvoiceSection({ query }: { query: ReturnType<typeof useListInvoices> }) {
  const [downloading, setDownloading] = useState<number | null>(null);
  const download = async (invoiceId: number, invoiceNumber: string) => {
    setDownloading(invoiceId);
    try {
      const blob = await downloadInvoicePdf(invoiceId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${invoiceNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(null);
    }
  };
  const invoices = (query.data ?? []) as Invoice[];
  return <section className="mt-16"><SectionHeader eyebrow="Facturation" title="Vos factures, prêtes à télécharger." count={invoices.length} countLabel="facture" />{query.isLoading && <div className="h-28 animate-pulse rounded-[22px] bg-[#ece4d8]" />}{query.isError && <ErrorState message="Les factures ne sont pas disponibles pour l’instant." onRetry={() => query.refetch()} />}{!query.isLoading && !query.isError && invoices.length === 0 && <EmptyState icon={<FileDown className="h-6 w-6" />} title="Aucune facture pour le moment" description="Une facture sera créée après confirmation serveur de votre paiement Whop." />}{!query.isLoading && !query.isError && invoices.length > 0 && <div className="grid gap-3 md:grid-cols-2">{invoices.map((invoice) => <article key={invoice.id} className="flex items-center justify-between gap-4 rounded-[20px] border border-[#ded6c8] bg-[#fcf8f0] p-5"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#2d816e]">{invoice.status}</p><h3 className="mt-2 font-display text-lg font-bold">{invoice.invoiceNumber}</h3><p className="mt-1 text-xs text-[#777d87]">{formatDate(invoice.issuedAt)} · {formatPrice(invoice.total)} {invoice.currency}</p></div><button onClick={() => void download(invoice.id, invoice.invoiceNumber)} disabled={downloading === invoice.id} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#202a42] px-3.5 py-2.5 text-xs font-bold text-[#f7f1e5] disabled:opacity-60" data-testid={`button-download-invoice-${invoice.id}`}>{downloading === invoice.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} PDF</button></article>)}</div>}</section>;
}

function ProtectedAccount() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center px-5"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  }
  if (!isSignedIn) {
    return <Redirect to="/sign-in" />;
  }
  return <Account />;
}

function ProtectedAccountPage({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center px-5"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  return <>{children}</>;
}

function ProtectedServices() {
  return <ProtectedAccountPage><ServicesPage /></ProtectedAccountPage>;
}

function ProtectedDomains() {
  return <ProtectedAccountPage><DomainsPage /></ProtectedAccountPage>;
}

function ProtectedSupport() {
  return <ProtectedAccountPage><SupportPage /></ProtectedAccountPage>;
}

function ProtectedBilling() {
  return <ProtectedAccountPage><BillingPage /></ProtectedAccountPage>;
}

function ProtectedProfile() {
  return <ProtectedAccountPage><ProfilePage /></ProtectedAccountPage>;
}

function AdminPage() {
  const query = useGetAdminOverview();
  const client = useQueryClient();
  const { toast } = useToast();
  const updateTicket = useUpdateAdminTicket();
  const deliverService = useDeliverAdminService();
  const updateService = useUpdateAdminService();
  const updateDomain = useUpdateAdminDomain();
  const updateInvoice = useUpdateAdminInvoice();
  const productsQuery = useListHostingProducts();
  const [section, setSection] = useState<'overview' | 'customers' | 'services' | 'domains' | 'invoices' | 'tickets' | 'store-settings'>('overview');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState<'Actif' | 'Activation en cours' | 'Suspendu'>('Actif');
  const overview = query.data;
  if (query.isLoading) return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  if (query.isError || !overview) {
    const apiError = query.error as { data?: { error?: string } } | undefined;
    return <main className="mx-auto max-w-[720px] px-5 py-20"><ErrorState message={apiError?.data?.error ?? "Accès administrateur refusé ou indisponible."} onRetry={() => query.refetch()} /></main>;
  }
  const setStatus = (ticketId: number, status: 'Ouvert' | 'En cours' | 'Résolu') => {
    updateTicket.mutate({ ticketId, data: { status } }, {
      onSuccess: () => {
        void client.invalidateQueries({ queryKey: query.queryKey });
        toast({ title: 'Ticket mis à jour', description: `Le ticket #${ticketId} est maintenant « ${status} ».` });
      },
      onError: () => toast({ title: 'Mise à jour impossible', description: 'Le statut du ticket n’a pas pu être enregistré.', variant: 'destructive' }),
    });
  };
  const refresh = () => void client.invalidateQueries({ queryKey: query.queryKey });
  const filteredCustomers = overview.customers.filter((customer) => `${customer.name} ${customer.email} ${customer.id}`.toLowerCase().includes(customerSearch.toLowerCase()));
  const selectedProductData = productsQuery.data?.find((product) => product.id === selectedProduct);
  const deliver = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedCustomer || !selectedProduct) return;
    deliverService.mutate({ data: { userId: selectedCustomer, productId: selectedProduct, status: deliveryStatus } }, {
      onSuccess: () => {
        setSelectedProduct('');
        refresh();
        toast({ title: 'Service livré', description: 'Le produit a été ajouté au compte client.' });
      },
      onError: () => toast({ title: 'Livraison impossible', description: 'Le service n’a pas pu être ajouté à ce client.', variant: 'destructive' }),
    });
  };
  const changeService = (serviceId: number, status: 'Actif' | 'Activation en cours' | 'Suspendu' | 'Résilié') => updateService.mutate({ serviceId, data: { status } }, {
    onSuccess: () => {
      refresh();
      toast({ title: 'Service mis à jour', description: `Le service #${serviceId} est maintenant « ${status} ».` });
    },
    onError: () => toast({ title: 'Mise à jour impossible', description: 'Le statut du service n’a pas pu être enregistré.', variant: 'destructive' }),
  });
  const changeDomain = (domainId: number, status: 'Actif' | 'En attente' | 'Suspendu' | 'Expiré') => updateDomain.mutate({ domainId, data: { status } }, {
    onSuccess: () => {
      refresh();
      toast({ title: 'Domaine mis à jour', description: `Le domaine #${domainId} est maintenant « ${status} ».` });
    },
    onError: () => toast({ title: 'Mise à jour impossible', description: 'Le statut du domaine n’a pas pu être enregistré.', variant: 'destructive' }),
  });
  const changeInvoice = (invoiceId: number, status: 'Payée' | 'En attente' | 'Remboursée' | 'Annulée') => updateInvoice.mutate({ invoiceId, data: { status } }, {
    onSuccess: () => {
      refresh();
      toast({ title: 'Facture mise à jour', description: `La facture #${invoiceId} est maintenant « ${status} ».` });
    },
    onError: () => toast({ title: 'Mise à jour impossible', description: 'Le statut de la facture n’a pas pu être enregistré.', variant: 'destructive' }),
  });
  const tabs = [
    ['overview', 'Vue d’ensemble', <Landmark className="h-4 w-4" />],
    ['customers', 'Clients', <UserRound className="h-4 w-4" />],
    ['services', 'Services', <Server className="h-4 w-4" />],
    ['domains', 'Domaines', <Globe2 className="h-4 w-4" />],
    ['invoices', 'Factures', <FileDown className="h-4 w-4" />],
    ['tickets', 'Support', <MessageCircle className="h-4 w-4" />],
    ['store-settings', 'Store settings', <Settings2 className="h-4 w-4" />],
  ] as const;
  const statCards = [
    ['Clients', overview.stats.customers, UserRound, 'customers'],
    ['Services', overview.stats.services, Server, 'services'],
    ['Tickets ouverts', overview.stats.ticketsOpen, MessageCircle, 'tickets'],
    ['Chiffre d’affaires', `${formatPrice(overview.stats.revenue)} €`, CreditCard, 'invoices'],
  ] as const;
  return <main className="min-h-[calc(100dvh-76px)] bg-[#f7f3ed]"><div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-12"><div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">Centre de contrôle · accès protégé</p><h1 className="mt-3 font-display text-5xl font-bold tracking-[-.07em]">Piloter Kelvhost.</h1><p className="mt-3 max-w-[650px] text-[#707681]">Gérez vos clients, livrez des produits, contrôlez les services et traitez les demandes depuis un seul espace.</p></div><button onClick={() => { void query.refetch(); void productsQuery.refetch(); }} className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#d8cfbf] bg-[#fffdf8] px-4 py-3 text-sm font-bold text-[#202a42]"><RefreshCw className={cx('h-4 w-4', query.isFetching && 'animate-spin')} /> Actualiser</button></div><div className="grid gap-2 overflow-x-auto rounded-2xl border border-[#ded6c8] bg-[#fffdf8] p-2 sm:grid-cols-3 lg:grid-cols-7">{tabs.map(([id, label, icon]) => <button key={id} onClick={() => setSection(id)} className={cx('flex min-w-[125px] items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition', section === id ? 'bg-[#202a42] text-[#fffaf1]' : 'text-[#707681] hover:bg-[#f1ece3]')} data-testid={`button-admin-tab-${id}`}>{icon}{label}</button>)}</div><div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{statCards.map(([label, value, Icon, target]) => <button key={label} onClick={() => setSection(target)} className="group rounded-[22px] border border-[#ded6c8] bg-[#fffdf8] p-5 text-left transition hover:-translate-y-1 hover:shadow-lg"><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#858a91]">{label}</p><Icon className="h-5 w-5 text-[#ef7658]" /></div><p className="mt-4 font-display text-3xl font-bold">{value}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#6a4fc4]">Ouvrir <ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" /></span></button>)}</div>{section === 'overview' && <section className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_.9fr]"><div className="rounded-[24px] border border-[#ded6c8] bg-[#fffdf8] p-6"><SectionHeader eyebrow="Activité récente" title="À traiter maintenant." count={overview.tickets.filter((ticket) => ticket.status !== 'Résolu').length} countLabel="ticket ouvert" />{overview.tickets.filter((ticket) => ticket.status !== 'Résolu').slice(0, 5).map((ticket) => <button key={ticket.id} onClick={() => setSection('tickets')} className="flex w-full items-center justify-between gap-3 border-b border-[#eee7dc] py-4 text-left last:border-0"><span><b className="block text-sm">{ticket.subject}</b><small className="text-xs text-[#858a91]">#{ticket.id} · {ticket.priority} · {ticket.userId}</small></span><ChevronRight className="h-4 w-4 text-[#ef7658]" /></button>)}{overview.tickets.filter((ticket) => ticket.status !== 'Résolu').length === 0 && <p className="text-sm text-[#777d87]">Tout est à jour.</p>}</div><div className="rounded-[24px] bg-[#202a42] p-6 text-[#fffaf1]"><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#f4d878]">Action rapide</p><h2 className="mt-4 font-display text-3xl font-bold tracking-[-.05em]">Livrer un produit à un client.</h2><p className="mt-3 text-sm leading-6 text-[#c4c1cb]">Activez une offre depuis le catalogue sans contourner les données serveur.</p><button onClick={() => setSection('services')} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#f4d878] px-4 py-3 text-sm font-bold text-[#202a42]">Ouvrir la livraison <ArrowRight className="h-4 w-4" /></button></div></section>}{section === 'customers' && <section className="mt-12"><AdminSectionHeading eyebrow="Annuaire clients" title="Les comptes Kelvhost." count={overview.customers.length} label="client" /><input value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder="Rechercher par nom, email ou identifiant Clerk" className="mb-5 w-full rounded-xl border border-[#d8cfbf] bg-[#fffdf8] px-4 py-3 text-sm outline-none focus:border-[#ef7658]" />{filteredCustomers.length === 0 ? <EmptyState icon={<UserRound className="h-6 w-6" />} title="Aucun client trouvé" description="Modifiez votre recherche." /> : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{filteredCustomers.map((customer) => <article key={customer.id} className="rounded-[22px] border border-[#ded6c8] bg-[#fffdf8] p-5"><div className="flex items-start gap-3"><img src={customer.imageUrl} alt="" className="h-11 w-11 rounded-full bg-[#eee8ff]" /><div className="min-w-0"><h3 className="font-display text-lg font-bold">{customer.name}</h3><p className="truncate text-xs text-[#777d87]">{customer.email || 'Email non renseigné'}</p></div></div><p className="mt-5 break-all font-mono-brand text-[10px] text-[#858a91]">{customer.id}</p><div className="mt-4 flex items-center justify-between border-t border-[#eee7dc] pt-4 text-xs"><span>Inscrit le {formatDate(customer.createdAt)}</span><button onClick={() => { setSelectedCustomer(customer.id); setSection('services'); }} className="font-bold text-[#6a4fc4]">Gérer ses services</button></div></article>)}</div>}</section>}{section === 'services' && <section className="mt-12"><AdminSectionHeading eyebrow="Catalogue & services" title="Livrer et administrer." count={overview.services.length} label="service" /><div className="grid gap-5 xl:grid-cols-[.85fr_1.15fr]"><form onSubmit={deliver} className="rounded-[24px] border border-[#ded6c8] bg-[#202a42] p-6 text-[#fffaf1]"><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#f4d878]">Nouvelle livraison</p><h2 className="mt-3 font-display text-2xl font-bold">Donner accès à une offre</h2><label className="mt-6 block text-xs font-bold text-[#c4c1cb]">Client<select required value={selectedCustomer} onChange={(event) => setSelectedCustomer(event.target.value)} className="mt-2 w-full rounded-xl border-0 bg-[#fffdf8] px-3 py-3 text-sm font-semibold text-[#202a42]"><option value="">Sélectionner un client</option>{overview.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.email || customer.id}</option>)}</select></label><label className="mt-4 block text-xs font-bold text-[#c4c1cb]">Produit<select required value={selectedProduct} onChange={(event) => setSelectedProduct(event.target.value)} className="mt-2 w-full rounded-xl border-0 bg-[#fffdf8] px-3 py-3 text-sm font-semibold text-[#202a42]"><option value="">Sélectionner un produit</option>{(productsQuery.data ?? []).map((product) => <option key={product.id} value={product.id}>{product.name} · {formatPrice(product.price)} €/{product.billing}</option>)}</select></label><label className="mt-4 block text-xs font-bold text-[#c4c1cb]">État initial<select value={deliveryStatus} onChange={(event) => setDeliveryStatus(event.target.value as typeof deliveryStatus)} className="mt-2 w-full rounded-xl border-0 bg-[#fffdf8] px-3 py-3 text-sm font-semibold text-[#202a42]"><option>Actif</option><option>Activation en cours</option><option>Suspendu</option></select></label>{selectedProductData && <p className="mt-4 rounded-xl bg-[#302d49] p-3 text-xs leading-5 text-[#d8d1e5]">{selectedProductData.specs.slice(0, 4).join(' · ')}{selectedProductData.specs.length > 4 ? '…' : ''}</p>}<button disabled={deliverService.isPending || !selectedCustomer || !selectedProduct} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f4d878] px-4 py-3 text-sm font-bold text-[#202a42] disabled:opacity-50">{deliverService.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Livrer le produit</button></form><div className="space-y-3">{overview.services.length === 0 ? <EmptyState icon={<Server className="h-6 w-6" />} title="Aucun service" description="Les services livrés apparaîtront ici." /> : overview.services.map((service) => <article key={service.id} className="flex flex-col gap-4 rounded-[20px] border border-[#ded6c8] bg-[#fffdf8] p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#6a4fc4]">{service.category} · {formatPrice(service.price)} €/mois</p><h3 className="mt-2 font-display text-lg font-bold">{service.name}</h3><p className="mt-1 break-all text-xs text-[#777d87]">Client {service.userId}</p></div><select value={service.status} onChange={(event) => changeService(service.id, event.target.value as 'Actif' | 'Activation en cours' | 'Suspendu' | 'Résilié')} className="rounded-xl border border-[#d8cfbf] bg-[#f7f3ed] px-3 py-2 text-sm font-bold"><option>Actif</option><option>Activation en cours</option><option>Suspendu</option><option>Résilié</option></select></article>)}</div></div></section>}{section === 'domains' && <AdminResourceTable title="Les domaines clients." eyebrow="Registre" count={overview.domains.length} label="domaine"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b border-[#ded6c8] text-xs uppercase tracking-[.12em] text-[#858a91]"><tr><th className="px-5 py-4">Domaine</th><th className="px-5 py-4">Client</th><th className="px-5 py-4">Expiration</th><th className="px-5 py-4">État</th></tr></thead><tbody>{overview.domains.map((domain) => <tr key={domain.id} className="border-b border-[#eee7dc] last:border-0"><td className="px-5 py-4 font-semibold">{domain.domain}</td><td className="max-w-[220px] truncate px-5 py-4 font-mono-brand text-[10px]">{domain.userId}</td><td className="px-5 py-4 text-[#777d87]">{formatDate(domain.expiresAt)}</td><td className="px-5 py-4"><select value={domain.status} onChange={(event) => changeDomain(domain.id, event.target.value as 'Actif' | 'En attente' | 'Suspendu' | 'Expiré')} className="rounded-lg border border-[#d8cfbf] bg-[#f7f3ed] px-2 py-2 text-xs font-bold"><option>Actif</option><option>En attente</option><option>Suspendu</option><option>Expiré</option></select></td></tr>)}</tbody></table></AdminResourceTable>}{section === 'invoices' && <AdminResourceTable title="Les factures clients." eyebrow="Facturation" count={overview.invoices.length} label="facture"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-[#ded6c8] text-xs uppercase tracking-[.12em] text-[#858a91]"><tr><th className="px-5 py-4">Numéro</th><th className="px-5 py-4">Client</th><th className="px-5 py-4">Date</th><th className="px-5 py-4">Total</th><th className="px-5 py-4">État</th></tr></thead><tbody>{overview.invoices.map((invoice) => <tr key={invoice.id} className="border-b border-[#eee7dc] last:border-0"><td className="px-5 py-4 font-semibold">{invoice.invoiceNumber}</td><td className="px-5 py-4">{invoice.customerEmail}</td><td className="px-5 py-4 text-[#777d87]">{formatDate(invoice.issuedAt)}</td><td className="px-5 py-4 font-bold">{formatPrice(invoice.total)} €</td><td className="px-5 py-4"><select value={invoice.status} onChange={(event) => changeInvoice(invoice.id, event.target.value as 'Payée' | 'En attente' | 'Remboursée' | 'Annulée')} className="rounded-lg border border-[#d8cfbf] bg-[#f7f3ed] px-2 py-2 text-xs font-bold"><option>Payée</option><option>En attente</option><option>Remboursée</option><option>Annulée</option></select></td></tr>)}</tbody></table></AdminResourceTable>}{section === 'tickets' && <section className="mt-12"><AdminSectionHeading eyebrow="Support client" title="Tickets à traiter." count={overview.tickets.length} label="ticket" />{overview.tickets.length === 0 ? <EmptyState icon={<MessageCircle className="h-6 w-6" />} title="Aucun ticket" description="Les demandes clients apparaîtront ici." /> : <div className="space-y-3">{overview.tickets.map((ticket) => <article key={ticket.id} className="flex flex-col gap-4 rounded-[20px] border border-[#ded6c8] bg-[#fffdf8] p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#8b8f96]">#{ticket.id} · {ticket.priority}</p><h3 className="mt-2 font-display text-lg font-bold">{ticket.subject}</h3><p className="mt-1 break-all text-xs text-[#777d87]">Client {ticket.userId} · modifié le {formatDate(ticket.updatedAt)}</p></div><select value={ticket.status} onChange={(event) => setStatus(ticket.id, event.target.value as 'Ouvert' | 'En cours' | 'Résolu')} className="rounded-xl border border-[#d8cfbf] bg-[#f7f3ed] px-3 py-2 text-sm font-bold"><option>Ouvert</option><option>En cours</option><option>Résolu</option></select></article>)}</div>}</section>}{section === 'store-settings' && <AdminStoreSettings />}</div></main>;
}

function AdminSectionHeading({ eyebrow, title, count, label }: { eyebrow: string; title: string; count: number; label: string }) {
  return <div className="mb-5 flex items-end justify-between gap-4"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">{eyebrow}</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.05em]">{title}</h2></div><span className="shrink-0 font-mono-brand text-xs text-[#858a91]">{count} {label}{count > 1 ? 's' : ''}</span></div>;
}

function AdminResourceTable({ eyebrow, title, count, label, children }: { eyebrow: string; title: string; count: number; label: string; children: ReactNode }) {
  return <section className="mt-12"><AdminSectionHeading eyebrow={eyebrow} title={title} count={count} label={label} /><div className="overflow-x-auto rounded-[22px] border border-[#ded6c8] bg-[#fffdf8]">{children}</div></section>;
}

function ProtectedAdmin() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  return <AdminPage />;
}

function SectionHeader({ eyebrow, title, count, countLabel }: { eyebrow: string; title: string; count: number; countLabel: string }) {
  return <div className="mb-5 flex items-end justify-between gap-4"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">{eyebrow}</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.05em]">{title}</h2></div><span className="shrink-0 font-mono-brand text-xs text-[#858a91]">{count} {countLabel}{count > 1 ? 's' : ''}</span></div>;
}

function ServiceList({ query, services }: { query: ReturnType<typeof useListHostingServices>; services: HostingService[] }) {
  if (query.isLoading) return <div className="grid gap-4 md:grid-cols-2">{[1, 2].map((item) => <div key={item} className="h-40 animate-pulse rounded-[22px] bg-[#ece4d8]" />)}</div>;
  if (query.isError) return <ErrorState message="Les services ne sont pas disponibles pour l’instant." onRetry={() => query.refetch()} />;
  if (services.length === 0) return <EmptyState icon={<Server className="h-6 w-6" />} title="Aucun service actif" description="Choisissez une offre VPS ou Python pour mettre votre projet en ligne." action={<Link href="/hosting" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5]" data-testid="link-empty-hosting">Voir les offres <ArrowRight className="h-4 w-4" /></Link>} />;
  return <div className="grid gap-4 md:grid-cols-2">{services.map((service) => <article key={service.id} className="rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-6" data-testid={`card-hosting-service-${service.id}`}><div className="flex items-start justify-between gap-4"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#2d816e]">{service.category}</p><h3 className="mt-2 font-display text-2xl font-bold tracking-[-.05em]">{service.name}</h3></div><StatusPill status={service.status} /></div><div className="mt-6 flex items-end justify-between border-t border-[#ded6c8] pt-4"><div><span className="font-display text-2xl font-bold">{formatPrice(service.price)} €</span><span className="ml-2 text-xs text-[#777d87]">TTC / {service.billing}</span></div><span className="font-mono-brand text-[10px] text-[#858a91]">Depuis {formatDate(service.createdAt)}</span></div>{service.specs.length > 0 && <p className="mt-4 text-sm leading-6 text-[#707681]">{service.specs.join(' · ')}</p>}</article>)}</div>;
}

function TicketCenter({ tickets, query, services, selectedTicketId, onSelect }: { tickets: Ticket[]; query: ReturnType<typeof useListTickets>; services: HostingService[]; selectedTicketId: number | null; onSelect: (id: number) => void }) {
  const client = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<typeof TicketInputPriority[keyof typeof TicketInputPriority]>(TicketInputPriority.Normale);
  const [serviceId, setServiceId] = useState('');
  const createTicket = useCreateTicket();
  const detailQuery = useGetTicket<TicketDetail>(selectedTicketId ?? 0, { query: { enabled: selectedTicketId !== null, queryKey: getGetTicketQueryKey(selectedTicketId ?? 0) } });
  const createMessage = useCreateTicketMessage();
  const [reply, setReply] = useState('');
  const submitTicket = (event: FormEvent) => {
    event.preventDefault();
    if (subject.trim().length < 3 || message.trim().length < 5) return;
    createTicket.mutate({ data: { subject: subject.trim(), message: message.trim(), priority, serviceId: serviceId ? Number(serviceId) : null } }, { onSuccess: (ticket) => { client.invalidateQueries({ queryKey: getListTicketsQueryKey() }); setSubject(''); setMessage(''); setServiceId(''); setShowForm(false); onSelect(ticket.id); } });
  };
  const submitReply = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedTicketId || !reply.trim()) return;
    createMessage.mutate({ ticketId: selectedTicketId, data: { message: reply.trim() } }, { onSuccess: () => { client.invalidateQueries({ queryKey: getGetTicketQueryKey(selectedTicketId) }); client.invalidateQueries({ queryKey: getListTicketsQueryKey() }); setReply(''); } });
  };
  if (query.isLoading) return <div className="grid gap-4 lg:grid-cols-[.8fr_1.5fr]"><div className="h-64 animate-pulse rounded-[22px] bg-[#ece4d8]" /><div className="h-64 animate-pulse rounded-[22px] bg-[#ece4d8]" /></div>;
  if (query.isError) return <ErrorState message="Le support n’est pas disponible pour l’instant." onRetry={() => query.refetch()} />;
  return <div className="grid items-start gap-5 lg:grid-cols-[.8fr_1.5fr]"><div className="space-y-3">{tickets.length === 0 && !showForm && <EmptyState icon={<MessageCircle className="h-6 w-6" />} title="Aucun ticket ouvert" description="Notre équipe est là si vous avez besoin d’un éclaircissement." action={<button onClick={() => setShowForm(true)} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5]" data-testid="button-empty-new-ticket"><Plus className="h-4 w-4" /> Ouvrir un ticket</button>} />}{tickets.map((ticket) => <button key={ticket.id} onClick={() => { onSelect(ticket.id); setShowForm(false); }} className={cx('w-full rounded-[20px] border p-5 text-left transition-all', selectedTicketId === ticket.id ? 'border-[#202a42] bg-[#202a42] text-[#f7f1e5]' : 'border-[#ded6c8] bg-[#fcf8f0] hover:border-[#bdb3a3]')} data-testid={`button-select-ticket-${ticket.id}`}><div className="flex items-start justify-between gap-3"><span className="font-display text-lg font-bold">{ticket.subject}</span><ChevronRight className={cx('h-4 w-4 shrink-0', selectedTicketId === ticket.id ? 'text-[#ef7658]' : 'text-[#959aa1]')} /></div><div className={cx('mt-4 flex items-center justify-between gap-3 text-xs', selectedTicketId === ticket.id ? 'text-[#b9bdc6]' : 'text-[#848a93]')}><StatusPill status={ticket.status} /><span>{formatDate(ticket.updatedAt)}</span></div></button>)}<button onClick={() => setShowForm(!showForm)} className="flex w-full items-center justify-center gap-2 rounded-[20px] border border-dashed border-[#cfc6b6] bg-[#f0e8da] px-4 py-4 text-sm font-bold text-[#626873] hover:border-[#202a42]" data-testid="button-new-ticket"><Plus className="h-4 w-4 text-[#ef7658]" /> Nouveau ticket</button></div><div>{showForm ? <form onSubmit={submitTicket} className="rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-6 sm:p-8" data-testid="form-create-ticket"><div className="flex items-start justify-between gap-4"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#2d816e]">Nouveau ticket</p><h3 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">Dites-nous où ça bloque.</h3></div><button type="button" onClick={() => setShowForm(false)} className="rounded-full p-2 text-[#858a91] hover:bg-[#f0e8da]" aria-label="Fermer le formulaire" data-testid="button-close-ticket-form"><X className="h-5 w-5" /></button></div><div className="mt-7 space-y-4"><input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Objet de votre demande" minLength={3} className="w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-4 py-3 text-sm outline-none focus:border-[#ef7658]" aria-label="Objet du ticket" data-testid="input-ticket-subject" /><div className="grid gap-4 sm:grid-cols-2"><select value={priority} onChange={(event) => setPriority(event.target.value as typeof priority)} className="w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-4 py-3 text-sm font-semibold outline-none focus:border-[#ef7658]" aria-label="Priorité du ticket" data-testid="select-ticket-priority">{Object.values(TicketInputPriority).map((item) => <option key={item} value={item}>{item}</option>)}</select><select value={serviceId} onChange={(event) => setServiceId(event.target.value)} className="w-full rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-4 py-3 text-sm font-semibold outline-none focus:border-[#ef7658]" aria-label="Service associé" data-testid="select-ticket-service"><option value="">Sans service associé</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></div><textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Expliquez votre besoin en quelques lignes…" minLength={5} rows={6} className="w-full resize-y rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-4 py-3 text-sm leading-6 outline-none focus:border-[#ef7658]" aria-label="Message du ticket" data-testid="textarea-ticket-message" /><button disabled={createTicket.isPending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#202a42] px-4 py-3.5 text-sm font-bold text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42] disabled:opacity-60" data-testid="button-submit-ticket">{createTicket.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Envoyer au support</button>{createTicket.isError && <p className="text-sm text-[#b44e37]" data-testid="error-create-ticket">Le ticket n’a pas pu être créé. Réessayez.</p>}</div></form> : <TicketDetailPanel query={detailQuery} reply={reply} setReply={setReply} onReply={submitReply} sending={createMessage.isPending} error={createMessage.isError} />}</div></div>;
}

function TicketDetailPanel({ query, reply, setReply, onReply, sending, error }: { query: ReturnType<typeof useGetTicket<TicketDetail>>; reply: string; setReply: (value: string) => void; onReply: (event: FormEvent) => void; sending: boolean; error: boolean }) {
  if (!query.data && !query.isLoading) return <EmptyState icon={<Headset className="h-6 w-6" />} title="Choisissez une conversation" description="Sélectionnez un ticket à gauche pour retrouver les échanges avec notre équipe." />;
  if (query.isLoading) return <div className="h-96 animate-pulse rounded-[22px] bg-[#ece4d8]" />;
  if (query.isError) return <ErrorState message="Cette conversation n’est pas disponible." onRetry={() => query.refetch()} />;
  const ticket = query.data;
  if (!ticket) return null;
  return <article className="rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-6 sm:p-8" data-testid={`panel-ticket-${ticket.id}`}><div className="flex flex-col justify-between gap-4 border-b border-[#ded6c8] pb-6 sm:flex-row sm:items-start"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#2d816e]">Conversation #{ticket.id}</p><h3 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{ticket.subject}</h3><div className="mt-3 flex flex-wrap items-center gap-2"><StatusPill status={ticket.status} /><span className="text-xs text-[#858a91]">Priorité {ticket.priority}</span></div></div><div className="rounded-2xl bg-[#d9eee7] p-3 text-[#287563]"><Headset className="h-6 w-6" /></div></div><div className="space-y-4 py-6">{ticket.messages.map((item) => <div key={item.id} className={cx('rounded-2xl p-4', item.author.toLowerCase().includes('support') ? 'bg-[#d9eee7]' : 'bg-[#f0e8da]')} data-testid={`message-ticket-${item.id}`}><div className="flex items-center justify-between gap-3 text-xs font-bold"><span>{item.author}</span><span className="font-mono-brand font-normal text-[#858a91]">{formatDate(item.createdAt)}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#4f5662]">{item.message}</p></div>)}</div><form onSubmit={onReply} className="border-t border-[#ded6c8] pt-5"><textarea value={reply} onChange={(event) => setReply(event.target.value)} rows={4} placeholder="Répondre à cette conversation…" className="w-full resize-y rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-4 py-3 text-sm leading-6 outline-none focus:border-[#ef7658]" aria-label="Réponse au ticket" data-testid="textarea-ticket-reply" /><div className="mt-3 flex items-center justify-between gap-3">{error && <p className="text-xs text-[#b44e37]" data-testid="error-ticket-reply">La réponse n’a pas pu être envoyée.</p>}<button disabled={sending || !reply.trim()} className="ml-auto flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42] disabled:opacity-50" data-testid="button-submit-ticket-reply">{sending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Répondre</button></div></form></article>;
}

function DomainDetails({ domain }: { domain: CustomerDomain }) {
  const client = useQueryClient();
  const [whois, setWhois] = useState(domain.whoisPrivacy);
  const [showDns, setShowDns] = useState(true);
  const whoisMutation = useUpdateDomainWhois();
  const dnsQuery = useListDnsRecords(domain.id, { query: { queryKey: getListDnsRecordsQueryKey(domain.id), enabled: showDns } });
  const createDns = useCreateDnsRecord();
  const deleteDns = useDeleteDnsRecord();
  const [draft, setDraft] = useState({ type: 'A', name: '@', value: '', ttl: '3600' });
  useEffect(() => setWhois(domain.whoisPrivacy), [domain.id, domain.whoisPrivacy]);
  const records = dnsQuery.data ?? [];
  const toggleWhois = () => { const next = !whois; setWhois(next); whoisMutation.mutate({ domainId: domain.id, data: { enabled: next } }, { onSuccess: (updated) => { client.setQueryData(getListDomainsQueryKey(), (old: CustomerDomain[] | undefined) => old?.map((item) => item.id === updated.id ? updated : item)); }, onError: () => setWhois(!next) }); };
  const addRecord = (event: FormEvent) => { event.preventDefault(); if (!draft.value.trim()) return; createDns.mutate({ domainId: domain.id, data: { type: draft.type as typeof DnsRecordInputType[keyof typeof DnsRecordInputType], name: draft.name.trim(), value: draft.value.trim(), ttl: Number(draft.ttl) || 3600 } }, { onSuccess: () => { client.invalidateQueries({ queryKey: getListDnsRecordsQueryKey(domain.id) }); setDraft({ type: 'A', name: '@', value: '', ttl: '3600' }); } }); };
  return <div className="min-w-0 space-y-5"><div className="rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-6 sm:p-8"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">Domaine sélectionné</p><h2 className="mt-2 break-all font-display text-3xl font-bold tracking-[-.06em]">{domain.domain}</h2><div className="mt-3 flex flex-wrap items-center gap-3"><StatusPill status={domain.status} /><span className="text-xs text-[#7e838d]">Renouvellement le {formatDate(domain.expiresAt)}</span></div></div><div className="rounded-2xl bg-[#d9eee7] p-3 text-[#287563]"><Globe2 className="h-6 w-6" /></div></div><div className="mt-8 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-[#f0e8da] p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-[.12em] text-[#737983]">WHOIS privé</span><LockKeyhole className="h-4 w-4 text-[#2d816e]" /></div><p className="mt-2 text-sm text-[#5e6470]">Vos informations restent confidentielles.</p><button onClick={toggleWhois} disabled={whoisMutation.isPending} className={cx('mt-4 flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-bold transition-colors', whois ? 'bg-[#202a42] text-[#f7f1e5]' : 'bg-[#ded6c8] text-[#626873]')} data-testid={`button-toggle-whois-${domain.id}`}><span>{whois ? 'Activé' : 'Désactivé'}</span><span className={cx('flex h-5 w-9 items-center rounded-full p-0.5', whois ? 'justify-end bg-[#ef7658]' : 'justify-start bg-[#a6a8aa]')}><span className="h-4 w-4 rounded-full bg-[#f7f1e5]" /></span></button></div><div className="rounded-2xl bg-[#f0e8da] p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-[.12em] text-[#737983]">État technique</span><Server className="h-4 w-4 text-[#ef7658]" /></div><p className="mt-2 text-sm text-[#5e6470]">DNS configuré et prêt à servir.</p><div className="mt-4 flex items-center gap-2 text-sm font-bold text-[#287563]"><CircleCheck className="h-4 w-4" /> Propagation normale</div></div></div></div><div className="rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-6 sm:p-8"><button onClick={() => setShowDns(!showDns)} className="flex w-full items-center justify-between text-left" data-testid="button-toggle-dns"><span><span className="block font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">Zone DNS</span><span className="mt-2 block font-display text-2xl font-bold tracking-[-.05em]">Les enregistrements de {domain.domain}</span></span>{showDns ? <ChevronDown className="h-5 w-5 text-[#7d838c]" /> : <ChevronRight className="h-5 w-5 text-[#7d838c]" />}</button>{showDns && <div className="mt-7"><div className="overflow-x-auto rounded-2xl border border-[#ded6c8]"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-[#f0e8da] text-[10px] uppercase tracking-[.14em] text-[#7d838c]"><tr><th className="px-4 py-3 font-bold">Type</th><th className="px-4 py-3 font-bold">Nom</th><th className="px-4 py-3 font-bold">Valeur</th><th className="px-4 py-3 font-bold">TTL</th><th className="px-4 py-3" /></tr></thead><tbody>{dnsQuery.isLoading && [1, 2].map((item) => <tr key={item} className="border-t border-[#ded6c8]"><td colSpan={5} className="px-4 py-4"><div className="h-4 animate-pulse rounded bg-[#ece4d8]" /></td></tr>)}{dnsQuery.isError && <tr><td colSpan={5} className="px-4 py-6 text-center text-sm text-[#b44e37]">Impossible de charger les DNS. <button onClick={() => dnsQuery.refetch()} className="font-bold underline" data-testid="button-retry-dns">Réessayer</button></td></tr>}{!dnsQuery.isLoading && !dnsQuery.isError && records.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-[#7d838c]">Aucun enregistrement personnalisé.</td></tr>}{!dnsQuery.isLoading && !dnsQuery.isError && records.map((record) => <DnsRow key={record.id} record={record} onDelete={() => deleteDns.mutate({ domainId: domain.id, recordId: record.id }, { onSuccess: () => client.invalidateQueries({ queryKey: getListDnsRecordsQueryKey(domain.id) }) })} deleting={deleteDns.isPending} />)}</tbody></table></div><form onSubmit={addRecord} className="mt-5 grid gap-2 rounded-2xl bg-[#f0e8da] p-3 sm:grid-cols-[100px_1fr_1.5fr_100px_auto]"><select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })} className="rounded-xl border border-[#cfc6b6] bg-[#fcf8f0] px-3 py-2.5 text-sm font-bold outline-none focus:border-[#ef7658]" aria-label="Type DNS" data-testid="select-dns-type">{Object.values(DnsRecordInputType).map((type) => <option key={type} value={type}>{type}</option>)}</select><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nom" className="min-w-0 rounded-xl border border-[#cfc6b6] bg-[#fcf8f0] px-3 py-2.5 text-sm outline-none focus:border-[#ef7658]" aria-label="Nom de l'enregistrement" data-testid="input-dns-name" /><input value={draft.value} onChange={(event) => setDraft({ ...draft, value: event.target.value })} placeholder="Valeur de l'enregistrement" className="min-w-0 rounded-xl border border-[#cfc6b6] bg-[#fcf8f0] px-3 py-2.5 text-sm outline-none focus:border-[#ef7658]" aria-label="Valeur de l'enregistrement" data-testid="input-dns-value" /><input value={draft.ttl} onChange={(event) => setDraft({ ...draft, ttl: event.target.value })} type="number" min="60" max="86400" className="rounded-xl border border-[#cfc6b6] bg-[#fcf8f0] px-3 py-2.5 text-sm outline-none focus:border-[#ef7658]" aria-label="TTL" data-testid="input-dns-ttl" /><button disabled={createDns.isPending} className="flex items-center justify-center gap-2 rounded-xl bg-[#202a42] px-4 py-2.5 text-sm font-bold text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42] disabled:opacity-60" data-testid="button-add-dns">{createDns.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Ajouter</button></form></div>}</div></div>;
}

function DnsRow({ record, onDelete, deleting }: { record: DnsRecord; onDelete: () => void; deleting: boolean }) {
  return <tr className="border-t border-[#ded6c8] transition-colors hover:bg-[#faf5ec]" data-testid={`row-dns-record-${record.id}`}><td className="px-4 py-3"><span className="rounded-md bg-[#d9eee7] px-2 py-1 font-mono-brand text-[11px] font-medium text-[#287563]">{record.type}</span></td><td className="px-4 py-3 font-mono-brand text-xs">{record.name}</td><td className="max-w-[260px] truncate px-4 py-3 font-mono-brand text-xs text-[#656b76]">{record.value}</td><td className="px-4 py-3 font-mono-brand text-xs text-[#656b76]">{record.ttl}</td><td className="px-4 py-3 text-right"><button onClick={onDelete} disabled={deleting} className="rounded-lg p-2 text-[#999da4] transition-colors hover:bg-[#f8dfd7] hover:text-[#b44e37]" aria-label={`Supprimer l'enregistrement ${record.name}`} data-testid={`button-delete-dns-${record.id}`}><Trash2 className="h-4 w-4" /></button></td></tr>;
}

function CartDrawer({ cart, onRemove, onClose }: { cart: CartItem[]; onRemove: (productId: string) => void; onClose: () => void }) {
  const checkout = useCreateCheckout();
  const { isSignedIn } = useAuth();
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity * (item.months ?? 1) * (1 - (item.discount ?? 0)) + (item.setupFee ?? 0), 0);
  const [error, setError] = useState('');
  const pay = () => checkout.mutate({ data: { items: cart.map(({ category, billing, discount, setupFee, ...item }) => item) } }, { onSuccess: (session) => { window.location.href = session.purchaseUrl; }, onError: () => setError('Le paiement n’a pas pu être lancé.') });
  return <><div className="fixed inset-0 z-10 bg-[#202a42]/20 backdrop-blur-[2px]" onClick={onClose} data-testid="overlay-cart" /><aside className="fixed right-0 top-0 z-20 flex h-[100dvh] w-full max-w-[430px] flex-col border-l border-[#414961] bg-[#202a42] p-6 text-[#f7f1e5] shadow-[-20px_0_50px_hsl(224_31%_17%/.15)] animate-drawer-in" data-testid="drawer-cart"><div className="flex items-start justify-between"><div><p className="font-mono-brand text-xs uppercase tracking-[-.06em] text-[#8bc8b4]">Panier</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{cart.length ? 'Prêt à partir ?' : 'Votre panier est vide'}</h2></div><button onClick={onClose} className="rounded-full p-2 text-[#b9bdc6] hover:bg-[#414961]" aria-label="Fermer le panier" data-testid="button-close-cart"><X className="h-5 w-5" /></button></div>{cart.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center text-center"><ShoppingBag className="h-10 w-10 text-[#ef7658]" /><p className="mt-4 text-sm text-[#b9bdc6]">Les domaines et serveurs que vous ajoutez apparaîtront ici.</p><Link href="/" onClick={onClose} className="mt-5 rounded-xl bg-[#ef7658] px-4 py-3 text-sm font-bold text-[#202a42]" data-testid="link-cart-empty-home">Trouver un domaine</Link></div> : <><div className="mt-10 flex-1 space-y-3 overflow-y-auto">{cart.map((item) => <div key={item.productId} className="kh-cart-item flex items-center justify-between gap-3 rounded-2xl bg-[#2d3854] p-4"><div className="min-w-0"><span className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#8bc8b4]">{item.kind === CheckoutItemKind.domain ? 'Domaine' : item.category}</span><p className="truncate font-display text-lg font-bold">{item.name}</p><p className="mt-1 text-xs text-[#afb5c1]">{item.kind === CheckoutItemKind.domain ? 'Enregistrement · 1 an' : item.months && item.months > 1 ? `Service · ${item.months} mois${item.discount ? ` · -${Math.round(item.discount * 100)}%` : ''}` : `Service · ${item.billing}`}{item.setupFee ? ` · +${formatPrice(item.setupFee)} € configuration` : ''}</p></div><div className="flex items-center gap-3"><span className="font-mono-brand text-sm">{formatPrice(item.price * (item.months ?? 1) * (1 - (item.discount ?? 0)) + (item.setupFee ?? 0))} €</span><button onClick={() => onRemove(item.productId)} className="text-[#aeb4bf] hover:text-[#ef7658]" aria-label={`Retirer ${item.name}`} data-testid={`button-drawer-remove-${item.productId}`}><Trash2 className="h-4 w-4" /></button></div></div>)}</div><div className="kh-cart-summary border-t border-[#414961] pt-5"><div className="flex items-end justify-between"><span className="text-sm text-[#b9bdc6]">Total TTC</span><span className="font-display text-3xl font-bold">{formatPrice(total)} €</span></div><PaymentMethods compact />{isSignedIn ? <button onClick={pay} disabled={checkout.isPending} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ef7658] px-4 py-3.5 text-sm font-bold text-[#202a42] disabled:opacity-60" data-testid="button-checkout">{checkout.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Continuer vers Whop</button> : <Link href="/sign-in" onClick={onClose} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ef7658] px-4 py-3.5 text-sm font-bold text-[#202a42]" data-testid="link-cart-sign-in"><LockKeyhole className="h-4 w-4" /> Se connecter pour continuer</Link>}{error && <p className="mt-3 text-xs text-[#f3b3a1]" data-testid="error-checkout">{error}</p>}<p className="mt-4 text-center text-[11px] text-[#969daa]">Paiement sécurisé · retour automatique chez Kelvhost</p></div></>}</aside></>;
}

function CheckoutSuccess() {
  const params = useParams<{ checkoutId?: string }>();
  const [location] = useLocation();
  const queryId = new URLSearchParams(location.split('?')[1] || '').get('checkout_id') || new URLSearchParams(location.split('?')[1] || '').get('checkoutId') || '';
  const checkoutId = params.checkoutId || queryId;
  const statusQuery = useGetCheckoutStatus(checkoutId, { query: { enabled: Boolean(checkoutId), queryKey: getGetCheckoutStatusQueryKey(checkoutId), refetchInterval: (query) => query.state.data?.verified ? false : 2500 } });
  const status = statusQuery.data;
  return <main className="paper-grid flex min-h-[calc(100dvh-76px)] items-center justify-center px-5 py-16"><div className="w-full max-w-[620px] text-center"><div className={cx('mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] shadow-[7px_7px_0_hsl(224_31%_17%/.14)]', status?.verified ? 'bg-[#8bc8b4]' : 'bg-[#f3c780]')}><CircleCheck className="h-10 w-10 text-[#202a42]" /></div><p className="mt-8 font-mono-brand text-xs uppercase tracking-[.2em] text-[#2d816e]">Retour de paiement</p><h1 className="mt-3 font-display text-5xl font-bold tracking-[-.07em] sm:text-6xl">{status?.verified ? 'C’est confirmé.' : checkoutId ? 'On vérifie votre commande.' : 'Merci pour votre confiance.'}</h1><p className="mx-auto mt-5 max-w-[440px] text-base leading-7 text-[#6c727d]">{status?.verified ? 'Votre commande sera bientôt visible dans votre espace client. Vous pouvez déjà y retourner.' : checkoutId ? 'La confirmation Whop arrive généralement en quelques secondes. Cette page se met à jour automatiquement.' : 'Votre retour est bien pris en compte. Retrouvez vos services dans votre espace client.'}</p>{statusQuery.isError && <div className="mx-auto mt-6 flex max-w-[440px] items-center gap-2 rounded-xl bg-[#f8dfd7] px-4 py-3 text-left text-sm text-[#a14b39]" data-testid="error-checkout-status"><CircleAlert className="h-4 w-4 shrink-0" />La vérification n’est pas disponible pour l’instant.</div>}<div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row"><Link href="/account" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#202a42] px-5 py-3.5 text-sm font-bold text-[#f7f1e5] transition-transform hover:-translate-y-0.5" data-testid="link-success-account">Voir mon espace <ArrowRight className="h-4 w-4" /></Link><Link href="/" className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cfc6b6] bg-[#fcf8f0] px-5 py-3.5 text-sm font-bold" data-testid="link-success-home">Retour à l’accueil</Link></div>{checkoutId && <p className="mt-8 font-mono-brand text-[10px] text-[#9a9da2]" data-testid="text-checkout-id">Référence {checkoutId}</p>}</div></main>;
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="rounded-[22px] border border-[#edc4b8] bg-[#f8dfd7] p-8 text-center" data-testid="state-error"><CircleAlert className="mx-auto h-7 w-7 text-[#b44e37]" /><h3 className="mt-3 font-display text-xl font-bold">{message}</h3><p className="mt-2 text-sm text-[#8c6259]">Vos données sont intactes.</p><button onClick={onRetry} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-2.5 text-sm font-bold text-[#f7f1e5]" data-testid="button-retry"><RefreshCw className="h-4 w-4" /> Réessayer</button></div>;
}

function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="rounded-[22px] border border-dashed border-[#cfc6b6] bg-[#f0e8da]/70 px-6 py-14 text-center" data-testid="state-empty"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d9eee7] text-[#287563]">{icon}</div><h3 className="mt-5 font-display text-2xl font-bold tracking-[-.04em]">{title}</h3><p className="mx-auto mt-2 max-w-[360px] text-sm leading-6 text-[#777d87]">{description}</p>{action}</div>;
}

function formatPrice(price: number) {
  return Number(price).toFixed(2).replace('.', ',');
}

function formatDate(date: string) {
  if (!date) return '—';
  try { return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(date)); } catch { return date; }
}

function domainCartItem(result: DomainSearchResult): CartItem {
  return { kind: CheckoutItemKind.domain, productId: result.domain, name: result.domain, price: result.price, quantity: 1, years: 1, category: 'Domaine', billing: 'an' };
}

function hostingCartItem(product: HostingProduct, months = 1, discount = 0): CartItem {
  return {
    kind: CheckoutItemKind.hosting,
    productId: product.id,
    name: product.name,
    price: product.price,
    quantity: 1,
    category: product.category,
    billing: product.billing,
    months: product.billingOptions?.length ? months : undefined,
    discount: product.billingOptions?.length ? discount : undefined,
    setupFee: product.setupFee,
  };
}

function Router() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const addToCart = (item: CartItem) => setCart((current) => current.some((entry) => entry.productId === item.productId) ? current : [...current, item]);
  const removeFromCart = (productId: string) => setCart((current) => current.filter((item) => item.productId !== productId));
  return <Shell cartCount={cart.length} onCart={() => setCartOpen(true)}><Switch><Route path="/" component={() => <HomeRedirect cart={cart} addToCart={addToCart} />} /><Route path="/hosting" component={() => <Hosting cart={cart} addToCart={addToCart} />} /><Route path="/account/services" component={ProtectedServices} /><Route path="/account/domains" component={ProtectedDomains} /><Route path="/account/support" component={ProtectedSupport} /><Route path="/account/billing" component={ProtectedBilling} /><Route path="/account/profile" component={ProtectedProfile} /><Route path="/account" component={ProtectedAccount} /><Route path="/admin" component={ProtectedAdmin} /><Route path="/checkout/success" component={CheckoutSuccess} /><Route path="/sign-in/*?" component={SignInPage} /><Route path="/sign-up/*?" component={SignUpPage} /><Route component={NotFound} /></Switch>{cartOpen && <CartDrawer cart={cart} onRemove={removeFromCart} onClose={() => setCartOpen(false)} />}</Shell>;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#ef7658',
    colorForeground: '#202a42',
    colorMutedForeground: '#6c727d',
    colorDanger: '#b44e37',
    colorBackground: '#fcf8f0',
    colorInput: '#f7f1e5',
    colorInputForeground: '#202a42',
    colorNeutral: '#cfc6b6',
    fontFamily: 'DM Sans',
    borderRadius: '1rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#fcf8f0] rounded-2xl w-[440px] max-w-full overflow-hidden',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#202a42] font-display',
    headerSubtitle: 'text-[#6c727d]',
    logoBox: 'mb-2',
    logoImage: 'max-h-12',
    socialButtonsBlockButtonText: 'text-[#202a42]',
    socialButtonsBlockButton: 'border-[#cfc6b6] bg-[#fcf8f0] hover:bg-[#f0e8da]',
    formFieldLabel: 'text-[#202a42]',
    identityPreviewEditButton: 'text-[#b44e37] font-semibold',
    footerActionLink: 'text-[#b44e37] font-semibold',
    footerActionText: 'text-[#6c727d]',
    dividerText: 'text-[#6c727d]',
    formFieldSuccessText: 'text-[#287563]',
    alertText: 'text-[#a14b39]',
    formButtonPrimary: 'bg-[#ef7658] text-[#202a42] hover:bg-[#e66548]',
    formFieldInput: 'bg-[#f7f1e5] text-[#202a42] border-[#cfc6b6]',
    footerAction: 'text-[#6c727d]',
    dividerLine: 'bg-[#ded6c8]',
    alert: 'bg-[#f8dfd7] border-[#edc4b8]',
    otpCodeFieldInput: 'bg-[#f7f1e5] text-[#202a42] border-[#cfc6b6]',
    formFieldRow: 'text-[#202a42]',
    main: 'bg-transparent',
  },
};

function AuthPageShell({ mode, children }: { mode: 'sign-in' | 'sign-up'; children: ReactNode }) {
  const isSignIn = mode === 'sign-in';
  return <main className="kh-auth-page">
    <div className="kh-auth-layout">
      <section className="kh-auth-intro" aria-labelledby="auth-intro-title">
        <div className="kh-auth-intro-top"><span className="kh-sidebar-mark">K</span><span className="kh-auth-kicker">Kelvhost · Accès sécurisé</span></div>
        <div>
          <p className="kh-eyebrow"><span className="kh-eyebrow-dot" />{isSignIn ? 'Bon retour' : 'Bienvenue chez Kelvhost'}</p>
          <h1 id="auth-intro-title">{isSignIn ? 'Retrouvez votre infrastructure.' : 'Créez votre espace client.'}</h1>
          <p>{isSignIn ? 'Connectez-vous pour retrouver vos domaines, services, factures et conversations support.' : 'Un seul compte pour commander vos domaines, piloter vos serveurs et suivre vos demandes.'}</p>
        </div>
        <div className="kh-auth-promises">
          <div><span className="kh-auth-promise-icon"><MailCheck className="h-4 w-4" /></span><span><strong>E-mail vérifié</strong><small>Votre adresse confirme l’accès à votre compte.</small></span></div>
          <div><span className="kh-auth-promise-icon"><LockKeyhole className="h-4 w-4" /></span><span><strong>Accès protégé</strong><small>Les mots de passe sont gérés par Clerk, jamais par Kelvhost.</small></span></div>
        </div>
      </section>
      <section className="kh-auth-card">{children}<p className="kh-auth-footnote">Besoin d’aide ? <a href={discordUrl} target="_blank" rel="noreferrer">Rejoindre le support Discord</a></p></section>
    </div>
  </main>;
}

function SignInPage() {
  return <AuthPageShell mode="sign-in"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={`${basePath}/account`} appearance={clerkAppearance} /></AuthPageShell>;
}

function SignUpPage() {
  return <AuthPageShell mode="sign-up"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={`${basePath}/account`} appearance={clerkAppearance} /></AuthPageShell>;
}

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (previousUserId.current !== undefined && previousUserId.current !== userId) {
        queryClient.clear();
      }
      previousUserId.current = userId;
    });
    return unsubscribe;
  }, [addListener]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return <ClerkProvider
    publishableKey={clerkPubKey}
    proxyUrl={clerkProxyUrl}
    appearance={clerkAppearance}
    signInUrl={`${basePath}/sign-in`}
    signUpUrl={`${basePath}/sign-up`}
    localization={frFR}
    routerPush={(to) => setLocation(stripBase(to))}
    routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
  >
    <QueryClientProvider client={queryClient}>
      <ClerkQueryClientCacheInvalidator />
      <TooltipProvider><Router /><Toaster /></TooltipProvider>
    </QueryClientProvider>
  </ClerkProvider>;
}

function App() {
  return <WouterRouter base={basePath}><ClerkProviderWithRoutes /></WouterRouter>;
}

export default App;