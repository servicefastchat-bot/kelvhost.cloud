import { useState, type ComponentType } from 'react';
import {
  ChevronRight,
  Home,
  Layers3,
  LayoutGrid,
  Palette,
  PanelBottom,
  Package,
  Paintbrush,
  SearchCode,
  Settings2,
  Share2,
  TicketPercent,
} from 'lucide-react';

type SettingItem = {
  id: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  accent: 'lilac' | 'mint' | 'yellow' | 'coral';
};

const storeItems: SettingItem[] = [
  { id: 'products', title: 'Products', description: 'Set up products, manage inventory, or set up offers for your store.', icon: Package, accent: 'lilac' },
  { id: 'groups', title: 'Groups', description: 'Set up product groups and subgroups for your store.', icon: Layers3, accent: 'mint' },
  { id: 'coupons', title: 'Coupons', description: "Set up your store's discount coupons.", icon: TicketPercent, accent: 'yellow' },
];

const customizationItems: SettingItem[] = [
  { id: 'theme-settings', title: 'Theme Settings', description: 'Customer Area Theme Settings', icon: Paintbrush, accent: 'lilac' },
  { id: 'home-page', title: 'Home Page', description: 'Settings on the home page of the customer area', icon: Home, accent: 'mint' },
  { id: 'social-media', title: 'Social media', description: "Personalize the company's social networks", icon: Share2, accent: 'yellow' },
  { id: 'top-menu', title: 'Top menu', description: 'Customize the top menu of the customer area', icon: LayoutGrid, accent: 'coral' },
  { id: 'footer-menu', title: 'Footer Menu', description: 'Customize the footer menu of the customer area', icon: PanelBottom, accent: 'mint' },
  { id: 'main-colours', title: 'Main colours', description: 'Customize the main colors of the customer area', icon: Palette, accent: 'lilac' },
  { id: 'seo-settings', title: 'SEO Settings', description: 'Customize the SEO settings of the customer area', icon: SearchCode, accent: 'yellow' },
  { id: 'sections', title: 'Sections', description: 'Customize the sections of the customer area', icon: Layers3, accent: 'coral' },
];

const allItems = [...storeItems, ...customizationItems];

function StoreSettingCard({ item, selected, onSelect }: { item: SettingItem; selected: boolean; onSelect: () => void }) {
  const Icon = item.icon;
  return <button onClick={onSelect} className={`kh-store-setting-card ${selected ? 'is-selected' : ''}`} data-testid={`button-store-setting-${item.id}`}><span className={`kh-store-setting-icon ${item.accent}`}><Icon className="h-5 w-5" /></span><span className="min-w-0 flex-1 text-left"><strong>{item.title}</strong><small>{item.description}</small></span><ChevronRight className="kh-store-setting-arrow h-4 w-4" /></button>;
}

export function AdminStoreSettings() {
  const [selectedId, setSelectedId] = useState('products');
  const selected = allItems.find((item) => item.id === selectedId) ?? storeItems[0];
  const SelectedIcon = selected.icon;
  return <section className="kh-store-settings mt-12" data-testid="section-admin-store-settings"><div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">Store settings</p><h2 className="mt-2 font-display text-4xl font-bold tracking-[-.06em]">Store settings</h2><p className="mt-3 max-w-[680px] text-sm leading-6 text-[#707681]">Configure your catalogue, customer area and brand presentation from one place.</p></div><div className="flex items-center gap-2 rounded-full border border-[#ded6c8] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#777d87]"><Settings2 className="h-4 w-4 text-[#6a4fc4]" /> Admin workspace</div></div><div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(280px,.65fr)]"><div className="space-y-8"><div><div className="mb-4 flex items-center gap-3"><span className="h-px w-8 bg-[#ef7658]" /><div><h3 className="font-display text-2xl font-bold tracking-[-.04em]">Products</h3><p className="mt-1 text-sm text-[#858a91]">Set up products, manage inventory, or set up offers for your store.</p></div></div><div className="grid gap-3 md:grid-cols-2">{storeItems.map((item) => <StoreSettingCard key={item.id} item={item} selected={selectedId === item.id} onSelect={() => setSelectedId(item.id)} />)}</div></div><div><div className="mb-4 flex items-center gap-3"><span className="h-px w-8 bg-[#6a4fc4]" /><div><h3 className="font-display text-2xl font-bold tracking-[-.04em]">Customization</h3><p className="mt-1 text-sm text-[#858a91]">Customize the menus in the customer area and the company's social networks.</p></div></div><div className="grid gap-3 md:grid-cols-2">{customizationItems.map((item) => <StoreSettingCard key={item.id} item={item} selected={selectedId === item.id} onSelect={() => setSelectedId(item.id)} />)}</div></div></div><aside className="h-fit rounded-[24px] bg-[#202a42] p-6 text-[#fffaf1] xl:sticky xl:top-6" data-testid="panel-store-setting-detail"><div className="flex items-start justify-between gap-4"><span className="kh-store-setting-icon lilac"><SelectedIcon className="h-5 w-5" /></span><span className="rounded-full bg-[#302d49] px-3 py-1 font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#d8c9ff]">Selected setting</span></div><p className="mt-8 font-mono-brand text-xs uppercase tracking-[.18em] text-[#f4d878]">Store settings</p><h3 className="mt-3 font-display text-3xl font-bold tracking-[-.06em]">{selected.title}</h3><p className="mt-4 text-sm leading-6 text-[#c4c1cb]">{selected.description}</p><div className="mt-8 border-t border-[#414961] pt-5"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#8bc8b4]">Ready to configure</p><p className="mt-2 text-sm leading-6 text-[#c4c1cb]">This area is reserved for the {selected.title.toLowerCase()} controls and will keep the same protected admin access.</p></div></aside></div></section>;
}