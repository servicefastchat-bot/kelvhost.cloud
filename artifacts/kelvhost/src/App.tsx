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
  useListDnsRecords,
  useListDomains,
  useListHostingProducts,
  useListHostingServices,
  useListInvoices,
  useListTickets,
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
  Menu,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Redirect, Route, Router as WouterRouter, Switch, useLocation, useParams } from 'wouter';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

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
};

function Logo() {
  return <Link href="/" className="group flex items-center gap-3" data-testid="link-logo"><span className="relative flex h-10 w-10 items-center justify-center rounded-[13px] bg-[#ef7658] text-[#202a42] shadow-[4px_4px_0_hsl(224_31%_17%/.16)]"><span className="font-display text-xl font-bold tracking-[-.08em]">K</span><span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#f7f1e5] bg-[#8bc8b4]" /></span><span className="font-display text-[1.35rem] font-bold tracking-[-.06em] text-[#202a42]">kelvhost<span className="text-[#ef7658]">.</span></span></Link>;
}

function Header({ cartCount, onCart }: { cartCount: number; onCart: () => void }) {
  const [open, setOpen] = useState(false);
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const isConfiguredAdmin = user?.primaryEmailAddress?.emailAddress?.toLowerCase() === 'kyliansantos1318@gmail.com';
  const links = [{ href: '/', label: 'Trouver un domaine', id: 'find-domain' }, { href: '/hosting', label: 'Hébergement', id: 'hosting' }, { href: '/account', label: 'Mon espace', id: 'account' }];
  return <header className="relative z-20 border-b border-[#ded6c8] bg-[#f7f1e5]/90 backdrop-blur-md"><div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8"><Logo /><nav className="hidden items-center gap-7 md:flex">{links.map((link) => <Link key={link.href} href={link.href} className="text-sm font-semibold text-[#5e6473] transition-colors hover:text-[#202a42]" data-testid={`link-${link.id}`}>{link.label}</Link>)}{isConfiguredAdmin && <Link href="/admin" className="text-sm font-semibold text-[#ef7658] hover:text-[#202a42]" data-testid="link-admin">Admin</Link>}<a href={discordUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#5e6473] transition-colors hover:text-[#202a42]" data-testid="link-discord">Discord</a><span className="h-4 w-px bg-[#d8cfc0]" /><button onClick={onCart} className="group flex items-center gap-2 text-sm font-semibold text-[#202a42]" data-testid="button-open-cart"><ShoppingBag className="h-4 w-4 transition-transform group-hover:-rotate-6" />Panier{cartCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ef7658] px-1.5 text-[11px] font-bold text-[#202a42]" data-testid="text-cart-count">{cartCount}</span>}</button>{isSignedIn ? <button onClick={() => signOut({ redirectUrl: basePath || '/' })} className="text-sm font-semibold text-[#2d816e] hover:text-[#202a42]" data-testid="button-sign-out">Déconnexion</button> : <Link href="/sign-in" className="rounded-xl bg-[#202a42] px-3.5 py-2 text-sm font-bold text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42]" data-testid="link-sign-in">Connexion</Link>}</nav><div className="flex items-center gap-2 md:hidden"><button onClick={onCart} className="relative rounded-xl p-2.5 text-[#202a42]" data-testid="button-mobile-cart"><ShoppingBag className="h-5 w-5" />{cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ef7658] px-1 text-[10px] font-bold">{cartCount}</span>}</button><button onClick={() => setOpen(!open)} className="rounded-xl p-2.5 text-[#202a42]" aria-label="Ouvrir le menu" data-testid="button-mobile-menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button></div></div>{open && <nav className="border-t border-[#ded6c8] bg-[#f7f1e5] px-5 py-4 md:hidden">{links.map((link, index) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={cx('block py-3 text-sm font-semibold', index < links.length - 1 && 'border-b border-[#ded6c8]')} data-testid={`link-mobile-${link.id}`}>{link.label}</Link>)}{isConfiguredAdmin && <Link href="/admin" onClick={() => setOpen(false)} className="block border-b border-[#ded6c8] py-3 text-sm font-semibold text-[#ef7658]" data-testid="link-mobile-admin">Administration</Link>}<a href={discordUrl} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="block border-b border-[#ded6c8] py-3 text-sm font-semibold" data-testid="link-mobile-discord">Rejoindre Discord</a>{isSignedIn ? <button onClick={() => signOut({ redirectUrl: basePath || '/' })} className="block py-3 text-left text-sm font-semibold text-[#2d816e]" data-testid="button-mobile-sign-out">Déconnexion</button> : <Link href="/sign-in" onClick={() => setOpen(false)} className="block py-3 text-sm font-semibold text-[#2d816e]" data-testid="link-mobile-sign-in">Connexion</Link>}</nav>}</header>;
}

function Shell({ children, cartCount, onCart }: { children: ReactNode; cartCount: number; onCart: () => void }) {
  return <div className="grain min-h-[100dvh] bg-[#f7f1e5] text-[#202a42]"><Header cartCount={cartCount} onCart={onCart} />{children}<footer className="border-t border-[#ded6c8] bg-[#f0e8da]"><div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-8 text-xs text-[#686e7b] sm:flex-row sm:items-center sm:justify-between sm:px-8"><span className="font-display text-base font-bold text-[#202a42]">kelvhost<span className="text-[#ef7658]">.</span></span><span>Des domaines simples, un support qui répond.</span><a href={discordUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#2d816e] hover:text-[#202a42]" data-testid="footer-discord">Rejoindre Discord</a><span className="font-mono-brand tracking-tight">FR · 2024—25</span></div></footer></div>;
}

function SearchForm({ initial = '', onSearch, compact = false }: { initial?: string; onSearch: (value: string) => void; compact?: boolean }) {
  const [value, setValue] = useState(initial);
  return <form className={cx('flex w-full gap-2 rounded-2xl border border-[#cfc6b6] bg-[#fcf8f0] p-2 shadow-[0_8px_30px_hsl(224_31%_17%/.06)]', compact ? 'max-w-[680px]' : 'max-w-[720px]')} onSubmit={(event) => { event.preventDefault(); onSearch(value.trim()); }} data-testid="form-domain-search"><div className="flex min-w-0 flex-1 items-center gap-3 px-3"><Search className="h-5 w-5 shrink-0 text-[#818691]" /><input value={value} onChange={(event) => setValue(event.target.value)} placeholder="votreprojet.fr" className="min-w-0 flex-1 bg-transparent py-3 text-base font-semibold outline-none placeholder:text-[#9b9da3] sm:text-lg" aria-label="Rechercher un nom de domaine" data-testid="input-domain-search" />{value && <button type="button" onClick={() => setValue('')} className="rounded-full p-1 text-[#8a8e96] hover:bg-[#ece4d8]" aria-label="Effacer la recherche" data-testid="button-clear-search"><X className="h-4 w-4" /></button>}</div><button type="submit" className="flex shrink-0 items-center gap-2 rounded-xl bg-[#ef7658] px-4 py-3 text-sm font-bold text-[#202a42] transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:px-5" data-testid="button-search-domain"><span className="hidden sm:inline">Rechercher</span><ArrowRight className="h-4 w-4" /></button></form>;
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
  return <main><section className="paper-grid relative overflow-hidden border-b border-[#ded6c8]"><div className="mx-auto grid max-w-[1240px] gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:gap-8 lg:pb-24"><div className="animate-rise"><div className="mb-6 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#2d816e]"><span className="h-2 w-2 animate-pulse-soft rounded-full bg-[#3a9c83]" /> Le domaine qui vous ressemble</div><h1 className="max-w-[650px] font-display text-[clamp(3rem,8vw,6.25rem)] font-bold leading-[.92] tracking-[-.075em] text-[#202a42]">Votre idée mérite <span className="relative inline-block text-[#ef7658]">son adresse<span className="absolute -bottom-1 left-1 right-0 h-2 -rotate-2 rounded-full bg-[#f3c780]/80" /></span>.</h1><p className="mt-7 max-w-[490px] text-lg leading-7 text-[#656b78]">Trouvez, achetez et gérez votre nom de domaine sans détour. Puis donnez-lui un serveur à la hauteur.</p><div className="mt-9"><SearchForm onSearch={setQuery} /></div><div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#7d8189]"><span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#3a9c83]" /> WHOIS privé inclus</span><span className="flex items-center gap-1.5"><Zap className="h-4 w-4 text-[#ef7658]" /> Mise en ligne immédiate</span></div></div><div className="relative mx-auto w-full max-w-[470px] lg:justify-self-end"><div className="absolute -right-4 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full bg-[#d9eee7] blur-3xl" /><div className="relative rounded-[28px] border border-[#cfc6b6] bg-[#fcf8f0]/85 p-5 shadow-[12px_18px_0_hsl(224_31%_17%/.08)] backdrop-blur"><div className="flex items-center justify-between border-b border-[#ded6c8] pb-4"><span className="font-mono-brand text-[11px] uppercase tracking-[.18em] text-[#7c818c]">Votre infrastructure</span><span className="rounded-full bg-[#f3c780] px-2.5 py-1 text-[11px] font-bold text-[#76552c]">simplement</span></div><div className="space-y-3 pt-5"><div className="flex items-center gap-3 rounded-2xl bg-[#202a42] px-4 py-4 text-[#f7f1e5]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ef7658] text-sm font-bold">01</span><div><p className="font-display font-semibold">Une adresse claire</p><p className="mt-1 text-xs text-[#b9bdc6]">Domaine et DNS sans détour</p></div></div><div className="flex items-center gap-3 rounded-2xl bg-[#d9eee7] px-4 py-4 text-[#202a42]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8bc8b4] text-sm font-bold">02</span><div><p className="font-display font-semibold">Un serveur qui suit</p><p className="mt-1 text-xs text-[#477d70]">VPS ou Python, selon le projet</p></div></div><div className="flex items-center gap-3 rounded-2xl bg-[#f0e8da] px-4 py-4 text-[#202a42]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3c780] text-sm font-bold">03</span><div><p className="font-display font-semibold">Un support humain</p><p className="mt-1 text-xs text-[#777d87]">Une réponse, pas un labyrinthe</p></div></div></div></div></div></div></section>{query ? <section className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 lg:py-16" aria-live="polite"><div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">Résultats pour</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.05em]">Choisissez votre adresse</h2></div><SearchForm initial={query} compact onSearch={setQuery} /></div>{search.isLoading && <div className="grid gap-3 md:grid-cols-2">{[1, 2, 3, 4].map((item) => <div key={item} className="h-[132px] animate-pulse rounded-2xl border border-[#ded6c8] bg-[#f0e8da]" />)}</div>}{search.isError && <ErrorState message="La recherche n’a pas abouti." onRetry={() => search.refetch()} />}{!search.isLoading && !search.isError && results.length === 0 && <EmptyState icon={<Search className="h-6 w-6" />} title="Aucun résultat pour le moment" description="Essayez un autre nom, sans accent ni espace." />}{!search.isLoading && !search.isError && results.length > 0 && <div className="grid gap-3 md:grid-cols-2">{results.map((result, index) => <DomainResultCard key={`${result.domain}-${index}`} result={result} inCart={cart.some((item) => item.name === result.domain)} onAdd={() => addToCart(domainCartItem(result))} />)}</div>}</section> : <><section className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20"><div className="grid gap-5 lg:grid-cols-[1fr_1.55fr]"><div className="rounded-[24px] bg-[#202a42] p-7 text-[#f7f1e5] sm:p-9"><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8bc8b4]">La promesse Kelvhost</p><h2 className="mt-12 max-w-[330px] font-display text-4xl font-bold leading-[.95] tracking-[-.06em]">Moins d’onglets. Plus de projet.</h2><p className="mt-5 max-w-[320px] text-sm leading-6 text-[#b9bdc6]">Une adresse, un serveur et une équipe joignable au même endroit.</p><Link href="/hosting" className="mt-10 inline-flex items-center gap-2 text-sm font-bold text-[#f3c780] hover:text-[#ef7658]" data-testid="link-discover-hosting">Voir les offres d’hébergement <ArrowRight className="h-4 w-4" /></Link></div><div className="rounded-[24px] border border-[#ded6c8] bg-[#fcf8f0] p-7 sm:p-9"><div className="flex items-start justify-between"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">Pour aller plus loin</p><h2 className="mt-3 font-display text-3xl font-bold tracking-[-.055em]">Le projet grandit avec vous.</h2></div><Server className="h-7 w-7 text-[#ef7658]" /></div><p className="mt-6 max-w-[560px] text-sm leading-6 text-[#707681]">Choisissez une offre réelle du catalogue, comparez ses caractéristiques et ajoutez-la au même panier que votre domaine.</p><div className="mt-8 flex flex-wrap gap-3"><span className="rounded-full bg-[#d9eee7] px-3 py-2 text-xs font-bold text-[#287563]">VPS configurables</span><span className="rounded-full bg-[#f0e8da] px-3 py-2 text-xs font-bold text-[#626873]">Python prêt à lancer</span><span className="rounded-full bg-[#f8dfd7] px-3 py-2 text-xs font-bold text-[#a14b39]">Prix TTC</span></div></div></div><div className="mt-16 flex flex-col gap-4 border-y border-[#ded6c8] py-5 text-sm text-[#666d79] sm:flex-row sm:items-center sm:justify-between"><span className="font-semibold text-[#202a42]">Avec Kelvhost</span><span>Gestion DNS simple</span><span>Renouvellement sans surprise</span><span>Support en français</span></div></section><HostingDiscovery products={products} query={hostingQuery} addToCart={addToCart} /></>}</main>;
}

function HomeRedirect({ cart, addToCart }: { cart: CartItem[]; addToCart: (item: CartItem) => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center px-5"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  }
  return isSignedIn ? <Redirect to="/account" /> : <Home cart={cart} addToCart={addToCart} />;
}

function HostingDiscovery({ products, query, addToCart }: { products: HostingProduct[]; query: ReturnType<typeof useListHostingProducts>; addToCart: (item: CartItem) => void }) {
  return <section className="border-t border-[#ded6c8] bg-[#f0e8da]"><div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#2d816e]">Hébergement réel</p><h2 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">Un endroit solide pour votre projet.</h2><p className="mt-3 max-w-[530px] text-sm leading-6 text-[#707681]">Les offres ci-dessous viennent du catalogue Kelvhost. Pas de prix inventés, pas de ligne fine.</p></div><Link href="/hosting" className="inline-flex items-center gap-2 text-sm font-bold text-[#202a42]" data-testid="link-home-all-hosting">Comparer toutes les offres <ArrowRight className="h-4 w-4 text-[#ef7658]" /></Link></div>{query.isLoading && <div className="mt-8 grid gap-4 md:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-[22px] bg-[#e4dbcd]" />)}</div>}{query.isError && <div className="mt-8"><ErrorState message="Les offres ne sont pas disponibles pour l’instant." onRetry={() => query.refetch()} /></div>}{!query.isLoading && !query.isError && products.length === 0 && <div className="mt-8"><EmptyState icon={<Server className="h-6 w-6" />} title="Le catalogue est en préparation" description="Revenez bientôt pour découvrir les offres disponibles." /></div>}{!query.isLoading && !query.isError && products.length > 0 && <div className="mt-8 grid gap-4 md:grid-cols-3">{products.map((product) => <HostingProductCard key={product.id} product={product} inCart={false} onAdd={() => addToCart(hostingCartItem(product))} compact />)}</div>}</div></section>;
}

function DomainResultCard({ result, inCart, onAdd }: { result: DomainSearchResult; inCart: boolean; onAdd: () => void }) {
  return <article className="group flex flex-col justify-between gap-5 rounded-2xl border border-[#ded6c8] bg-[#fcf8f0] p-5 transition-all hover:-translate-y-0.5 hover:border-[#bdb3a3] hover:shadow-[0_10px_28px_hsl(224_31%_17%/.06)]" data-testid={`card-domain-result-${result.domain}`}><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-display text-xl font-bold tracking-[-.04em]">{result.domain}</h3><StatusPill available={result.available} /></div><p className="mt-2 text-sm text-[#777d87]">Extension {result.extension} · enregistrement inclus</p></div><div className="flex shrink-0 items-center justify-between gap-5 sm:justify-end"><div className="text-right"><span className="font-display text-xl font-bold">{formatPrice(result.price)} €</span><span className="block text-[11px] text-[#858a91]">TTC / an</span></div><button disabled={!result.available || inCart} onClick={onAdd} className={cx('flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-bold transition-all', inCart ? 'bg-[#d9eee7] text-[#287563]' : result.available ? 'bg-[#202a42] text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42]' : 'cursor-not-allowed bg-[#e8e1d7] text-[#a1a1a0]')} data-testid={`button-add-domain-${result.domain}`}>{inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{inCart ? 'Ajouté' : 'Ajouter'}</button></div></article>;
}

function Hosting({ cart, addToCart }: { cart: CartItem[]; addToCart: (item: CartItem) => void }) {
  const query = useListHostingProducts({ query: { queryKey: getListHostingProductsQueryKey() } });
  const [filter, setFilter] = useState<'Tous' | 'VPS' | 'Python'>('Tous');
  const products = query.data ?? [];
  const visibleProducts = products.filter((product) => filter === 'Tous' || product.category === filter);
  return <main className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14"><div className="flex flex-col justify-between gap-7 border-b border-[#ded6c8] pb-10 sm:flex-row sm:items-end"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#2d816e]">Catalogue d’hébergement</p><h1 className="mt-3 max-w-[680px] font-display text-5xl font-bold leading-[.94] tracking-[-.07em] sm:text-6xl">Le bon serveur pour la suite.</h1><p className="mt-5 max-w-[570px] text-base leading-7 text-[#707681]">Des produits disponibles, leurs caractéristiques exactes et un prix TTC clair. Choisissez, ajoutez au panier, puis laissez Whop faire le reste.</p></div><div className="rounded-2xl bg-[#202a42] p-4 text-[#f7f1e5] sm:min-w-[190px]"><Server className="h-5 w-5 text-[#8bc8b4]" /><p className="mt-7 font-display text-2xl font-bold">VPS & Python</p><p className="mt-1 text-xs text-[#b9bdc6]">Deux façons de publier.</p></div></div><div className="mt-8 flex flex-wrap items-center justify-between gap-4"><div className="flex gap-2 rounded-2xl bg-[#f0e8da] p-1.5" role="tablist" aria-label="Filtrer les offres">{(['Tous', 'VPS', 'Python'] as const).map((item) => <button key={item} onClick={() => setFilter(item)} className={cx('rounded-xl px-4 py-2.5 text-sm font-bold transition-colors', filter === item ? 'bg-[#202a42] text-[#f7f1e5]' : 'text-[#6d737e] hover:bg-[#fcf8f0]')} data-testid={`button-filter-${item.toLowerCase()}`}>{item}</button>)}</div>{!query.isLoading && !query.isError && <span className="font-mono-brand text-xs text-[#838892]" data-testid="text-hosting-count">{visibleProducts.length} offre{visibleProducts.length > 1 ? 's' : ''}</span>}</div>{query.isLoading && <div className="mt-8 grid gap-5 md:grid-cols-2">{[1, 2, 3, 4].map((item) => <div key={item} className="h-80 animate-pulse rounded-[22px] bg-[#ece4d8]" />)}</div>}{query.isError && <div className="mt-8"><ErrorState message="Impossible de charger le catalogue." onRetry={() => query.refetch()} /></div>}{!query.isLoading && !query.isError && visibleProducts.length === 0 && <div className="mt-8"><EmptyState icon={<Server className="h-7 w-7" />} title="Aucune offre dans ce filtre" description="Essayez une autre catégorie ou revenez au catalogue complet." /></div>}{!query.isLoading && !query.isError && visibleProducts.length > 0 && <div className="mt-8 grid gap-5 md:grid-cols-2">{visibleProducts.map((product) => <HostingProductCard key={product.id} product={product} inCart={cart.some((item) => item.productId === product.id)} onAdd={() => addToCart(hostingCartItem(product))} />)}</div>}<div className="mt-14 grid gap-4 border-t border-[#ded6c8] pt-8 sm:grid-cols-3"><div><ShieldCheck className="h-5 w-5 text-[#2d816e]" /><p className="mt-3 font-display text-lg font-bold">Prix affichés TTC</p><p className="mt-1 text-sm leading-6 text-[#777d87]">Ce que vous voyez est ce que vous payez.</p></div><div><Zap className="h-5 w-5 text-[#ef7658]" /><p className="mt-3 font-display text-lg font-bold">Mise en ligne rapide</p><p className="mt-1 text-sm leading-6 text-[#777d87]">Votre service rejoint votre espace après le paiement.</p></div><div><Headset className="h-5 w-5 text-[#202a42]" /><p className="mt-3 font-display text-lg font-bold">Besoin d’aide ?</p><p className="mt-1 text-sm leading-6 text-[#777d87]">L’équipe Kelvhost vous répond depuis votre espace client.</p></div></div></main>;
}

function HostingProductCard({ product, inCart, onAdd, compact = false }: { product: HostingProduct; inCart: boolean; onAdd: () => void; compact?: boolean }) {
  return <article className={cx('relative flex flex-col rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-6 transition-all hover:-translate-y-0.5 hover:border-[#bdb3a3] hover:shadow-[0_10px_28px_hsl(224_31%_17%/.06)]', compact ? 'min-h-[250px]' : 'min-h-[345px]')} data-testid={`card-hosting-product-${product.id}`}><div className="flex items-start justify-between gap-3"><span className="rounded-full bg-[#d9eee7] px-2.5 py-1 font-mono-brand text-[10px] font-bold uppercase tracking-[.12em] text-[#287563]">{product.category}</span><StatusPill available={product.available} /></div><h3 className="mt-6 font-display text-2xl font-bold tracking-[-.05em]">{product.name}</h3><div className="mt-3 flex items-baseline gap-2"><span className="font-display text-4xl font-bold">{formatPrice(product.price)} €</span><span className="text-xs text-[#777d87]">TTC / {product.billing}</span></div>{!compact && <ul className="mt-6 space-y-2 border-t border-[#ded6c8] pt-5">{product.specs.map((spec, index) => <li key={`${product.id}-spec-${index}`} className="flex items-start gap-2 text-sm text-[#626873]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2d816e]" />{spec}</li>)}</ul>}{compact && <p className="mt-2 line-clamp-2 text-sm text-[#777d87]">{product.specs.join(' · ')}</p>}<button disabled={!product.available || inCart} onClick={onAdd} className={cx('mt-auto flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors', inCart ? 'bg-[#d9eee7] text-[#287563]' : product.available ? 'bg-[#202a42] text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42]' : 'cursor-not-allowed bg-[#e8e1d7] text-[#a1a1a0]')} data-testid={`button-add-hosting-${product.id}`}>{inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{inCart ? 'Ajouté au panier' : product.available ? 'Ajouter au panier' : 'Indisponible'}</button></article>;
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
   return <main className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14"><div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#2d816e]">Espace client</p><h1 className="mt-3 font-display text-4xl font-bold tracking-[-.065em] sm:text-5xl">Vos projets, au même endroit.</h1><p className="mt-3 max-w-[560px] text-[#707681]">Domaines, services actifs, factures et support : un aperçu net, sans jargon.</p></div><div className="flex flex-wrap gap-2"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-[#cfc6b6] bg-[#fcf8f0] px-4 py-3 text-sm font-bold transition-colors hover:border-[#202a42]" data-testid="link-add-domain"><Plus className="h-4 w-4 text-[#ef7658]" /> Ajouter un domaine</Link><Link href="/hosting" className="inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5] transition-colors hover:bg-[#ef7658] hover:text-[#202a42]" data-testid="link-add-hosting"><Server className="h-4 w-4 text-[#8bc8b4]" /> Ajouter un serveur</Link></div></div><section><div className="mb-5 flex items-end justify-between"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">Vos domaines</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.05em]">Une adresse, tous les réglages.</h2></div>{domains.length > 0 && <span className="font-mono-brand text-xs text-[#858a91]">{domains.length} domaine{domains.length > 1 ? 's' : ''}</span>}</div>{domainsQuery.isLoading && <div className="grid gap-4 lg:grid-cols-[.8fr_1.5fr]"><div className="h-80 animate-pulse rounded-[22px] bg-[#ece4d8]" /><div className="h-80 animate-pulse rounded-[22px] bg-[#ece4d8]" /></div>}{domainsQuery.isError && <ErrorState message="Votre espace domaines est momentanément indisponible." onRetry={() => domainsQuery.refetch()} />}{!domainsQuery.isLoading && !domainsQuery.isError && domains.length === 0 && <EmptyState icon={<Globe2 className="h-7 w-7" />} title="Votre carnet est encore vide" description="Recherchez votre premier domaine et donnez une adresse à votre projet." action={<Link href="/" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-4 py-3 text-sm font-bold text-[#f7f1e5]" data-testid="link-empty-search">Trouver mon domaine <ArrowRight className="h-4 w-4" /></Link>} />}{!domainsQuery.isLoading && !domainsQuery.isError && domains.length > 0 && <div className="grid items-start gap-5 lg:grid-cols-[.8fr_1.5fr]"><div className="space-y-3">{domains.map((domain) => <button key={domain.id} onClick={() => setSelectedId(domain.id)} className={cx('w-full rounded-[20px] border p-5 text-left transition-all', selected?.id === domain.id ? 'border-[#202a42] bg-[#202a42] text-[#f7f1e5] shadow-[6px_7px_0_hsl(15_82%_59%/.65)]' : 'border-[#ded6c8] bg-[#fcf8f0] hover:-translate-y-0.5 hover:border-[#bdb3a3]')} data-testid={`button-select-domain-${domain.id}`}><div className="flex items-center justify-between gap-3"><span className="truncate font-display text-lg font-bold">{domain.domain}</span><ChevronRight className={cx('h-4 w-4 shrink-0', selected?.id === domain.id ? 'text-[#ef7658]' : 'text-[#959aa1]')} /></div><div className={cx('mt-4 flex items-center justify-between text-xs', selected?.id === domain.id ? 'text-[#b9bdc6]' : 'text-[#848a93]')}><StatusPill status={domain.status} /><span>Expire le {formatDate(domain.expiresAt)}</span></div></button>)}</div>{selected && <DomainDetails domain={selected} />}</div>}</section><section className="mt-16"><SectionHeader eyebrow="Services actifs" title="L’infrastructure qui tourne déjà." count={services.length} countLabel="service" /><ServiceList query={servicesQuery} services={services} /></section><InvoiceSection query={invoicesQuery} /><section className="mt-16"><SectionHeader eyebrow="Support Kelvhost" title="Une question ? On la suit jusqu’au bout." count={tickets.length} countLabel="ticket" /><TicketCenter tickets={tickets} query={ticketsQuery} services={services} selectedTicketId={selectedTicketId} onSelect={setSelectedTicketId} /></section></main>;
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

function AdminPage() {
  const query = useGetAdminOverview();
  const client = useQueryClient();
  const updateTicket = useUpdateAdminTicket();
  const overview = query.data;
  if (query.isLoading) return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  if (query.isError || !overview) return <main className="mx-auto max-w-[720px] px-5 py-20"><ErrorState message="Accès administrateur refusé ou indisponible." onRetry={() => query.refetch()} /></main>;
  const setStatus = (ticketId: number, status: 'Ouvert' | 'En cours' | 'Résolu') => {
    updateTicket.mutate({ ticketId, data: { status } }, { onSuccess: () => { void client.invalidateQueries({ queryKey: query.queryKey }); } });
  };
  return <main className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14"><div className="mb-10"><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">Administration</p><h1 className="mt-3 font-display text-5xl font-bold tracking-[-.07em]">Piloter Kelvhost.</h1><p className="mt-3 max-w-[580px] text-[#707681]">Vue opérationnelle des domaines, services, tickets et factures. Les données sont filtrées côté serveur.</p></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['Domaines', overview.stats.domains], ['Services', overview.stats.services], ['Tickets ouverts', overview.stats.ticketsOpen], ['Chiffre d’affaires', `${formatPrice(overview.stats.revenue)} €`]].map(([label, value]) => <div key={String(label)} className="rounded-[22px] border border-[#ded6c8] bg-[#fcf8f0] p-5"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#858a91]">{label}</p><p className="mt-4 font-display text-3xl font-bold">{value}</p></div>)}</div><section className="mt-14"><SectionHeader eyebrow="Support" title="Tickets à traiter." count={overview.tickets.length} countLabel="ticket" />{overview.tickets.length === 0 ? <EmptyState icon={<MessageCircle className="h-6 w-6" />} title="Aucun ticket" description="Les demandes clients apparaîtront ici." /> : <div className="space-y-3">{overview.tickets.map((ticket) => <article key={ticket.id} className="flex flex-col gap-4 rounded-[20px] border border-[#ded6c8] bg-[#fcf8f0] p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#8b8f96]">#{ticket.id} · {ticket.priority}</p><h3 className="mt-2 font-display text-lg font-bold">{ticket.subject}</h3><p className="mt-1 text-xs text-[#777d87]">Client {ticket.userId} · modifié le {formatDate(ticket.updatedAt)}</p></div><select value={ticket.status} onChange={(event) => setStatus(ticket.id, event.target.value as 'Ouvert' | 'En cours' | 'Résolu')} className="rounded-xl border border-[#cfc6b6] bg-[#f7f1e5] px-3 py-2 text-sm font-bold" data-testid={`select-admin-ticket-status-${ticket.id}`}><option>Ouvert</option><option>En cours</option><option>Résolu</option></select></article>)}</div>}</section><section className="mt-14"><SectionHeader eyebrow="Facturation" title="Dernières factures." count={overview.invoices.length} countLabel="facture" /><div className="overflow-x-auto rounded-[20px] border border-[#ded6c8] bg-[#fcf8f0]"><table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b border-[#ded6c8] text-xs uppercase tracking-[.12em] text-[#858a91]"><tr><th className="px-5 py-4">Numéro</th><th className="px-5 py-4">Client</th><th className="px-5 py-4">Date</th><th className="px-5 py-4 text-right">Total</th></tr></thead><tbody>{overview.invoices.map((invoice) => <tr key={invoice.id} className="border-b border-[#eee7dc] last:border-0"><td className="px-5 py-4 font-semibold">{invoice.invoiceNumber}</td><td className="px-5 py-4">{invoice.customerEmail}</td><td className="px-5 py-4 text-[#777d87]">{formatDate(invoice.issuedAt)}</td><td className="px-5 py-4 text-right font-bold">{formatPrice(invoice.total)} €</td></tr>)}</tbody></table></div></section></main>;
}

function ProtectedAdmin() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  if (!isLoaded) return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center"><RefreshCw className="h-7 w-7 animate-spin text-[#ef7658]" /></main>;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  if (user?.primaryEmailAddress?.emailAddress?.toLowerCase() !== 'kyliansantos1318@gmail.com') return <Redirect to="/account" />;
  return <AdminPage />;
}

function SectionHeader({ eyebrow, title, count, countLabel }: { eyebrow: string; title: string; count: number; countLabel: string }) {
  return <>{eyebrow === 'Services actifs' && <ProfileArea />}<div className="mb-5 flex items-end justify-between gap-4"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#8b8f96]">{eyebrow}</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.05em]">{title}</h2></div><span className="shrink-0 font-mono-brand text-xs text-[#858a91]">{count} {countLabel}{count > 1 ? 's' : ''}</span></div></>;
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
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const [error, setError] = useState('');
  const pay = () => checkout.mutate({ data: { items: cart.map(({ category, billing, ...item }) => item) } }, { onSuccess: (session) => { window.location.href = session.purchaseUrl; }, onError: () => setError('Le paiement n’a pas pu être lancé.') });
  return <><div className="fixed inset-0 z-10 bg-[#202a42]/20 backdrop-blur-[2px]" onClick={onClose} data-testid="overlay-cart" /><aside className="fixed right-0 top-0 z-20 flex h-[100dvh] w-full max-w-[430px] flex-col border-l border-[#414961] bg-[#202a42] p-6 text-[#f7f1e5] shadow-[-20px_0_50px_hsl(224_31%_17%/.15)] animate-rise" data-testid="drawer-cart"><div className="flex items-start justify-between"><div><p className="font-mono-brand text-xs uppercase tracking-[-.06em] text-[#8bc8b4]">Panier</p><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{cart.length ? 'Prêt à partir ?' : 'Votre panier est vide'}</h2></div><button onClick={onClose} className="rounded-full p-2 text-[#b9bdc6] hover:bg-[#414961]" aria-label="Fermer le panier" data-testid="button-close-cart"><X className="h-5 w-5" /></button></div>{cart.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center text-center"><ShoppingBag className="h-10 w-10 text-[#ef7658]" /><p className="mt-4 text-sm text-[#b9bdc6]">Les domaines et serveurs que vous ajoutez apparaîtront ici.</p><Link href="/" onClick={onClose} className="mt-5 rounded-xl bg-[#ef7658] px-4 py-3 text-sm font-bold text-[#202a42]" data-testid="link-cart-empty-home">Trouver un domaine</Link></div> : <><div className="mt-10 flex-1 space-y-3 overflow-y-auto">{cart.map((item) => <div key={item.productId} className="flex items-center justify-between gap-3 rounded-2xl bg-[#2d3854] p-4"><div className="min-w-0"><span className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#8bc8b4]">{item.kind === CheckoutItemKind.domain ? 'Domaine' : item.category}</span><p className="truncate font-display text-lg font-bold">{item.name}</p><p className="mt-1 text-xs text-[#afb5c1]">{item.kind === CheckoutItemKind.domain ? 'Enregistrement · 1 an' : `Service · ${item.billing}`}</p></div><div className="flex items-center gap-3"><span className="font-mono-brand text-sm">{formatPrice(item.price)} €</span><button onClick={() => onRemove(item.productId)} className="text-[#aeb4bf] hover:text-[#ef7658]" aria-label={`Retirer ${item.name}`} data-testid={`button-drawer-remove-${item.productId}`}><Trash2 className="h-4 w-4" /></button></div></div>)}</div><div className="border-t border-[#414961] pt-5"><div className="flex items-end justify-between"><span className="text-sm text-[#b9bdc6]">Total TTC</span><span className="font-display text-3xl font-bold">{formatPrice(total)} €</span></div>{isSignedIn ? <button onClick={pay} disabled={checkout.isPending} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ef7658] px-4 py-3.5 text-sm font-bold text-[#202a42] disabled:opacity-60" data-testid="button-checkout">{checkout.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Continuer vers Whop</button> : <Link href="/sign-in" onClick={onClose} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ef7658] px-4 py-3.5 text-sm font-bold text-[#202a42]" data-testid="link-cart-sign-in"><LockKeyhole className="h-4 w-4" /> Se connecter pour continuer</Link>}{error && <p className="mt-3 text-xs text-[#f3b3a1]" data-testid="error-checkout">{error}</p>}<p className="mt-4 text-center text-[11px] text-[#969daa]">Paiement sécurisé · retour automatique chez Kelvhost</p></div></>}</aside></>;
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

function hostingCartItem(product: HostingProduct): CartItem {
  return { kind: CheckoutItemKind.hosting, productId: product.id, name: product.name, price: product.price, quantity: 1, category: product.category, billing: product.billing };
}

function Router() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const addToCart = (item: CartItem) => setCart((current) => current.some((entry) => entry.productId === item.productId) ? current : [...current, item]);
  const removeFromCart = (productId: string) => setCart((current) => current.filter((item) => item.productId !== productId));
  return <Shell cartCount={cart.length} onCart={() => setCartOpen(true)}><Switch><Route path="/" component={() => <HomeRedirect cart={cart} addToCart={addToCart} />} /><Route path="/hosting" component={() => <Hosting cart={cart} addToCart={addToCart} />} /><Route path="/account" component={ProtectedAccount} /><Route path="/admin" component={ProtectedAdmin} /><Route path="/checkout/success" component={CheckoutSuccess} /><Route path="/sign-in/*?" component={SignInPage} /><Route path="/sign-up/*?" component={SignUpPage} /><Route component={NotFound} /></Switch>{cartOpen && <CartDrawer cart={cart} onRemove={removeFromCart} onClose={() => setCartOpen(false)} />}</Shell>;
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
    socialButtonsBlockButtonText: 'text-[#202a42]',
    formFieldLabel: 'text-[#202a42]',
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

function SignInPage() {
  return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center bg-[#f7f1e5] px-5 py-12"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={`${basePath}/account`} appearance={clerkAppearance} /></main>;
}

function SignUpPage() {
  return <main className="flex min-h-[calc(100dvh-76px)] items-center justify-center bg-[#f7f1e5] px-5 py-12"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={`${basePath}/account`} appearance={clerkAppearance} /></main>;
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