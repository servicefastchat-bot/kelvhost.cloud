import { useEffect, useMemo, useState, type ComponentType } from 'react';
import {
  ChevronRight,
  Home,
  Layers3,
  LayoutGrid,
  Palette,
  PanelBottom,
  Package,
  Paintbrush,
  RotateCcw,
  Save,
  SearchCode,
  Settings2,
  Share2,
  TicketPercent,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type SettingItem = {
  id: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  accent: 'lilac' | 'mint' | 'yellow' | 'coral';
};

type SettingField = {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'color' | 'select';
  placeholder?: string;
  options?: string[];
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

const settingFields: Record<string, SettingField[]> = {
  products: [
    { key: 'catalogueName', label: 'Catalogue name', placeholder: 'Kelvhost catalogue' },
    { key: 'visibility', label: 'Default product visibility', type: 'select', options: ['Visible', 'Coming soon', 'Hidden'] },
  ],
  groups: [
    { key: 'groupNames', label: 'Groups', type: 'textarea', placeholder: 'VPS\nPython\nPterodactyl' },
  ],
  coupons: [
    { key: 'couponMessage', label: 'Coupon message', placeholder: 'Discount applied at checkout' },
    { key: 'couponStatus', label: 'Coupon status', type: 'select', options: ['Enabled', 'Disabled'] },
  ],
  'theme-settings': [
    { key: 'themeMode', label: 'Theme mode', type: 'select', options: ['Light', 'Dark', 'System'] },
    { key: 'themeRadius', label: 'Corner style', type: 'select', options: ['Soft', 'Rounded', 'Sharp'] },
  ],
  'home-page': [
    { key: 'homeTitle', label: 'Home page title', placeholder: 'Votre projet mérite son adresse.' },
    { key: 'homeSubtitle', label: 'Home page subtitle', type: 'textarea', placeholder: 'Réservez votre domaine et déployez votre serveur.' },
  ],
  'social-media': [
    { key: 'discordUrl', label: 'Discord URL', placeholder: 'https://discord.gg/...' },
    { key: 'socialLabel', label: 'Social link label', placeholder: 'Rejoindre Discord' },
  ],
  'top-menu': [
    { key: 'topMenuLinks', label: 'Top menu links', type: 'textarea', placeholder: 'Domaines\nHébergement\nDiscord' },
  ],
  'footer-menu': [
    { key: 'footerMenuLinks', label: 'Footer menu links', type: 'textarea', placeholder: 'Accueil\nSupport\nConditions' },
  ],
  'main-colours': [
    { key: 'primaryColour', label: 'Primary colour', type: 'color' },
    { key: 'surfaceColour', label: 'Surface colour', type: 'color' },
  ],
  'seo-settings': [
    { key: 'seoTitle', label: 'SEO title', placeholder: 'Kelvhost · Hébergement français' },
    { key: 'seoDescription', label: 'Meta description', type: 'textarea', placeholder: 'Domaines, VPS et hébergement pour vos projets.' },
  ],
  sections: [
    { key: 'visibleSections', label: 'Visible customer area sections', type: 'textarea', placeholder: 'Overview\nServices\nDomains\nSupport\nBilling' },
  ],
};

const defaultValues: Record<string, string> = {
  catalogueName: 'Kelvhost catalogue',
  visibility: 'Visible',
  groupNames: 'VPS\nPython\nPterodactyl',
  couponMessage: 'Discount applied at checkout',
  couponStatus: 'Enabled',
  themeMode: 'Light',
  themeRadius: 'Rounded',
  homeTitle: 'Votre projet mérite son adresse.',
  homeSubtitle: 'Réservez votre domaine et déployez votre serveur.',
  discordUrl: 'https://discord.gg/xbeBPHR9zR',
  socialLabel: 'Rejoindre Discord',
  topMenuLinks: 'Domaines\nHébergement\nDiscord',
  footerMenuLinks: 'Accueil\nSupport\nConditions',
  primaryColour: '#6a4fc4',
  surfaceColour: '#fffdf8',
  seoTitle: 'Kelvhost · Hébergement français',
  seoDescription: 'Domaines, VPS et hébergement pour vos projets.',
  visibleSections: 'Overview\nServices\nDomains\nSupport\nBilling',
};

const STORAGE_KEY = 'kelvhost.admin.store-settings';

function StoreSettingCard({ item, selected, onSelect }: { item: SettingItem; selected: boolean; onSelect: () => void }) {
  const Icon = item.icon;
  return (
    <button type="button" onClick={onSelect} className={`kh-store-setting-card ${selected ? 'is-selected' : ''}`} data-testid={`button-store-setting-${item.id}`}>
      <span className={`kh-store-setting-icon ${item.accent}`}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1 text-left"><strong>{item.title}</strong><small>{item.description}</small></span>
      <ChevronRight className="kh-store-setting-arrow h-4 w-4" />
    </button>
  );
}

export function AdminStoreSettings() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState('products');
  const [values, setValues] = useState<Record<string, string>>(defaultValues);
  const [saved, setSaved] = useState(false);
  const selected = allItems.find((item) => item.id === selectedId) ?? storeItems[0];
  const SelectedIcon = selected.icon;
  const fields = settingFields[selected.id] ?? [];
  const hasChanges = useMemo(() => fields.some((field) => values[field.key] !== defaultValues[field.key]), [fields, values]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setValues({ ...defaultValues, ...JSON.parse(stored) });
    } catch {
      toast({ title: 'Réglages locaux indisponibles', description: 'Les valeurs par défaut restent disponibles.', variant: 'destructive' });
    }
  }, [toast]);

  const updateValue = (key: string, value: string) => {
    setSaved(false);
    setValues((current) => ({ ...current, [key]: value }));
  };

  const saveSettings = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
      setSaved(true);
      toast({ title: 'Réglages enregistrés', description: `${selected.title} est à jour.` });
    } catch {
      toast({ title: 'Enregistrement impossible', description: 'Le navigateur a refusé le stockage local.', variant: 'destructive' });
    }
  };

  const resetSettings = () => {
    setValues((current) => {
      const next = { ...current };
      fields.forEach((field) => { next[field.key] = defaultValues[field.key] ?? ''; });
      return next;
    });
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
      fields.forEach((field) => { stored[field.key] = defaultValues[field.key] ?? ''; });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      toast({ title: 'Réinitialisation locale impossible', description: 'Les valeurs ont été réinitialisées à l’écran.', variant: 'destructive' });
    }
    setSaved(false);
    toast({ title: 'Réglages réinitialisés', description: `${selected.title} utilise les valeurs par défaut.` });
  };

  return (
    <section className="kh-store-settings mt-12" data-testid="section-admin-store-settings">
      <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">Store settings</p>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-[-.06em]">Store settings</h2>
          <p className="mt-3 max-w-[680px] text-sm leading-6 text-[#707681]">Configure your catalogue, customer area and brand presentation from one place.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#ded6c8] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#777d87]"><Settings2 className="h-4 w-4 text-[#6a4fc4]" /> Admin workspace</div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,.65fr)]">
        <div className="space-y-8">
          <div>
            <div className="mb-4 flex items-center gap-3"><span className="h-px w-8 bg-[#ef7658]" /><div><h3 className="font-display text-2xl font-bold tracking-[-.04em]">Products</h3><p className="mt-1 text-sm text-[#858a91]">Set up products, manage inventory, or set up offers for your store.</p></div></div>
            <div className="grid gap-3 md:grid-cols-2">{storeItems.map((item) => <StoreSettingCard key={item.id} item={item} selected={selectedId === item.id} onSelect={() => { setSelectedId(item.id); setSaved(false); }} />)}</div>
          </div>
          <div>
            <div className="mb-4 flex items-center gap-3"><span className="h-px w-8 bg-[#6a4fc4]" /><div><h3 className="font-display text-2xl font-bold tracking-[-.04em]">Customization</h3><p className="mt-1 text-sm text-[#858a91]">Customize the menus in the customer area and the company's social networks.</p></div></div>
            <div className="grid gap-3 md:grid-cols-2">{customizationItems.map((item) => <StoreSettingCard key={item.id} item={item} selected={selectedId === item.id} onSelect={() => { setSelectedId(item.id); setSaved(false); }} />)}</div>
          </div>
        </div>
        <aside className="h-fit rounded-[24px] bg-[#202a42] p-6 text-[#fffaf1] xl:sticky xl:top-6" data-testid="panel-store-setting-detail">
          <div className="flex items-start justify-between gap-4"><span className="kh-store-setting-icon lilac"><SelectedIcon className="h-5 w-5" /></span><span className="rounded-full bg-[#302d49] px-3 py-1 font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#d8c9ff]">{saved ? 'Saved' : 'Edit setting'}</span></div>
          <p className="mt-8 font-mono-brand text-xs uppercase tracking-[.18em] text-[#f4d878]">Store settings</p>
          <h3 className="mt-3 font-display text-3xl font-bold tracking-[-.06em]">{selected.title}</h3>
          <p className="mt-4 text-sm leading-6 text-[#c4c1cb]">{selected.description}</p>
          <div className="mt-7 space-y-4 border-t border-[#414961] pt-5">
            {fields.map((field) => (
              <label key={field.key} className="block text-xs font-bold text-[#c4c1cb]">
                {field.label}
                {field.type === 'textarea' ? (
                  <textarea value={values[field.key] ?? ''} onChange={(event) => updateValue(field.key, event.target.value)} placeholder={field.placeholder} rows={3} className="mt-2 w-full resize-y rounded-xl border-0 bg-[#fffdf8] px-3 py-2.5 text-sm font-medium text-[#202a42] outline-none focus:ring-2 focus:ring-[#f4d878]" data-testid={`input-store-setting-${field.key}`} />
                ) : field.type === 'select' ? (
                  <select value={values[field.key] ?? ''} onChange={(event) => updateValue(field.key, event.target.value)} className="mt-2 w-full rounded-xl border-0 bg-[#fffdf8] px-3 py-2.5 text-sm font-medium text-[#202a42] outline-none focus:ring-2 focus:ring-[#f4d878]" data-testid={`select-store-setting-${field.key}`}>{field.options?.map((option) => <option key={option}>{option}</option>)}</select>
                ) : (
                  <input type={field.type ?? 'text'} value={values[field.key] ?? ''} onChange={(event) => updateValue(field.key, event.target.value)} placeholder={field.placeholder} className="mt-2 w-full rounded-xl border-0 bg-[#fffdf8] px-3 py-2.5 text-sm font-medium text-[#202a42] outline-none focus:ring-2 focus:ring-[#f4d878]" data-testid={`input-store-setting-${field.key}`} />
                )}
              </label>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={resetSettings} className="inline-flex items-center gap-2 rounded-xl border border-[#59627a] px-3 py-2.5 text-xs font-bold text-[#e2ddec] hover:bg-[#2d3854]" data-testid="button-store-settings-reset"><RotateCcw className="h-3.5 w-3.5" /> Reset</button>
            <button type="button" onClick={saveSettings} disabled={!hasChanges} className="inline-flex items-center gap-2 rounded-xl bg-[#f4d878] px-4 py-2.5 text-xs font-bold text-[#202a42] disabled:cursor-not-allowed disabled:opacity-50" data-testid="button-store-settings-save"><Save className="h-3.5 w-3.5" /> Save changes</button>
          </div>
        </aside>
      </div>
    </section>
  );
}