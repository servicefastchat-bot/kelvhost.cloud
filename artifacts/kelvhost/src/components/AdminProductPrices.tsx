import { useEffect, useState, type FormEvent } from 'react';
import {
  getListAdminHostingProductsQueryKey,
  getListHostingProductsQueryKey,
  useListAdminHostingProducts,
  useUpdateAdminHostingProductPrice,
} from '@workspace/api-client-react';
import type { HostingProduct } from '@workspace/api-client-react';
import { Check, RefreshCw, Save } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

function formatPrice(price: number) {
  return Number(price).toFixed(2).replace('.', ',');
}

export function AdminProductPrices() {
  const client = useQueryClient();
  const { toast } = useToast();
  const query = useListAdminHostingProducts();
  const updatePrice = useUpdateAdminHostingProductPrice();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!query.data) return;
    setDrafts((current) => {
      const next = { ...current };
      query.data.forEach((product) => {
        if (next[product.id] === undefined) next[product.id] = product.price.toFixed(2);
      });
      return next;
    });
  }, [query.data]);

  const savePrice = (event: FormEvent<HTMLFormElement>, product: HostingProduct) => {
    event.preventDefault();
    const price = Number(drafts[product.id]?.replace(',', '.'));
    if (!Number.isFinite(price) || price < 0 || price > 100000) {
      toast({ title: 'Prix invalide', description: 'Saisissez un montant entre 0 € et 100 000 €.', variant: 'destructive' });
      return;
    }
    updatePrice.mutate(
      { productId: product.id, data: { price: Number(price.toFixed(2)) } },
      {
        onSuccess: (updated) => {
          setDrafts((current) => ({ ...current, [updated.id]: updated.price.toFixed(2) }));
          setSavedId(updated.id);
          client.setQueryData<HostingProduct[]>(getListAdminHostingProductsQueryKey(), (current) => current?.map((item) => item.id === updated.id ? updated : item));
          void client.invalidateQueries({ queryKey: getListHostingProductsQueryKey() });
          toast({ title: 'Prix enregistré', description: `${updated.name} est maintenant à ${formatPrice(updated.price)} € / mois.` });
          window.setTimeout(() => setSavedId(null), 2200);
        },
        onError: () => toast({ title: 'Enregistrement impossible', description: 'Le prix n’a pas pu être enregistré.', variant: 'destructive' }),
      },
    );
  };

  return (
    <section className="mb-10 rounded-[24px] border border-[#ded6c8] bg-[#fffdf8] p-6 sm:p-8" data-testid="section-admin-product-prices">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono-brand text-xs uppercase tracking-[.18em] text-[#ef7658]">Produits</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">Modifier les prix</h2>
          <p className="mt-3 max-w-[650px] text-sm leading-6 text-[#707681]">Les nouveaux prix sont sauvegardés côté serveur et utilisés par le catalogue public, le panier et le checkout Whop.</p>
        </div>
        <span className="rounded-full bg-[#d9eee7] px-3 py-2 text-xs font-bold text-[#287563]">Admin uniquement</span>
      </div>
      {query.isLoading && <div className="mt-7 flex items-center gap-2 text-sm text-[#777d87]"><RefreshCw className="h-4 w-4 animate-spin" /> Chargement des produits…</div>}
      {query.isError && <p className="mt-7 rounded-xl bg-[#f8dfd7] px-4 py-3 text-sm text-[#a14b39]">Les prix ne sont pas disponibles pour le moment. Actualisez la page.</p>}
      {!query.isLoading && !query.isError && <div className="mt-7 grid gap-3 md:grid-cols-2">{(query.data ?? []).map((product) => (
        <form key={product.id} onSubmit={(event) => savePrice(event, product)} className="rounded-2xl border border-[#eee7dc] bg-[#fcf8f0] p-4" data-testid={`form-admin-price-${product.id}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#6a4fc4]">{product.category}</p>
              <h3 className="mt-1 truncate font-display text-lg font-bold">{product.name}</h3>
            </div>
            <span className="shrink-0 text-xs text-[#858a91]">TTC / mois</span>
          </div>
          <div className="mt-4 flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Prix de {product.name}</span>
              <input
                type="number"
                min="0"
                max="100000"
                step="0.01"
                value={drafts[product.id] ?? product.price.toFixed(2)}
                onChange={(event) => setDrafts((current) => ({ ...current, [product.id]: event.target.value }))}
                className="w-full rounded-xl border border-[#cfc6b6] bg-[#fffdf8] px-3 py-2.5 pr-8 text-sm font-bold outline-none focus:border-[#ef7658]"
                data-testid={`input-admin-price-${product.id}`}
              />
              <span className="pointer-events-none absolute right-3 top-2.5 text-sm font-bold text-[#858a91]">€</span>
            </label>
            <button type="submit" disabled={updatePrice.isPending} className="inline-flex items-center gap-2 rounded-xl bg-[#202a42] px-3.5 py-2.5 text-xs font-bold text-[#f7f1e5] hover:bg-[#ef7658] hover:text-[#202a42] disabled:opacity-60" data-testid={`button-save-price-${product.id}`}>
              {savedId === product.id ? <Check className="h-4 w-4 text-[#8bc8b4]" /> : updatePrice.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {savedId === product.id ? 'Enregistré' : 'Enregistrer'}
            </button>
          </div>
        </form>
      ))}</div>}
    </section>
  );
}